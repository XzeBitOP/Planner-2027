import { isResponse, json, requireUser } from "@/lib/http";
import { listWorkoutLogs, logWorkoutSet, todayWorkout } from "@/lib/services/workouts";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const url = new URL(request.url);
  const taskId = url.searchParams.get("taskId") ?? undefined;
  return json({
    today: await todayWorkout(auth.userId),
    logs: await listWorkoutLogs(auth.userId, taskId),
  });
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as {
    taskId?: string;
    exercise?: string;
    sets?: number;
    reps?: number;
    weightKg?: number;
  };
  if (!body.taskId || !body.exercise) return json({ error: "taskId and exercise required" }, 400);
  try {
    return json(
      await logWorkoutSet(auth.userId, {
        taskId: body.taskId,
        exercise: body.exercise,
        sets: Number(body.sets || 0),
        reps: Number(body.reps || 0),
        weightKg: Number(body.weightKg || 0),
      }),
      201,
    );
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Failed" }, 400);
  }
}
