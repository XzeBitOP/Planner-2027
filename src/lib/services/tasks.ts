import { and, desc, eq, gte, lte } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import { tasks } from "@/db/schema";
import {
  completeRecovery,
  completeTask,
  documentException,
  missRecovery,
  missTask,
  shouldCreateRecovery,
  shouldEscalateRecovery,
  skipOptional,
} from "@/lib/engines/accountability";
import { nextOccurrence, occursOn, type Recurrence } from "@/lib/engines/recurrence";
import { addDaysIso, istDate, istMidnightUtc } from "@/lib/ist";
import { toEngineTask } from "@/lib/mappers";
import { writeEvents } from "./events";
import { awardXp } from "./xp";
import { carryOverOpenTodos } from "./todos";

export async function listTasks(userId: string) {
  const db = getDb();
  return db.select().from(tasks).where(eq(tasks.userId, userId)).orderBy(desc(tasks.dueAt));
}

export async function createTask(
  userId: string,
  input: {
    title: string;
    notes?: string;
    domain?: string;
    dueAt: string;
    recurrence?: Recurrence;
    weeklyWeekday?: number;
  },
) {
  const db = getDb();
  const recurrence = input.recurrence ?? "none";
  const seriesId = recurrence === "none" ? null : randomUUID();
  const due = new Date(input.dueAt);
  const occurrenceDate = istDate(due);
  const [row] = await db
    .insert(tasks)
    .values({
      userId,
      title: input.title,
      notes: input.notes,
      domain: input.domain ?? "discipline",
      dueAt: due,
      recurrence,
      weeklyWeekday: input.weeklyWeekday,
      seriesId,
      occurrenceDate,
    })
    .returning();
  await writeEvents(userId, [{ type: "created", taskId: row.id, payload: { title: row.title } }]);
  if (recurrence !== "none") {
    await spawnFutureOccurrences(userId, row, 21);
  }
  return row;
}

async function spawnFutureOccurrences(
  userId: string,
  seed: typeof tasks.$inferSelect,
  daysAhead: number,
) {
  const db = getDb();
  const start = seed.occurrenceDate || istDate(seed.dueAt);
  const end = addDaysIso(istDate(), daysAhead);
  let cursor = start;
  const dueHours = seed.dueAt;
  while (cursor < end) {
    const next = nextOccurrence(seed.recurrence as Recurrence, cursor, seed.weeklyWeekday ?? undefined);
    if (!next || next > end) break;
    const existing = await db
      .select({ id: tasks.id })
      .from(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.seriesId, seed.seriesId!), eq(tasks.occurrenceDate, next)))
      .limit(1);
    if (!existing[0] && occursOn(seed.recurrence as Recurrence, next, seed.weeklyWeekday ?? undefined)) {
      const dueAt = new Date(istMidnightUtc(next).getTime() + (dueHours.getTime() - istMidnightUtc(start).getTime()));
      const [created] = await db
        .insert(tasks)
        .values({
          userId,
          title: seed.title,
          notes: seed.notes,
          domain: seed.domain,
          dueAt,
          recurrence: seed.recurrence,
          weeklyWeekday: seed.weeklyWeekday,
          seriesId: seed.seriesId,
          occurrenceDate: next,
          kind: seed.kind,
          templateKey: seed.templateKey,
          defaultMinutes: seed.defaultMinutes,
          optional: seed.optional,
          neverEscalate: seed.neverEscalate,
          consistencyOnly: seed.consistencyOnly,
          bonusXp: seed.bonusXp,
          exercises: seed.exercises,
        })
        .returning();
      await writeEvents(userId, [{ type: "created", taskId: created.id, payload: { seriesId: seed.seriesId } }]);
    }
    cursor = next;
  }
}

export async function completeTaskById(userId: string, taskId: string, actualMinutes?: number) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
    .limit(1);
  if (!row) throw new Error("Task not found");
  const now = new Date();
  if (row.isRecovery && row.parentTaskId) {
    const [parent] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, row.parentTaskId), eq(tasks.userId, userId)))
      .limit(1);
    if (!parent) throw new Error("Parent task missing");
    const result = completeRecovery(toEngineTask(parent), toEngineTask(row), now);
    await db
      .update(tasks)
      .set({
        status: result.recovery.status,
        penaltyOpen: false,
        updatedAt: now,
      })
      .where(eq(tasks.id, row.id));
    await db
      .update(tasks)
      .set({
        status: result.original.status,
        penaltyOpen: false,
        updatedAt: now,
      })
      .where(eq(tasks.id, parent.id));
    await writeEvents(userId, result.events);
    await awardXp(userId, result.xp, "recovery");
    return result;
  }
  const result = completeTask(toEngineTask(row), now);
  const bonus = row.optional ? row.bonusXp : 0;
  await db
    .update(tasks)
    .set({
      status: result.task.status,
      penaltyOpen: false,
      actualMinutes: actualMinutes ?? row.actualMinutes,
      updatedAt: now,
    })
    .where(eq(tasks.id, row.id));
  await writeEvents(userId, result.events);
  await awardXp(userId, result.xp + bonus, row.optional ? "optional_bonus" : "completion");
  return result;
}

