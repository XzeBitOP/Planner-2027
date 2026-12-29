import { commanderStatus } from "./status";

const TIMEOUT_MS = 18_000;

type ChatMessage = { role: "system" | "user" | "assistant"; content: string };

async function callModel(model: string, messages: ChatMessage[]): Promise<string> {
  const base = process.env.OPENROUTER_BASE_URL || "https://openrouter.ai/api/v1";
  const key = process.env.OPENROUTER_API_KEY;
  if (!key) throw new Error("offline");
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  try {
    const response = await fetch(`${base.replace(/\/$/, "")}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
        "HTTP-Referer": process.env.APP_URL || "https://planner-2027-app-pi.vercel.app",
        "X-Title": "LimitBreaker 2027",
      },
      body: JSON.stringify({
        model,
        messages,
        temperature: 0.4,
        max_tokens: 700,
      }),
      signal: controller.signal,
    });
    if (!response.ok) {
      throw new Error(`model ${model} failed: ${response.status}`);
    }
    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) throw new Error("empty completion");
    return text;
  } finally {
    clearTimeout(timer);
  }
}

export async function commanderComplete(messages: ChatMessage[]): Promise<{
  online: boolean;
  model: string | null;
  text: string;
}> {
  const status = commanderStatus({ apiKey: process.env.OPENROUTER_API_KEY });
  if (!status.online) {
    return {
      online: false,
      model: null,
      text: "COMMANDER AI is offline. Add OPENROUTER_API_KEY in Vercel to enable briefings. Missions, debt, recovery, and smoking logs continue without AI.",
    };
  }
  const primary = process.env.PRIMARY_MODEL || "google/gemma-4-31b-it:free";
  const fallback = process.env.FALLBACK_MODEL || "nvidia/nemotron-3.5-super-vl:free";
  try {
    const text = await callModel(primary, messages);
    return { online: true, model: primary, text };
  } catch {
    try {
      const text = await callModel(fallback, messages);
      return { online: true, model: fallback, text };
    } catch {
      return {
        online: false,
        model: null,
        text: "COMMANDER AI could not be reached. Deterministic systems remain online.",
      };
    }
  }
}

export function commanderSystemPrompt(displayName: string) {
  return [
    `You are COMMANDER AI for LimitBreaker 2027, speaking to ${displayName}.`,
    "You evaluate performance, suggest missions, recommend recovery schedules, and analyse spending.",
    "You cannot alter a transaction, mark a task completed, forgive a penalty, or modify debt.",
    "Any change requires an explicit application action confirmed by the user.",
    "Be direct, concise, and specific. Use IST. Currency is INR.",
    "₹200/hour is an earning-equivalent recovery benchmark, not disposable income.",
    "Never suggest raising Naam Mantra Jap duration or intensity. It is a consistency practice only.",
    "Never include Sadhana in limit-break or progressive-difficulty challenges.",
    "Workout progression suggestions require the user's explicit acceptance.",
    "Hospital emergencies are documented exceptions, not discipline failures. Do not impose sleep times.",
  ].join(" ");
}
