import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { profiles, smokingSettings, users } from "@/db/schema";
import { seedDefaultMissions } from "@/lib/services/defaults";

export async function ensureOwner() {
  const db = getDb();
  const existing = await db.select().from(users).limit(1);
  if (existing[0]) {
    const profile = await db.select().from(profiles).where(eq(profiles.userId, existing[0].id)).limit(1);
    if (!profile[0]) {
      await db.insert(profiles).values({ userId: existing[0].id });
    }
    const smoke = await db
      .select()
      .from(smokingSettings)
      .where(eq(smokingSettings.userId, existing[0].id))
      .limit(1);
    if (!smoke[0]) {
      await db.insert(smokingSettings).values({ userId: existing[0].id });
    }
    await seedDefaultMissions(existing[0].id);
    return { userId: existing[0].id };
  }
  const [user] = await db.insert(users).values({}).returning();
  await db.insert(profiles).values({ userId: user.id });
  await db.insert(smokingSettings).values({ userId: user.id });
  await seedDefaultMissions(user.id);
  return { userId: user.id };
}