export async function exceptTask(userId: string, taskId: string, reason: string) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
    .limit(1);
  if (!row) throw new Error("Task not found");
  const result = documentException(toEngineTask(row), reason, new Date());
  await db
    .update(tasks)
    .set({ status: "exception", penaltyOpen: false, updatedAt: new Date() })
    .where(eq(tasks.id, row.id));
  if (row.isRecovery && row.parentTaskId) {
    await db
      .update(tasks)
      .set({ penaltyOpen: false, updatedAt: new Date() })
      .where(and(eq(tasks.id, row.parentTaskId), eq(tasks.userId, userId)));
  }
  await writeEvents(userId, result.events);
  return result;
}

export async function processAccountability(userId: string, now = new Date()) {
  await carryOverOpenTodos(userId, now);
  const db = getDb();
  const open = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), lte(tasks.dueAt, now)));
  const pending = open.filter((t) => t.status === "pending" || t.status === "recovery");
  for (const row of pending) {
    const engine = toEngineTask(row);
    if (row.optional && row.status === "pending" && now.getTime() > row.dueAt.getTime() + 12 * 60 * 60 * 1000) {
      const skipped = skipOptional(engine, now);
      await db
        .update(tasks)
        .set({ status: "cancelled", penaltyOpen: false, updatedAt: now })
        .where(eq(tasks.id, row.id));
      await writeEvents(userId, skipped.events);
      continue;
    }
    if (shouldCreateRecovery(engine, now)) {
      const result = missTask(engine, now, randomUUID());
      await db
        .update(tasks)
        .set({
          status: result.task.status,
          penaltyOpen: result.task.penaltyOpen,
          failureCount: result.task.failureCount,
          updatedAt: now,
        })
        .where(eq(tasks.id, row.id));
      if (result.recovery) {
        await db.insert(tasks).values({
          id: result.recovery.id,
          userId,
          title: result.recovery.title,
          domain: row.domain,
          dueAt: new Date(result.recovery.dueAt),
          status: "recovery",
          isRecovery: true,
          parentTaskId: row.id,
          recoveryDeadline: new Date(result.recovery.recoveryDeadline!),
          failureCount: result.recovery.failureCount,
          penaltyOpen: true,
          occurrenceDate: row.occurrenceDate,
          seriesId: row.seriesId,
          kind: row.kind,
          templateKey: row.templateKey,
          defaultMinutes: row.defaultMinutes,
          optional: row.optional,
          neverEscalate: row.neverEscalate,
          consistencyOnly: row.consistencyOnly,
          exercises: row.exercises,
        });
      }
      await writeEvents(userId, result.events);
    } else if (shouldEscalateRecovery(engine, now)) {
      const result = missRecovery(engine, now, randomUUID());
      await db
        .update(tasks)
        .set({
          status: result.task.status,
          penaltyOpen: true,
          failureCount: result.task.failureCount,
          updatedAt: now,
        })
        .where(eq(tasks.id, row.id));
      if (result.recovery) {
        await db.insert(tasks).values({
          id: result.recovery.id,
          userId,
          title: result.recovery.title,
          domain: row.domain,
          dueAt: new Date(result.recovery.dueAt),
          status: "recovery",
          isRecovery: true,
          parentTaskId: row.parentTaskId,
          recoveryDeadline: new Date(result.recovery.recoveryDeadline!),
          failureCount: result.recovery.failureCount,
          penaltyOpen: true,
          occurrenceDate: row.occurrenceDate,
          seriesId: row.seriesId,
          kind: row.kind,
          templateKey: row.templateKey,
          neverEscalate: row.neverEscalate,
          consistencyOnly: row.consistencyOnly,
        });
      }
      await writeEvents(userId, result.events);
    }
  }

  const recurring = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.isRecovery, false)));
  const series = new Map<string, typeof tasks.$inferSelect>();
  for (const row of recurring) {
    if (row.seriesId && row.recurrence !== "none") series.set(row.seriesId, row);
  }
  for (const seed of series.values()) {
    await spawnFutureOccurrences(userId, seed, 21);
  }
}

export async function todayTasks(userId: string) {
  const db = getDb();
  const today = istDate();
  const start = istMidnightUtc(today);
  const end = istMidnightUtc(addDaysIso(today, 1));
  return db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), gte(tasks.dueAt, start), lte(tasks.dueAt, end)))
    .orderBy(tasks.dueAt);
}
