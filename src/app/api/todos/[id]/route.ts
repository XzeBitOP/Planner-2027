import { isResponse, json, requireUser } from "@/lib/http";
import { deleteTodo, snoozeTodo, updateTodo } from "@/lib/services/todos";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const { id } = await context.params;
  const body = (await request.json()) as {
    title?: string;
    sortOrder?: number;
    commitment?: boolean;
    dueAt?: string;
    snooze?: boolean;
  };
  if (body.snooze) return json(await snoozeTodo(auth.userId, id));
  return json(await updateTodo(auth.userId, id, body));
}

export async function DELETE(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const { id } = await context.params;
  await deleteTodo(auth.userId, id);
  return json({ ok: true });
}
