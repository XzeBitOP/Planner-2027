import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles, taskEvents } from "@/db/schema";
import { commanderStatus } from "@/lib/ai/status";
import { rankForXp } from "@/lib/engines/xp";
import { istDate } from "@/lib/ist";
import { num } from "@/lib/mappers";
import { listCards } from "./finance";
import { smokingState } from "./smoking";
import { listTasks, todayTasks } from "./tasks";
import { currentChallenge } from "./challenges";
import { listOpenNotices } from "./notices";
import { visibleBanner } from "@/lib/engines/notifications";
import { listSuggestions, sadhanaState, todayWorkout } from "./workouts";
import { seedDefaultMissions } from "./defaults";
import { sundayRestNote } from "@/lib/defaults/missions";
import { weekdayIndex } from "@/lib/ist";
import { getJournal, getWater } from "./dayboard";

export async function getProfile(userId: string) {
  const db = getDb();
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return profile;
}

export async function dashboard(userId: string) {
  await seedDefaultMissions(userId);
  const profile = await getProfile(userId);
  const cards = await listCards(userId);
  const smoking = await smokingState(userId);
  const today = await todayTasks(userId);
  const allTasks = await listTasks(userId);
  const challenge = await currentChallenge(userId);
  const workout = await todayWorkout(userId);
  const sadhana = await sadhanaState(userId);
  const suggestions = await listSuggestions(userId);
  const sundayRest = weekdayIndex(istDate()) === 0;
  const water = await getWater(userId);
  const journal = await getJournal(userId);
  const todayItems = [...today].sort((a, b) => a.sortOrder - b.sortOrder || a.dueAt.getTime() - b.dueAt.getTime());
  const notices = await listOpenNotices(userId);
  const banner = visibleBanner(
    notices.map((n) => ({
      id: n.id,
      title: n.title,
      body: n.body,
      important: n.important,
      createdAt: n.createdAt.toISOString(),
      dismissed: n.dismissed,
    })),
  );
  const outstanding = cards.reduce((sum, c) => sum + c.snapshot.currentOutstanding, 0);
  const wage = num(profile?.recoveryWage ?? 200);
  const hours = wage > 0 ? outstanding / wage : 0;
  const db = getDb();
  const events = await db.select().from(taskEvents).where(eq(taskEvents.userId, userId));
  const year = {
    completed: events.filter((e) => e.eventType === "completed").length,
    missed: events.filter((e) => e.eventType === "missed").length,
    recovered: events.filter((e) => e.eventType === "recovery_completed").length,
    escalated: events.filter((e) => e.eventType === "escalated").length,
    exceptions: events.filter((e) => e.eventType === "exception").length,
  };
  return {
    today: istDate(),
    profile: {
      displayName: profile?.displayName ?? null,
      onboarded: profile?.onboarded ?? false,
      recoveryWage: wage,
      workHoursPerDay: num(profile?.workHoursPerDay ?? 8),
      notificationLevel: profile?.notificationLevel ?? "important",
      xp: profile?.xp ?? 0,
      rank: rankForXp(profile?.xp ?? 0),
    },
    finance: {
      outstanding,
      recoveryHours: Math.round(hours * 100) / 100,
      cards: cards.map((c) => ({
        id: c.id,
        name: c.name,
        statementBalance: c.snapshot.statementBalance,
        currentOutstanding: c.snapshot.currentOutstanding,
        amountDue: c.snapshot.amountDue,
        recoveryHours: c.snapshot.recoveryHours,
      })),
    },
    smoking: {
      todayCount: smoking.todayCount,
      yesterdayCount: smoking.yesterdayCount,
      weekAverage: smoking.weekAverage,
      streak: smoking.streak,
      milestone: smoking.milestone,
    },
    missions: {
      today: today.length,
      pending: allTasks.filter((t) => t.status === "pending" || t.status === "recovery").length,
      openPenalties: allTasks.filter((t) => t.penaltyOpen).length,
    },
    challenge,
    workout,
    sundayRest: sundayRest ? sundayRestNote() : null,
    sadhana,
    suggestions: suggestions.map((s) => ({
      id: s.id,
      exercise: s.exercise,
      reason: s.reason,
      suggestedWeightKg: num(s.suggestedWeightKg),
      suggestedReps: s.suggestedReps,
    })),
    todayItems: todayItems.map((t) => ({
      id: t.id,
      title: t.title,
      dueAt: t.dueAt.toISOString(),
      status: t.status,
      kind: t.kind,
      todoType: t.todoType,
      priority: t.priority,
      commitment: t.commitment,
      payLink: t.payLink,
      sortOrder: t.sortOrder,
      optional: t.optional,
      defaultMinutes: t.defaultMinutes,
    })),
    water: { glasses: water.glasses, goal: water.goal },
    journal: { body: journal.body },
    notices: banner,
    ai: commanderStatus({ apiKey: process.env.OPENROUTER_API_KEY }),
    year,
  };
}
