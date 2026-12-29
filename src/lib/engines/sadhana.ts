import { addDaysIso } from "@/lib/ist";

export type ConsistencyEvent = {
  occurrenceDate: string;
  status: string;
};

export function sadhanaStreak(events: ConsistencyEvent[], today: string): number {
  const done = new Set(
    events
      .filter((e) => e.status === "completed" || e.status === "recovered")
      .map((e) => e.occurrenceDate),
  );
  let streak = 0;
  let cursor = today;
  if (!done.has(today)) cursor = addDaysIso(today, -1);
  for (let i = 0; i < 400; i += 1) {
    if (!done.has(cursor)) break;
    streak += 1;
    cursor = addDaysIso(cursor, -1);
  }
  return streak;
}

export function consistencyRate(events: ConsistencyEvent[]): number {
  if (events.length === 0) return 0;
  const done = events.filter((e) => e.status === "completed" || e.status === "recovered").length;
  return Math.round((done / events.length) * 100);
}

export function excludeFromLimitBreak(kind: string | null | undefined, consistencyOnly?: boolean) {
  return kind === "sadhana" || Boolean(consistencyOnly);
}
