import { isResponse, json, requireUser } from "@/lib/http";
import { exceptTask } from "@/lib/services/tasks";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const { id } = await context.params;
  const body = (await request.json()) as { reason?: string };
  if (!body.reason?.trim()) return json({ error: "reason required" }, 400);
  try {
    return json(await exceptTask(auth.userId, id, body.reason.trim()));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Failed" }, 400);
  }
}
