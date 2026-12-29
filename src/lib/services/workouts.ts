import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { progressionSuggestions, tasks, workoutLogs } from "@/db/schema";
import { proposeProgression } from "@/lib/engines/progression";
import { sadhanaStreak, consistencyRate } from "@/lib/engines/sadhana";
import { istDate } from "@/lib/ist";
import { num } from "@/lib/mappers";
import { todayTasks } from "./tasks";

export async function todayWorkout(userId: string) {
  const today = await todayTasks(userId);
  return today
    .filter((t) => t.kind === "workout")
    .map((t) => ({
      id: t.id,
      title: t.title,
      dueAt: t.dueAt.toISOString(),
      status: t.status,
      optional: t.optional,
      exercises: t.exercises ?? [],
      defaultMinutes: t.defaultMinutes,
    }));
}

export async function sadhanaState(userId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.kind, "sadhana"), eq(tasks.isRecovery, false)));
  const events = rows
    .filter((r) => r.occurrenceDate)
    .map((r) => ({ occurrenceDate: String(r.occurrenceDate), status: r.status }));
  const today = istDate();
  const todayRow = rows.find((r) => String(r.occurrenceDate) === today);
  return {
    streak: sadhanaStreak(events, today),
    consistency: consistencyRate(events),
    todayStatus: todayRow?.status ?? "pending",
    todayId: todayRow?.id ?? null,
  };
}

export async function logWorkoutSet(
  userId: string,
  input: { taskId: string; exercise: string; sets: number; reps: number; weightKg: number },
) {
  const db = getDb();
  const [task] = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.id, input.taskId), eq(tasks.userId, userId)))
    .limit(1);
  if (!task) throw new Error("Workout not found");
  const [row] = await db
    .insert(workoutLogs)
    .values({
      userId,
      taskId: input.taskId,
      exercise: input.exercise,
      sets: input.sets,
      reps: input.reps,
      weightKg: String(input.weightKg),
    })
    .returning();
  await refreshSuggestions(userId);
  return { ...row, weightKg: num(row.weightKg) };
}

export async function listWorkoutLogs(userId: string, taskId?: string) {
  const db = getDb();
  const rows = taskId
    ? await db
        .select()
        .from(workoutLogs)
        .where(and(eq(workoutLogs.userId, userId), eq(workoutLogs.taskId, taskId)))
        .orderBy(desc(workoutLogs.loggedAt))
    : await db.select().from(workoutLogs).where(eq(workoutLogs.userId, userId)).orderBy(desc(workoutLogs.loggedAt));
  return rows.map((r) => ({ ...r, weightKg: num(r.weightKg) }));
}

export async function refreshSuggestions(userId: string) {
  const db = getDb();
  const logs = await listWorkoutLogs(userId);
  const proposals = proposeProgression(
    logs.map((l) => ({
      exercise: l.exercise,
      sets: l.sets,
      reps: l.reps,
      weightKg: l.weightKg,
      loggedAt: l.loggedAt.toISOString(),
    })),
  );
  for (const proposal of proposals) {
    const pending = await db
      .select()
      .from(progressionSuggestions)
      .where(
        and(
          eq(progressionSuggestions.userId, userId),
          eq(progressionSuggestions.exercise, proposal.exercise),
          eq(progressionSuggestions.status, "pending"),
        ),
      )
      .limit(1);
    if (pending[0]) continue;
    await db.insert(progressionSuggestions).values({
      userId,
      exercise: proposal.exercise,
      currentWeightKg: String(proposal.currentWeightKg),
      currentReps: proposal.currentReps,
      suggestedWeightKg: String(proposal.suggestedWeightKg),
      suggestedReps: proposal.suggestedReps,
      reason: proposal.reason,
    });
  }
}

export async function listSuggestions(userId: string) {
  const db = getDb();
  return db
    .select()
    .from(progressionSuggestions)
    .where(and(eq(progressionSuggestions.userId, userId), eq(progressionSuggestions.status, "pending")));
}

export async function resolveSuggestion(userId: string, id: string, accept: boolean) {
  const db = getDb();
  const [row] = await db
    .update(progressionSuggestions)
    .set({ status: accept ? "accepted" : "rejected" })
    .where(and(eq(progressionSuggestions.id, id), eq(progressionSuggestions.userId, userId)))
    .returning();
  return row;
}
