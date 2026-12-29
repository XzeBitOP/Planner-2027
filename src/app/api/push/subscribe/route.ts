import { isResponse, json, requireUser } from "@/lib/http";
import { saveSubscription } from "@/lib/services/notices";

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as {
    endpoint?: string;
    keys?: { p256dh?: string; auth?: string };
  };
  if (!body.endpoint || !body.keys?.p256dh || !body.keys.auth) {
    return json({ error: "subscription required" }, 400);
  }
  await saveSubscription(auth.userId, {
    endpoint: body.endpoint,
    keys: { p256dh: body.keys.p256dh, auth: body.keys.auth },
  });
  return json({ ok: true });
}
