import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles, xpLedger } from "@/db/schema";

export async function awardXp(userId: string, amount: number, reason: string) {
  if (!amount) return;
  const db = getDb();
  await db.insert(xpLedger).values({ userId, amount, reason });
  await db
    .update(profiles)
    .set({ xp: sql`${profiles.xp} + ${amount}`, updatedAt: new Date() })
    .where(eq(profiles.userId, userId));
}
