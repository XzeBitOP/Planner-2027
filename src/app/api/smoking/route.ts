import { isResponse, json, requireUser } from "@/lib/http";
import {
  logCigarette,
  logCraving,
  smokingState,
  undoOrDelete,
  updateSmokingSettings,
} from "@/lib/services/smoking";
import type { CessationStatus } from "@/lib/engines/smoking";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  return json(await smokingState(auth.userId));
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as Record<string, unknown>;
  try {
    if (body.kind === "cigarette") return json(await logCigarette(auth.userId), 201);
    if (body.kind === "craving") {
      return json(
        await logCraving(
          auth.userId,
          body.intensity ? Number(body.intensity) : undefined,
          body.trigger ? String(body.trigger) : undefined,
          body.note ? String(body.note) : undefined,
        ),
        201,
      );
    }
    if (body.kind === "undo" || body.kind === "delete") {
      return json(await undoOrDelete(auth.userId, String(body.id), body.kind === "undo"));
    }
    if (body.kind === "settings") {
      await updateSmokingSettings(auth.userId, {
        cessationStatus: body.cessationStatus as CessationStatus | undefined,
        quitDeadline: body.quitDeadline ? String(body.quitDeadline) : undefined,
      });
      return json(await smokingState(auth.userId));
    }
    return json({ error: "Unknown smoking action" }, 400);
  } catch (error) {
    return json({ error: error instanceof Error ? error.message : "Failed" }, 400);
  }
}
