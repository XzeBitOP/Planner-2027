import { isResponse, json, requireUser } from "@/lib/http";
import { getJournal, saveJournal } from "@/lib/services/dayboard";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  return json(await getJournal(auth.userId));
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as { body?: string };
  return json(await saveJournal(auth.userId, body.body ?? ""));
}
