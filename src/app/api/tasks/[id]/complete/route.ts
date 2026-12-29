import { isResponse, json, requireUser } from "@/lib/http";
import { completeTaskById } from "@/lib/services/tasks";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const { id } = await context.params;
  const body = (await request.json().catch(() => ({}))) as { actualMinutes?: number };
  try {
    return json(await completeTaskById(auth.userId, id, body.actualMinutes));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Failed" }, 400);
  }
}
