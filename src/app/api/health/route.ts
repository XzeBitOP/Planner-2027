import { json } from "@/lib/http";
import { commanderStatus } from "@/lib/ai/status";

export async function GET() {
  return json({
    ok: true,
    app: "LimitBreaker 2027",
    ai: commanderStatus({ apiKey: process.env.OPENROUTER_API_KEY }),
  });
}
