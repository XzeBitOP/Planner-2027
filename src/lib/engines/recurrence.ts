import { addDaysIso, weekdayIndex } from "@/lib/ist";

export type Recurrence = "none" | "daily" | "weekdays" | "weekly";

export function occursOn(recurrence: Recurrence, isoDate: string, weeklyWeekday?: number): boolean {
  if (recurrence === "none") return false;
  if (recurrence === "daily") return true;
  const idx = weekdayIndex(isoDate);
  if (recurrence === "weekdays") return idx >= 1 && idx <= 5;
  if (recurrence === "weekly") return idx === (weeklyWeekday ?? 1);
  return false;
}

export function nextOccurrence(recurrence: Recurrence, fromIso: string, weeklyWeekday?: number): string | null {
  if (recurrence === "none") return null;
  for (let i = 1; i <= 14; i += 1) {
    const candidate = addDaysIso(fromIso, i);
    if (occursOn(recurrence, candidate, weeklyWeekday)) return candidate;
  }
  return null;
}

export function occurrenceDates(
  recurrence: Recurrence,
  startIso: string,
  endIso: string,
  weeklyWeekday?: number,
): string[] {
  if (recurrence === "none") return [startIso];
  const dates: string[] = [];
  let cursor = startIso;
  while (cursor <= endIso) {
    if (occursOn(recurrence, cursor, weeklyWeekday)) dates.push(cursor);
    cursor = addDaysIso(cursor, 1);
  }
  return dates;
}

export function missDoesNotCancelFuture(
  missedOccurrenceDate: string,
  futureOccurrenceDates: string[],
): boolean {
  return futureOccurrenceDates.every((d) => d !== missedOccurrenceDate) && futureOccurrenceDates.length > 0;
}
