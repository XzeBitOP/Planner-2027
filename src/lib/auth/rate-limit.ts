import { and, eq, gte, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { loginAttempts } from "@/db/schema";

const WINDOW_MS = 15 * 60 * 1000;
const MAX_FAILURES = 8;

export async function loginLocked(ip: string): Promise<{ locked: boolean; retryAfterSec: number }> {
  const db = getDb();
  const since = new Date(Date.now() - WINDOW_MS);
  const rows = await db
    .select({ count: sql<number>`count(*)` })
    .from(loginAttempts)
    .where(and(eq(loginAttempts.ip, ip), eq(loginAttempts.success, false), gte(loginAttempts.attemptedAt, since)));
  const failures = Number(rows[0]?.count ?? 0);
  if (failures < MAX_FAILURES) return { locked: false, retryAfterSec: 0 };
  return { locked: true, retryAfterSec: Math.ceil(WINDOW_MS / 1000) };
}

export async function recordLoginAttempt(ip: string, success: boolean) {
  const db = getDb();
  await db.insert(loginAttempts).values({ ip, success });
}
