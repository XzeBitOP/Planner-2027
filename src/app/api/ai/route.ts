import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { aiConversations } from "@/db/schema";
import { commanderComplete, commanderSystemPrompt } from "@/lib/ai/commander";
import { commanderStatus } from "@/lib/ai/status";
import { isResponse, json, requireUser } from "@/lib/http";
import { dashboard, getProfile } from "@/lib/services/dashboard";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const db = getDb();
  const messages = await db
    .select()
    .from(aiConversations)
    .where(eq(aiConversations.userId, auth.userId))
    .orderBy(desc(aiConversations.createdAt));
  return json({
    status: commanderStatus({ apiKey: process.env.OPENROUTER_API_KEY }),
    messages: messages.reverse(),
  });
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as { message?: string; mode?: "chat" | "briefing" };
  const profile = await getProfile(auth.userId);
  const name = profile?.displayName || "Operator";
  const snap = await dashboard(auth.userId);
  const userText =
    body.mode === "briefing"
      ? `Give a daily briefing for ${name}. Snapshot: ${JSON.stringify({
          finance: snap.finance,
          smoking: snap.smoking,
          missions: snap.missions,
          year: snap.year,
        })}`
      : (body.message || "").trim();
  if (!userText) return json({ error: "message required" }, 400);

  const db = getDb();
  await db.insert(aiConversations).values({ userId: auth.userId, role: "user", content: userText });
  const result = await commanderComplete([
    { role: "system", content: commanderSystemPrompt(name) },
    { role: "user", content: userText },
  ]);
  await db.insert(aiConversations).values({
    userId: auth.userId,
    role: "assistant",
    content: result.text,
  });
  return json(result);
}
