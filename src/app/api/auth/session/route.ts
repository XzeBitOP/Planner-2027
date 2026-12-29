import { isResponse, json, requireUser } from "@/lib/http";
import { getProfile } from "@/lib/services/dashboard";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const profile = await getProfile(auth.userId);
  return json({
    ok: true,
    onboarded: Boolean(profile?.onboarded && profile.displayName),
    displayName: profile?.displayName ?? null,
  });
}
