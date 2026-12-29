import { json } from "@/lib/http";
import { runTick } from "@/lib/services/cron";

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  const auth = request.headers.get("authorization");
  if (!secret || auth !== `Bearer ${secret}`) {
    return json({ error: "Unauthorized" }, 401);
  }
  return json(await runTick());
}

export async function POST(request: Request) {
  return GET(request);
}
