export type Notice = {
  id: string;
  title: string;
  body: string;
  important: boolean;
  createdAt: string;
  dismissed?: boolean;
};

export type NotificationLevel = "all" | "important" | "off";

export function visibleBanner(notices: Notice[]): { banner: Notice | null; extraCount: number } {
  const open = notices.filter((n) => !n.dismissed);
  if (open.length === 0) return { banner: null, extraCount: 0 };
  return { banner: open[0], extraCount: Math.max(0, open.length - 1) };
}

export function shouldSendPush(level: NotificationLevel, important: boolean, quiet: boolean): boolean {
  if (quiet) return false;
  if (level === "off") return false;
  if (level === "important") return important;
  return true;
}

export function combinePush(items: { title: string; body: string }[]): { title: string; body: string } | null {
  if (items.length === 0) return null;
  if (items.length === 1) return items[0];
  return {
    title: "SYSTEM: LimitBreaker",
    body: items.map((i) => i.title).join(" · "),
  };
}

export function dropStale(createdAt: string, now: Date, maxAgeMs = 36 * 60 * 60 * 1000): boolean {
  return now.getTime() - new Date(createdAt).getTime() > maxAgeMs;
}

export function dedupeKey(kind: string, subject: string, istDate: string): string {
  return `${kind}:${subject}:${istDate}`;
}

export function uniqueEndpoints<T extends { endpoint: string }>(subs: T[]): T[] {
  const seen = new Set<string>();
  const out: T[] = [];
  for (const sub of subs) {
    if (seen.has(sub.endpoint)) continue;
    seen.add(sub.endpoint);
    out.push(sub);
  }
  return out;
}
