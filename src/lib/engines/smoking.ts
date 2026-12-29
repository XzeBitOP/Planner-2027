import { addDaysIso, daysBetween, QUIT_DEADLINE } from "@/lib/ist";

export type SmokingEvent = {
  id: string;
  kind: "cigarette" | "craving" | "lapse";
  istDate: string;
  occurredAt: string;
  deletedAt?: string | null;
};

export type CessationStatus = "smoking" | "quit_attempt" | "quit" | "lapsed";

export function activeEvents(events: SmokingEvent[]): SmokingEvent[] {
  return events.filter((e) => !e.deletedAt);
}

export function cigarettesOn(events: SmokingEvent[], isoDate: string): number {
  return activeEvents(events).filter((e) => e.kind === "cigarette" && e.istDate === isoDate).length;
}

export function cravingsOn(events: SmokingEvent[], isoDate: string): number {
  return activeEvents(events).filter((e) => e.kind === "craving" && e.istDate === isoDate).length;
}

export function sevenDayAverage(events: SmokingEvent[], today: string): number {
  let total = 0;
  for (let i = 0; i < 7; i += 1) {
    total += cigarettesOn(events, addDaysIso(today, -i));
  }
  return Math.round((total / 7) * 100) / 100;
}

export function dailySeries(events: SmokingEvent[], today: string, days = 14) {
  const series = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = addDaysIso(today, -i);
    series.push({
      date,
      cigarettes: cigarettesOn(events, date),
      cravings: cravingsOn(events, date),
    });
  }
  return series;
}

export function smokeFreeStreak(events: SmokingEvent[], today: string): number {
  const cigs = activeEvents(events).filter((e) => e.kind === "cigarette" || e.kind === "lapse");
  if (cigs.length === 0) return 0;
  if (cigarettesOn(events, today) > 0) return 0;
  let streak = 0;
  let cursor = today;
  for (let i = 0; i < 400; i += 1) {
    if (cigarettesOn(events, cursor) > 0) break;
    const hadHistoryBefore = cigs.some((e) => e.istDate < cursor);
    if (!hadHistoryBefore && i > 0) break;
    streak += 1;
    cursor = addDaysIso(cursor, -1);
  }
  return streak;
}

export function recordLapse(
  events: SmokingEvent[],
  lapse: SmokingEvent,
): { events: SmokingEvent[]; historyPreserved: boolean } {
  const next = [...events, lapse];
  const historyPreserved = events.every((original) => next.some((e) => e.id === original.id));
  return { events: next, historyPreserved };
}

export function canUndo(occurredAt: string, now: Date, windowMs = 10_000): boolean {
  return now.getTime() - new Date(occurredAt).getTime() <= windowMs;
}

export function quitMilestone(today: string, status: CessationStatus, deadline = QUIT_DEADLINE) {
  const remaining = daysBetween(today, deadline);
  let milestone: "upcoming" | "due_today" | "overdue" | "achieved" | "lapsed_after_quit";
  if (status === "quit") milestone = "achieved";
  else if (status === "lapsed") milestone = "lapsed_after_quit";
  else if (remaining > 0) milestone = "upcoming";
  else if (remaining === 0) milestone = "due_today";
  else milestone = "overdue";
  return {
    deadline,
    today,
    daysRemaining: remaining,
    status,
    milestone,
    label:
      milestone === "achieved"
        ? "Quit milestone achieved"
        : milestone === "lapsed_after_quit"
          ? "Lapse recorded; quit history retained"
          : milestone === "due_today"
            ? "Quit deadline is today"
            : milestone === "overdue"
              ? "Quit deadline has passed"
              : `${remaining} days to quit deadline`,
  };
}
