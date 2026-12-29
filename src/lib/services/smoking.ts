import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/db";
import { smokingLog, smokingSettings } from "@/db/schema";
import {
  canUndo,
  cigarettesOn,
  cravingsOn,
  dailySeries,
  quitMilestone,
  sevenDayAverage,
  smokeFreeStreak,
  type CessationStatus,
  type SmokingEvent,
} from "@/lib/engines/smoking";
import { addDaysIso, istDate } from "@/lib/ist";

function toEvent(row: typeof smokingLog.$inferSelect): SmokingEvent {
  return {
    id: row.id,
    kind: row.kind as SmokingEvent["kind"],
    istDate: String(row.istDate),
    occurredAt: row.occurredAt.toISOString(),
    deletedAt: row.deletedAt ? row.deletedAt.toISOString() : null,
  };
}

export async function smokingState(userId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(smokingLog)
    .where(eq(smokingLog.userId, userId))
    .orderBy(desc(smokingLog.occurredAt));
  const [settings] = await db.select().from(smokingSettings).where(eq(smokingSettings.userId, userId)).limit(1);
  const events = rows.map(toEvent);
  const today = istDate();
  const yesterday = addDaysIso(today, -1);
  const status = (settings?.cessationStatus ?? "smoking") as CessationStatus;
  return {
    today,
    todayCount: cigarettesOn(events, today),
    yesterdayCount: cigarettesOn(events, yesterday),
    weekAverage: sevenDayAverage(events, today),
    cravingsToday: cravingsOn(events, today),
    streak: smokeFreeStreak(events, today),
    series: dailySeries(events, today, 14),
    milestone: quitMilestone(today, status, settings?.quitDeadline ?? "2027-01-31"),
    settings: settings ?? {
      quitDeadline: "2027-01-31",
      cessationStatus: "smoking",
    },
    events: rows.map((r) => ({
      ...r,
      occurredAt: r.occurredAt.toISOString(),
      deletedAt: r.deletedAt ? r.deletedAt.toISOString() : null,
    })),
  };
}

export async function logCigarette(userId: string) {
  const db = getDb();
  const now = new Date();
  const [row] = await db
    .insert(smokingLog)
    .values({
      userId,
      kind: "cigarette",
      occurredAt: now,
      istDate: istDate(now),
    })
    .returning();
  const [settings] = await db.select().from(smokingSettings).where(eq(smokingSettings.userId, userId)).limit(1);
  if (settings?.cessationStatus === "quit" || settings?.cessationStatus === "quit_attempt") {
    await db.insert(smokingLog).values({
      userId,
      kind: "lapse",
      occurredAt: now,
      istDate: istDate(now),
      note: "Lapse recorded; previous history retained",
    });
    await db
      .update(smokingSettings)
      .set({ cessationStatus: "lapsed", lastLapseAt: now, updatedAt: now })
      .where(eq(smokingSettings.userId, userId));
  }
  return row;
}

export async function logCraving(userId: string, intensity?: number, trigger?: string, note?: string) {
  const db = getDb();
  const now = new Date();
  const [row] = await db
    .insert(smokingLog)
    .values({
      userId,
      kind: "craving",
      occurredAt: now,
      istDate: istDate(now),
      intensity,
      trigger,
      note,
    })
    .returning();
  return row;
}

export async function undoOrDelete(userId: string, id: string, undoOnly: boolean) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(smokingLog)
    .where(and(eq(smokingLog.id, id), eq(smokingLog.userId, userId), isNull(smokingLog.deletedAt)))
    .limit(1);
  if (!row) throw new Error("Entry not found");
  if (undoOnly && !canUndo(row.occurredAt.toISOString(), new Date())) {
    throw new Error("Undo window expired");
  }
  await db.update(smokingLog).set({ deletedAt: new Date() }).where(eq(smokingLog.id, id));
  return { ok: true };
}

export async function updateSmokingSettings(
  userId: string,
  patch: { cessationStatus?: CessationStatus; quitDeadline?: string },
) {
  const db = getDb();
  const now = new Date();
  await db
    .update(smokingSettings)
    .set({
      ...(patch.cessationStatus ? { cessationStatus: patch.cessationStatus } : {}),
      ...(patch.quitDeadline ? { quitDeadline: patch.quitDeadline } : {}),
      ...(patch.cessationStatus === "quit" || patch.cessationStatus === "quit_attempt"
        ? { quitStartedAt: now }
        : {}),
      updatedAt: now,
    })
    .where(eq(smokingSettings.userId, userId));
}
