import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const SESSION_COOKIE = "lb_session";
export const SESSION_MAX_AGE = 60 * 60 * 24 * 400;

function secret(): string {
  const value = process.env.SESSION_SECRET;
  if (value) return value;
  if (process.env.VERCEL) throw new Error("SESSION_SECRET is not set");
  return "limitbreaker-local-dev-session-secret";
}

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("hex");
}

function safeEqual(left: string, right: string): boolean {
  const a = Buffer.from(left);
  const b = Buffer.from(right);
  return a.length === b.length && timingSafeEqual(a, b);
}

export function issueSession(userId: string): { token: string; maxAge: number } {
  const exp = Date.now() + SESSION_MAX_AGE * 1000;
  const nonce = randomBytes(16).toString("hex");
  const payload = `${exp}.${userId}.${nonce}`;
  return { token: `${payload}.${sign(payload)}`, maxAge: SESSION_MAX_AGE };
}

export function readSessionToken(token: string | undefined | null): { userId: string } | null {
  if (!token) return null;
  const parts = token.split(".");
  if (parts.length !== 4) return null;
  const [exp, userId, nonce, sig] = parts;
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now() || !userId || !nonce) return null;
  if (!safeEqual(sig, sign(`${exp}.${userId}.${nonce}`))) return null;
  return { userId };
}

export function sessionCookie(token: string, maxAge: number, secure: boolean): string {
  const parts = [
    `${SESSION_COOKIE}=${token}`,
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
  ];
  if (secure) parts.push("Secure");
  return parts.join("; ");
}

export function clearSessionCookie(secure: boolean): string {
  return sessionCookie("", 0, secure);
}

export function cookieFromHeader(header: string | null, name: string): string | null {
  if (!header) return null;
  const found = header
    .split(";")
    .map((p) => p.trim())
    .find((p) => p.startsWith(`${name}=`));
  return found ? found.slice(name.length + 1) : null;
}
