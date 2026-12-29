import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { tasks } from "@/db/schema";
import { commanderComplete } from "@/lib/ai/commander";
import { parseBrainDump, validateParsedTodos, type ParsedTodo } from "@/lib/engines/todo-parser";
import { addDaysIso, istDate, istMidnightUtc } from "@/lib/ist";
import { writeEvents } from "./events";

export async function previewTodos(text: string) {
  const fallback = parseBrainDump(text);
  const ai = await commanderComplete([
    {
      role: "system",
      content:
        'Parse the user brain dump into JSON only: {"items":[{"title":"","type":"call|visit|errand|pay|study|work|health|general","domain":"clinical|fitness|business|discipline|communication","priority":"low|normal|high","dueHint":null,"dueAt":null,"commitment":false,"payLink":false}]}. Times in IST ISO. Do not add extra items. Sadhana duration must never be increased.',
    },
    { role: "user", content: text },
  ]);
  if (ai.online) {
    try {
      const jsonStart = ai.text.indexOf("{");
      const jsonEnd = ai.text.lastIndexOf("}");
      const parsed = JSON.parse(ai.text.slice(jsonStart, jsonEnd + 1)) as { items?: unknown };
      const valid = validateParsedTodos(parsed.items);
      if (valid?.length) return { source: "ai" as const, items: valid, online: true };
    } catch {
      /* fall through */
    }
  }
  return { source: "rules" as const, items: fallback, online: ai.online };
}

export async function saveTodos(userId: string, items: ParsedTodo[]) {
  const db = getDb();
  const created = [];
  let order = 0;
  for (const item of items) {
    const dueAt = item.dueAt ? new Date(item.dueAt) : new Date(`${istDate()}T21:00:00+05:30`);
    const [row] = await db
      .insert(tasks)
      .values({
        userId,
        title: item.title,
        domain: item.domain,
        dueAt,
        kind: "todo",
        todoType: item.type,
        priority: item.priority,
        commitment: item.commitment,
        optional: !item.commitment,
        payLink: item.payLink,
        sortOrder: order,
        occurrenceDate: istDate(dueAt),
      })
      .returning();
    await writeEvents(userId, [{ type: "created", taskId: row.id, payload: { todo: true, commitment: item.commitment } }]);
    created.push(row);
    order += 1;
  }
  return created;
}

export async function updateTodo(
  userId: string,
  id: string,
  patch: Partial<{ title: string; sortOrder: number; commitment: boolean; dueAt: string; status: string }>,
) {
  const db = getDb();
  const [row] = await db
    .update(tasks)
    .set({
      ...(patch.title ? { title: patch.title } : {}),
      ...(patch.sortOrder !== undefined ? { sortOrder: patch.sortOrder } : {}),
      ...(patch.commitment !== undefined ? { commitment: patch.commitment, optional: !patch.commitment } : {}),
      ...(patch.dueAt ? { dueAt: new Date(patch.dueAt), occurrenceDate: istDate(new Date(patch.dueAt)) } : {}),
      ...(patch.status ? { status: patch.status } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId)))
    .returning();
  return row;
}

export async function snoozeTodo(userId: string, id: string) {
  const tomorrow = addDaysIso(istDate(), 1);
  return updateTodo(userId, id, { dueAt: `${tomorrow}T21:00:00+05:30` });
}

export async function deleteTodo(userId: string, id: string) {
  const db = getDb();
  await db
    .update(tasks)
    .set({ status: "cancelled", penaltyOpen: false, updatedAt: new Date() })
    .where(and(eq(tasks.id, id), eq(tasks.userId, userId), eq(tasks.kind, "todo")));
  await writeEvents(userId, [{ type: "cancelled", taskId: id, payload: { deleted: true, historyRetained: true } }]);
}

export async function carryOverOpenTodos(userId: string, now = new Date()) {
  const db = getDb();
  const rows = await db
    .select()
    .from(tasks)
    .where(and(eq(tasks.userId, userId), eq(tasks.kind, "todo"), eq(tasks.status, "pending")));
  const todayStart = istMidnightUtc(istDate(now));
  for (const row of rows) {
    if (row.commitment) continue;
    if (row.dueAt.getTime() >= todayStart.getTime()) continue;
    const next = addDaysIso(istDate(row.dueAt), 1);
    await db
      .update(tasks)
      .set({
        dueAt: new Date(`${next}T21:00:00+05:30`),
        occurrenceDate: next,
        updatedAt: now,
      })
      .where(eq(tasks.id, row.id));
    await writeEvents(userId, [
      { type: "created", taskId: row.id, payload: { carriedOver: true, from: row.occurrenceDate, to: next } },
    ]);
  }
}
