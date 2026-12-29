import { isResponse, json, requireUser } from "@/lib/http";
import { dashboard } from "@/lib/services/dashboard";
import { processAccountability } from "@/lib/services/tasks";
import { ensureWeeklyChallenge } from "@/lib/services/challenges";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  await processAccountability(auth.userId);
  await ensureWeeklyChallenge(auth.userId);
  return json(await dashboard(auth.userId));
}
