import { getDb } from "@/db";
import { taskEvents } from "@/db/schema";
import type { EngineEvent } from "@/lib/engines/accountability";

export async function writeEvents(userId: string, events: EngineEvent[]) {
  if (events.length === 0) return;
  const db = getDb();
  await db.insert(taskEvents).values(
    events.map((event) => ({
      userId,
      taskId: event.taskId,
      eventType: event.type,
      payload: event.payload ?? {},
    })),
  );
}
