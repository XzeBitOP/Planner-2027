import { isResponse, json, requireUser } from "@/lib/http";
import { previewTodos } from "@/lib/services/todos";

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as { text?: string };
  if (!body.text?.trim()) return json({ error: "text required" }, 400);
  return json(await previewTodos(body.text.trim()));
}
