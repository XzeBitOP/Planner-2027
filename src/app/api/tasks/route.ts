import { isResponse, json, requireUser } from "@/lib/http";
import { createTask, listTasks, processAccountability } from "@/lib/services/tasks";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  await processAccountability(auth.userId);
  return json(await listTasks(auth.userId));
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as {
    title?: string;
    notes?: string;
    domain?: string;
    dueAt?: string;
    recurrence?: "none" | "daily" | "weekdays" | "weekly";
    weeklyWeekday?: number;
  };
  if (!body.title || !body.dueAt) return json({ error: "title and dueAt required" }, 400);
  const task = await createTask(auth.userId, {
    title: body.title,
    notes: body.notes,
    domain: body.domain,
    dueAt: body.dueAt,
    recurrence: body.recurrence,
    weeklyWeekday: body.weeklyWeekday,
  });
  return json(task, 201);
}
