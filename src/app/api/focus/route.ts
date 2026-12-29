import { isResponse, json, requireUser } from "@/lib/http";
import { logFocus } from "@/lib/services/dayboard";

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as { minutes?: number; taskId?: string };
  const minutes = Number(body.minutes || 0);
  if (minutes <= 0) return json({ error: "minutes required" }, 400);
  return json(await logFocus(auth.userId, minutes, body.taskId));
}
