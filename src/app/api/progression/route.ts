import { isResponse, json, requireUser } from "@/lib/http";
import { listSuggestions, resolveSuggestion } from "@/lib/services/workouts";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  return json(await listSuggestions(auth.userId));
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as { id?: string; accept?: boolean };
  if (!body.id) return json({ error: "id required" }, 400);
  return json(await resolveSuggestion(auth.userId, body.id, Boolean(body.accept)));
}
