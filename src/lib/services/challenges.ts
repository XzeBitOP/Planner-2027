import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { domainScores, tasks, weeklyChallenges } from "@/db/schema";
import {
  DOMAINS,
  evaluateChallenge,
  generateChallenge,
  type Domain,
  type DomainWeek,
} from "@/lib/engines/challenges";
import { addDaysIso, istDate, startOfIstWeek } from "@/lib/ist";
import { num } from "@/lib/mappers";
import { awardXp } from "./xp";
import { CHALLENGE_XP } from "@/lib/engines/accountability";

async function scoresForWindow(userId: string, weekStart: string): Promise<DomainWeek[]> {
  const db = getDb();
  const weeks: DomainWeek[] = [];
  for (let i = 3; i >= 0; i -= 1) {
    const start = addDaysIso(weekStart, -7 * i);
    const stored = await db
      .select()
      .from(domainScores)
      .where(and(eq(domainScores.userId, userId), eq(domainScores.weekStart, start)));
    const scores = {
      clinical: 0,
      fitness: 0,
      business: 0,
      discipline: 0,
      communication: 0,
    } as Record<Domain, number>;
    if (stored.length) {
      for (const row of stored) scores[row.domain as Domain] = num(row.score);
    } else {
      const end = addDaysIso(start, 7);
      const weekTasks = await db.select().from(tasks).where(eq(tasks.userId, userId));
      for (const task of weekTasks) {
        const day = task.occurrenceDate ? String(task.occurrenceDate) : istDate(task.dueAt);
        if (task.consistencyOnly || task.kind === "sadhana") continue;
        if (day >= start && day < end && (task.status === "completed" || task.status === "recovered")) {
          const domain = (DOMAINS as readonly string[]).includes(task.domain)
            ? (task.domain as Domain)
            : "discipline";
          if (task.kind === "study") {
            scores[domain] += Math.max(1, Math.round((task.actualMinutes ?? task.defaultMinutes ?? 30) / 30));
          } else {
            scores[domain] += 1;
          }
        }
      }
    }
    weeks.push({ weekStart: start, scores });
  }
  return weeks;
}

export async function currentChallenge(userId: string) {
  const db = getDb();
  const weekStart = startOfIstWeek(istDate());
  const [row] = await db
    .select()
    .from(weeklyChallenges)
    .where(and(eq(weeklyChallenges.userId, userId), eq(weeklyChallenges.weekStart, weekStart)))
    .limit(1);
  return row ?? null;
}

export async function listChallenges(userId: string) {
  const db = getDb();
  return db
    .select()
    .from(weeklyChallenges)
    .where(eq(weeklyChallenges.userId, userId))
    .orderBy(desc(weeklyChallenges.weekStart));
}

export async function ensureWeeklyChallenge(userId: string) {
  const existing = await currentChallenge(userId);
  if (existing) return existing;
  const db = getDb();
  const weekStart = startOfIstWeek(istDate());
  const previous = await db
    .select()
    .from(weeklyChallenges)
    .where(eq(weeklyChallenges.userId, userId))
    .orderBy(desc(weeklyChallenges.weekStart))
    .limit(1);
  const last = previous[0];
  const weeks = await scoresForWindow(userId, addDaysIso(weekStart, -7));
  const draft = generateChallenge(
    weeks,
    last?.difficulty ?? 1,
    last?.status === "success" ? "success" : last?.status === "failed" ? "failed" : null,
  );
  const [created] = await db
    .insert(weeklyChallenges)
    .values({
      userId,
      weekStart,
      domain: draft.domain,
      title: draft.title,
      description: draft.description,
      metric: draft.metric,
      baseline: String(draft.baseline),
      target: String(draft.target),
      difficulty: draft.difficulty,
      status: "active",
    })
    .returning();
  return created;
}

export async function evaluateCurrentChallenge(userId: string, actual: number) {
  const db = getDb();
  const challenge = await currentChallenge(userId);
  if (!challenge) throw new Error("No active challenge");
  const outcome = evaluateChallenge(num(challenge.target), actual, challenge.difficulty);
  const [updated] = await db
    .update(weeklyChallenges)
    .set({
      actual: String(actual),
      status: outcome.status,
      evaluatedAt: new Date(),
    })
    .where(eq(weeklyChallenges.id, challenge.id))
    .returning();
  if (outcome.status === "success") {
    await awardXp(userId, CHALLENGE_XP, "weekly_challenge");
  }
  return { challenge: updated, outcome };
}
