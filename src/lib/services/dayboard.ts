import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { focusSessions, journalEntries, tasks, waterLogs } from "@/db/schema";
import { istDate } from "@/lib/ist";

export async function getWater(userId: string, date = istDate()) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(waterLogs)
    .where(and(eq(waterLogs.userId, userId), eq(waterLogs.istDate, date)))
    .limit(1);
  return row ?? { userId, istDate: date, glasses: 0, goal: 8 };
}

export async function addWater(userId: string, delta = 1) {
  const db = getDb();
  const current = await getWater(userId);
  const glasses = Math.max(0, current.glasses + delta);
  await db
    .insert(waterLogs)
    .values({ userId, istDate: istDate(), glasses, goal: current.goal })
    .onConflictDoUpdate({
      target: [waterLogs.userId, waterLogs.istDate],
      set: { glasses, updatedAt: new Date() },
    });
  return getWater(userId);
}

export async function getJournal(userId: string, date = istDate()) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(journalEntries)
    .where(and(eq(journalEntries.userId, userId), eq(journalEntries.istDate, date)))
    .limit(1);
  return row ?? { istDate: date, body: "" };
}

export async function saveJournal(userId: string, body: string) {
  const db = getDb();
  const date = istDate();
  await db
    .insert(journalEntries)
    .values({ userId, istDate: date, body })
    .onConflictDoUpdate({
      target: [journalEntries.userId, journalEntries.istDate],
      set: { body, updatedAt: new Date() },
    });
  return getJournal(userId);
}

export async function logFocus(userId: string, minutes: number, taskId?: string | null) {
  const db = getDb();
  const ended = new Date();
  const started = new Date(ended.getTime() - minutes * 60_000);
  const [row] = await db
    .insert(focusSessions)
    .values({ userId, taskId: taskId || null, minutes, startedAt: started, endedAt: ended })
    .returning();
  if (taskId) {
    const [task] = await db
      .select()
      .from(tasks)
      .where(and(eq(tasks.id, taskId), eq(tasks.userId, userId)))
      .limit(1);
    if (task) {
      await db
        .update(tasks)
        .set({ actualMinutes: (task.actualMinutes ?? 0) + minutes, updatedAt: new Date() })
        .where(eq(tasks.id, taskId));
    }
  }
  return row;
}
