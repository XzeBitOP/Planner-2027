import { isResponse, json, requireUser } from "@/lib/http";
import { addWater, getWater } from "@/lib/services/dayboard";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  return json(await getWater(auth.userId));
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json().catch(() => ({}))) as { delta?: number };
  return json(await addWater(auth.userId, body.delta ?? 1));
}
