import { isResponse, json, requireUser } from "@/lib/http";
import { ensureWeeklyChallenge, evaluateCurrentChallenge, listChallenges } from "@/lib/services/challenges";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  await ensureWeeklyChallenge(auth.userId);
  return json(await listChallenges(auth.userId));
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as { actual?: number };
  if (body.actual === undefined) return json({ error: "actual required" }, 400);
  try {
    return json(await evaluateCurrentChallenge(auth.userId, Number(body.actual)));
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Failed" }, 400);
  }
}
