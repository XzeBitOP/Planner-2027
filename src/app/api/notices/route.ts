import { isResponse, json, requireUser } from "@/lib/http";
import { dismissNotice, listOpenNotices } from "@/lib/services/notices";
import { visibleBanner } from "@/lib/engines/notifications";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const notices = await listOpenNotices(auth.userId);
  return json(
    visibleBanner(
      notices.map((n) => ({
        id: n.id,
        title: n.title,
        body: n.body,
        important: n.important,
        createdAt: n.createdAt.toISOString(),
      })),
    ),
  );
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as { id?: string };
  if (!body.id) return json({ error: "id required" }, 400);
  await dismissNotice(auth.userId, body.id);
  return json({ ok: true });
}
