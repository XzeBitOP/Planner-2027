import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles } from "@/db/schema";
import { isResponse, json, requireUser } from "@/lib/http";
import { getProfile } from "@/lib/services/dashboard";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  return json(await getProfile(auth.userId));
}

export async function PATCH(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as {
    displayName?: string;
    recoveryWage?: number;
    workHoursPerDay?: number;
    notificationLevel?: string;
    onboarded?: boolean;
  };
  const db = getDb();
  const [updated] = await db
    .update(profiles)
    .set({
      ...(body.displayName !== undefined ? { displayName: body.displayName.trim() } : {}),
      ...(body.recoveryWage !== undefined ? { recoveryWage: String(body.recoveryWage) } : {}),
      ...(body.workHoursPerDay !== undefined ? { workHoursPerDay: String(body.workHoursPerDay) } : {}),
      ...(body.notificationLevel ? { notificationLevel: body.notificationLevel } : {}),
      ...(body.onboarded !== undefined ? { onboarded: body.onboarded } : {}),
      ...(body.displayName ? { onboarded: true } : {}),
      updatedAt: new Date(),
    })
    .where(eq(profiles.userId, auth.userId))
    .returning();
  return json(updated);
}
