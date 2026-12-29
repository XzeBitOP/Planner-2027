import { clearSessionCookie } from "@/lib/auth/session";
import { isSecureRequest, json } from "@/lib/http";

export async function POST(request: Request) {
  const response = json({ ok: true });
  response.headers.append("Set-Cookie", clearSessionCookie(isSecureRequest(request)));
  return response;
}
