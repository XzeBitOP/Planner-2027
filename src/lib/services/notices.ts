import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { notificationLog, profiles, pushSubscriptions } from "@/db/schema";
import { combinePush, dropStale, shouldSendPush, uniqueEndpoints } from "@/lib/engines/notifications";
import { isQuietHours, istDate } from "@/lib/ist";
import webpush from "web-push";

export async function addNotice(
  userId: string,
  input: { dedupeKey: string; kind: string; title: string; body: string; important?: boolean },
) {
  const db = getDb();
  try {
    const [row] = await db
      .insert(notificationLog)
      .values({
        userId,
        dedupeKey: input.dedupeKey,
        kind: input.kind,
        title: input.title,
        body: input.body,
        important: input.important ?? true,
      })
      .returning();
    return row;
  } catch {
    return null;
  }
}

export async function listOpenNotices(userId: string) {
  const db = getDb();
  const rows = await db
    .select()
    .from(notificationLog)
    .where(and(eq(notificationLog.userId, userId), eq(notificationLog.dismissed, false)))
    .orderBy(desc(notificationLog.createdAt));
  const now = new Date();
  return rows.filter((r) => !dropStale(r.createdAt.toISOString(), now));
}

export async function dismissNotice(userId: string, id: string) {
  const db = getDb();
  await db
    .update(notificationLog)
    .set({ dismissed: true })
    .where(and(eq(notificationLog.id, id), eq(notificationLog.userId, userId)));
}

export async function saveSubscription(
  userId: string,
  sub: { endpoint: string; keys: { p256dh: string; auth: string } },
) {
  const db = getDb();
  await db
    .insert(pushSubscriptions)
    .values({
      userId,
      endpoint: sub.endpoint,
      p256dh: sub.keys.p256dh,
      auth: sub.keys.auth,
    })
    .onConflictDoUpdate({
      target: pushSubscriptions.endpoint,
      set: { userId, p256dh: sub.keys.p256dh, auth: sub.keys.auth },
    });
}

export async function sendCombinedPush(userId: string) {
  const db = getDb();
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  const level = (profile?.notificationLevel ?? "important") as "all" | "important" | "off";
  const quiet = isQuietHours();
  const pending = (await listOpenNotices(userId)).filter((n) => !n.pushed);
  const eligible = pending.filter((n) => shouldSendPush(level, n.important, quiet));
  const payload = combinePush(eligible.map((n) => ({ title: n.title, body: n.body })));
  if (!payload) return { sent: 0 };

  const publicKey = process.env.VAPID_PUBLIC_KEY || process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:limitbreaker@local";
  if (!publicKey || !privateKey) return { sent: 0, skipped: "vapid" };

  webpush.setVapidDetails(subject, publicKey, privateKey);
  const subs = uniqueEndpoints(await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId)));
  let sent = 0;
  for (const sub of subs) {
    try {
      await webpush.sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify({ ...payload, url: "/" }),
      );
      sent += 1;
    } catch {
      await db.delete(pushSubscriptions).where(eq(pushSubscriptions.id, sub.id));
    }
  }
  for (const notice of eligible) {
    await db.update(notificationLog).set({ pushed: true }).where(eq(notificationLog.id, notice.id));
  }
  return { sent, date: istDate() };
}
