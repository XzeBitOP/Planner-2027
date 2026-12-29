export const IST = "Asia/Kolkata";
export const QUIT_DEADLINE = "2027-01-31";
export const YEAR_START = "2027-01-01";
export const YEAR_END = "2027-12-31";

export function istParts(date: Date = new Date()) {
  const fmt = new Intl.DateTimeFormat("en-GB", {
    timeZone: IST,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
    weekday: "short",
  });
  const parts = Object.fromEntries(fmt.formatToParts(date).map((p) => [p.type, p.value]));
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
    weekday: parts.weekday,
    isoDate: `${parts.year}-${parts.month}-${parts.day}`,
  };
}

export function istDate(date: Date = new Date()): string {
  return istParts(date).isoDate;
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const utc = Date.UTC(y, m - 1, d + days);
  const next = new Date(utc);
  const yy = next.getUTCFullYear();
  const mm = String(next.getUTCMonth() + 1).padStart(2, "0");
  const dd = String(next.getUTCDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export function istMidnightUtc(isoDate: string): Date {
  return new Date(`${isoDate}T00:00:00+05:30`);
}

export function weekdayIndex(isoDate: string): number {
  const date = istMidnightUtc(isoDate);
  const wd = new Intl.DateTimeFormat("en-US", { timeZone: IST, weekday: "short" }).format(date);
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(wd);
}

export function startOfIstWeek(isoDate: string): string {
  const idx = weekdayIndex(isoDate);
  const mondayOffset = idx === 0 ? -6 : 1 - idx;
  return addDaysIso(isoDate, mondayOffset);
}

export function isQuietHours(date: Date = new Date()): boolean {
  const { hour, minute } = istParts(date);
  const mins = hour * 60 + minute;
  return mins >= 23 * 60 + 30 || mins < 6 * 60;
}

export function daysBetween(fromIso: string, toIso: string): number {
  const a = istMidnightUtc(fromIso).getTime();
  const b = istMidnightUtc(toIso).getTime();
  return Math.round((b - a) / 86_400_000);
}

export function formatIst(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(d);
}
