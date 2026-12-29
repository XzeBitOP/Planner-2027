import { and, eq } from "drizzle-orm";
import { randomUUID } from "node:crypto";
import { getDb } from "@/db";
import { tasks } from "@/db/schema";
import { DEFAULT_MISSIONS } from "@/lib/defaults/missions";
import { istDue, sadhanaSlot, studyWindows } from "@/lib/defaults/schedule";
import { addDaysIso, istDate, weekdayIndex } from "@/lib/ist";
import { writeEvents } from "./events";

function dueFor(templateKey: string, isoDate: string, hour: number, minute: number) {
  if (templateKey === "study-internal-medicine") {
    const slot = studyWindows(isoDate).medicine;
    return istDue(isoDate, slot.hour, slot.minute);
  }
  if (templateKey === "study-critical-care") {
    const slot = studyWindows(isoDate).critical;
    return istDue(isoDate, slot.hour, slot.minute);
  }
  if (templateKey === "sadhana-naam-mantra-jap") {
    const slot = sadhanaSlot();
    return istDue(isoDate, slot.hour, slot.minute);
  }
  return istDue(isoDate, hour, minute);
}

export async function seedDefaultMissions(userId: string) {
  const db = getDb();
  const today = istDate();
  for (const mission of DEFAULT_MISSIONS) {
    const existing = await db
      .select({ id: tasks.id })
      .from(tasks)
      .where(and(eq(tasks.userId, userId), eq(tasks.templateKey, mission.templateKey)))
      .limit(1);
    if (existing[0]) continue;

    const seriesId = randomUUID();
    const firstDate =
      mission.recurrence === "weekly"
        ? nextWeekday(today, mission.weeklyWeekday ?? 1)
        : today;
    const dueAt = dueFor(mission.templateKey, firstDate, mission.hour, mission.minute);
    const [created] = await db
      .insert(tasks)
      .values({
        userId,
        title: mission.title,
        notes: mission.notes,
        domain: mission.domain,
        dueAt,
        recurrence: mission.recurrence,
        weeklyWeekday: mission.weeklyWeekday,
        seriesId,
        occurrenceDate: firstDate,
        kind: mission.kind,
        templateKey: mission.templateKey,
        defaultMinutes: mission.defaultMinutes,
        optional: mission.optional,
        neverEscalate: mission.neverEscalate,
        consistencyOnly: mission.consistencyOnly,
        bonusXp: mission.bonusXp,
        exercises: mission.exercises,
      })
      .returning();
    await writeEvents(userId, [
      { type: "created", taskId: created.id, payload: { templateKey: mission.templateKey, default: true } },
    ]);
    await spawnSeries(userId, created, 21);
  }
}

function nextWeekday(fromIso: string, weekday: number) {
  for (let i = 0; i < 7; i += 1) {
    const candidate = addDaysIso(fromIso, i);
    if (weekdayIndex(candidate) === weekday) return candidate;
  }
  return fromIso;
}

async function spawnSeries(userId: string, seed: typeof tasks.$inferSelect, daysAhead: number) {
  const db = getDb();
  const start = seed.occurrenceDate || istDate(seed.dueAt);
  const end = addDaysIso(istDate(), daysAhead);
  let cursor = start;
  while (cursor < end) {
    const next = addDaysIso(cursor, 1);
    if (next > end) break;
    const matches =
      seed.recurrence === "daily" ||
      (seed.recurrence === "weekly" && weekdayIndex(next) === (seed.weeklyWeekday ?? 1));
    if (matches) {
      const existing = await db
        .select({ id: tasks.id })
        .from(tasks)
        .where(and(eq(tasks.userId, userId), eq(tasks.seriesId, seed.seriesId!), eq(tasks.occurrenceDate, next)))
        .limit(1);
      if (!existing[0]) {
        const parts = new Intl.DateTimeFormat("en-GB", {
          timeZone: "Asia/Kolkata",
          hour: "2-digit",
          minute: "2-digit",
          hourCycle: "h23",
        }).formatToParts(seed.dueAt);
        const hour = Number(parts.find((p) => p.type === "hour")?.value ?? 6);
        const minute = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
        const dueAt = dueFor(seed.templateKey || "", next, hour, minute);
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
        await writeEvents(userId, [
          { type: "created", taskId: created.id, payload: { seriesId: seed.seriesId, default: true } },
        ]);
      }
    }
    cursor = next;
  }
}
