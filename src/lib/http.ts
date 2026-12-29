import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { cookieFromHeader, readSessionToken, SESSION_COOKIE } from "@/lib/auth/session";
import { ensureOwner } from "@/lib/owner";

export function json(data: unknown, status = 200, headers?: HeadersInit) {
  return NextResponse.json(data, { status, headers });
}

export function unauthorized() {
  return json({ error: "Unauthorized" }, 401);
}

export async function requireUser(request?: Request): Promise<{ userId: string } | NextResponse> {
  let token: string | null = null;
  if (request) {
    token = cookieFromHeader(request.headers.get("cookie"), SESSION_COOKIE);
  } else {
    const store = await cookies();
    token = store.get(SESSION_COOKIE)?.value ?? null;
  }
  const session = readSessionToken(token);
  if (!session) return unauthorized();
  const owner = await ensureOwner();
  if (session.userId !== owner.userId) return unauthorized();
  return { userId: owner.userId };
}

export function isResponse(value: unknown): value is NextResponse {
  return value instanceof NextResponse;
}

export function clientIp(request: Request): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "unknown"
  );
}

export function isSecureRequest(request: Request): boolean {
  const proto = request.headers.get("x-forwarded-proto");
  if (proto) return proto === "https";
  return process.env.VERCEL === "1" || process.env.NODE_ENV === "production";
}
