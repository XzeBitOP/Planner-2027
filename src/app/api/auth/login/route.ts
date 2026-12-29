import { verifyPasscode } from "@/lib/auth/passcode";
import { loginLocked, recordLoginAttempt } from "@/lib/auth/rate-limit";
import { issueSession, sessionCookie } from "@/lib/auth/session";
import { clientIp, isSecureRequest, json } from "@/lib/http";
import { ensureOwner } from "@/lib/owner";

export async function POST(request: Request) {
  const ip = clientIp(request);
  const lock = await loginLocked(ip);
  if (lock.locked) {
    return json({ error: "Too many attempts. Try again later." }, 429);
  }
  const body = (await request.json().catch(() => ({}))) as { passcode?: string };
  const passcode = typeof body.passcode === "string" ? body.passcode : "";
  const ok = verifyPasscode(passcode, process.env.APP_PASSCODE_HASH);
  await recordLoginAttempt(ip, ok);
  if (!ok) return json({ error: "Invalid passcode" }, 401);
  const owner = await ensureOwner();
  const session = issueSession(owner.userId);
  const response = json({ ok: true });
  response.headers.append("Set-Cookie", sessionCookie(session.token, session.maxAge, isSecureRequest(request)));
  return response;
}
