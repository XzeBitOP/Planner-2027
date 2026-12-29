import { desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { taskEvents } from "@/db/schema";
import { isResponse, json, requireUser } from "@/lib/http";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const db = getDb();
  const events = await db
    .select()
    .from(taskEvents)
    .where(eq(taskEvents.userId, auth.userId))
    .orderBy(desc(taskEvents.createdAt));
  return json(events);
}
