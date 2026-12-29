import { isResponse, json, requireUser } from "@/lib/http";
import { validateParsedTodos } from "@/lib/engines/todo-parser";
import { saveTodos } from "@/lib/services/todos";

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as { items?: unknown };
  const items = validateParsedTodos(body.items);
  if (!items?.length) return json({ error: "items required" }, 400);
  return json(await saveTodos(auth.userId, items), 201);
}
