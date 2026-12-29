import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tasks, users } from "@/db/schema";
import { dedupeKey } from "@/lib/engines/notifications";
import { istDate } from "@/lib/ist";
import { ensureWeeklyChallenge } from "./challenges";
import { addNotice, sendCombinedPush } from "./notices";
import { processAccountability } from "./tasks";

export async function runTick() {
  const db = getDb();
  const owners = await db.select().from(users);
  const today = istDate();
  const results = [];
  for (const owner of owners) {
    await processAccountability(owner.id);
    await ensureWeeklyChallenge(owner.id);
    const open = await db.select().from(tasks).where(eq(tasks.userId, owner.id));
    const recoveries = open.filter((t) => t.status === "recovery");
    const penalties = open.filter((t) => t.penaltyOpen);
    if (recoveries.length) {
      await addNotice(owner.id, {
        dedupeKey: dedupeKey("recovery", "open", today),
        kind: "recovery",
        title: "Recovery window open",
        body: `${recoveries.length} recovery mission(s) still need action.`,
        important: true,
      });
    }
    if (penalties.length) {
      await addNotice(owner.id, {
        dedupeKey: dedupeKey("penalty", "open", today),
        kind: "penalty",
        title: "Open penalties",
        body: `${penalties.length} penalty(ies) remain until recovery is completed.`,
        important: true,
      });
    }
    const push = await sendCombinedPush(owner.id);
    results.push({ userId: owner.id, push });
  }
  return { ok: true, today, results };
}
