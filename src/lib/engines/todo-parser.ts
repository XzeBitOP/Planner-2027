export type TodoType =
  | "call"
  | "visit"
  | "errand"
  | "pay"
  | "study"
  | "work"
  | "health"
  | "general";

export type ParsedTodo = {
  title: string;
  type: TodoType;
  domain: "clinical" | "fitness" | "business" | "discipline" | "communication";
  priority: "low" | "normal" | "high";
  dueHint: string | null;
  dueAt: string | null;
  commitment: boolean;
  payLink: boolean;
};

const TYPE_RULES: Array<{ type: TodoType; pattern: RegExp; domain: ParsedTodo["domain"] }> = [
  { type: "call", pattern: /\b(call|phone|ring|dial)\b/i, domain: "communication" },
  { type: "visit", pattern: /\b(visit|go to|goto|stop by|drop by)\b/i, domain: "discipline" },
  { type: "pay", pattern: /\b(pay|payment|bill|transfer)\b/i, domain: "business" },
  { type: "health", pattern: /\b(pharmacy|doctor|hospital|medicine|clinic|health)\b/i, domain: "discipline" },
  { type: "work", pattern: /\b(finish|complete|write|submit|icu|shift|round)\b/i, domain: "clinical" },
  { type: "study", pattern: /\b(study|read|revise|course|notes)\b/i, domain: "clinical" },
  { type: "errand", pattern: /\b(buy|pick up|collect|errand|shop)\b/i, domain: "discipline" },
];

export function splitBrainDump(text: string): string[] {
  const cleaned = text
    .replace(/^\s*(today\s+)?i\s+(need to|have to|must|want to)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return [];
  return cleaned
    .split(/\n+|,(?!\d)|(?:\s+and\s+)/i)
    .map((part) => part.replace(/^(and|then)\s+/i, "").trim())
    .filter((part) => part.length > 1);
}

export function detectTime(fragment: string, now = new Date()): { dueHint: string | null; dueAt: string | null; rest: string } {
  let rest = fragment;
  let dueHint: string | null = null;
  const tomorrow = /\btomorrow\b/i.test(fragment);
  const byMatch = fragment.match(/\b(?:by|at)\s+(\d{1,2})(?::(\d{2}))?\s*(am|pm)?\b/i);
  if (tomorrow) {
    dueHint = "tomorrow";
    rest = rest.replace(/\btomorrow\b/i, "").trim();
  }
  if (byMatch) {
    dueHint = byMatch[0];
    rest = rest.replace(byMatch[0], "").trim();
  }
  if (!dueHint && !tomorrow) return { dueHint: null, dueAt: null, rest: fragment };

  const istNow = new Date(now.toLocaleString("en-US", { timeZone: "Asia/Kolkata" }));
  const target = new Date(istNow);
  if (tomorrow) target.setDate(target.getDate() + 1);
  if (byMatch) {
    let hour = Number(byMatch[1]);
    const minute = Number(byMatch[2] || 0);
    const meridiem = (byMatch[3] || "").toLowerCase();
    if (meridiem === "pm" && hour < 12) hour += 12;
    if (meridiem === "am" && hour === 12) hour = 0;
    if (!meridiem && hour <= 7) hour += 12; // "by 5" → 17:00
    target.setHours(hour, minute, 0, 0);
  } else {
    target.setHours(21, 0, 0, 0);
  }
  const isoDate = [
    target.getFullYear(),
    String(target.getMonth() + 1).padStart(2, "0"),
    String(target.getDate()).padStart(2, "0"),
  ].join("-");
  const hh = String(target.getHours()).padStart(2, "0");
  const mm = String(target.getMinutes()).padStart(2, "0");
  return { dueHint, dueAt: `${isoDate}T${hh}:${mm}:00+05:30`, rest };
}

export function classify(fragment: string): Pick<ParsedTodo, "type" | "domain" | "priority" | "payLink"> {
  for (const rule of TYPE_RULES) {
    if (rule.pattern.test(fragment)) {
      return {
        type: rule.type,
        domain: rule.domain,
        priority: rule.type === "pay" || rule.type === "health" ? "high" : "normal",
        payLink: rule.type === "pay" && /\b(credit card|card bill|card)\b/i.test(fragment),
      };
    }
  }
  return { type: "general", domain: "discipline", priority: "normal", payLink: false };
}

export function parseBrainDump(text: string, now = new Date()): ParsedTodo[] {
  return splitBrainDump(text).map((fragment) => {
    const time = detectTime(fragment, now);
    const classified = classify(fragment);
    const title = time.rest.replace(/\s+/g, " ").trim() || fragment;
    return {
      title: title.charAt(0).toUpperCase() + title.slice(1),
      ...classified,
      dueHint: time.dueHint,
      dueAt: time.dueAt,
      commitment: false,
    };
  });
}

export function validateParsedTodos(input: unknown): ParsedTodo[] | null {
  if (!Array.isArray(input)) return null;
  const out: ParsedTodo[] = [];
  for (const item of input) {
    if (!item || typeof item !== "object") return null;
    const row = item as Record<string, unknown>;
    if (typeof row.title !== "string" || !row.title.trim()) return null;
    const type = (typeof row.type === "string" ? row.type : "general") as TodoType;
    out.push({
      title: row.title.trim(),
      type: ["call", "visit", "errand", "pay", "study", "work", "health", "general"].includes(type)
        ? type
        : "general",
      domain: (["clinical", "fitness", "business", "discipline", "communication"] as const).includes(
        row.domain as ParsedTodo["domain"],
      )
        ? (row.domain as ParsedTodo["domain"])
        : "discipline",
      priority: row.priority === "high" || row.priority === "low" ? row.priority : "normal",
      dueHint: typeof row.dueHint === "string" ? row.dueHint : null,
      dueAt: typeof row.dueAt === "string" ? row.dueAt : null,
      commitment: Boolean(row.commitment),
      payLink: Boolean(row.payLink) || type === "pay",
    });
  }
  return out;
}
