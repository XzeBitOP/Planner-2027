"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Button, Textarea, Panel } from "@/components/ui";

type Payload = {
  status: { online: boolean; label: string; reason: string | null };
  messages: { id: string; role: string; content: string }[];
};

export default function CommanderPage() {
  const [data, setData] = useState<Payload | null>(null);
  const [message, setMessage] = useState("");

  async function load() {
    setData(await api<Payload>("/api/ai"));
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function send(event: FormEvent) {
    event.preventDefault();
    await api("/api/ai", { method: "POST", body: JSON.stringify({ message }) });
    setMessage("");
    await load();
  }

  return (
    <div className="space-y-4">
      <Panel kicker="COMMANDER AI" title={data?.status.label || "COMMANDER AI"}>
        <p className="text-sm text-[var(--muted)]">
          {data?.status.reason || "AI can advise. It cannot change debt, complete missions, or forgive penalties."}
        </p>
      </Panel>
      <Panel kicker="CHANNEL" title="Conversation">
        <div className="mb-3 max-h-[50vh] space-y-2 overflow-auto">
          {data?.messages.map((m) => (
            <div key={m.id} className={`rounded-md p-3 text-sm ${m.role === "assistant" ? "bg-[#132029]" : "bg-[#1a160c]"}`}>
              <div className="sys-label mb-1">{m.role}</div>
              <div className="whitespace-pre-wrap">{m.content}</div>
            </div>
          ))}
        </div>
        <form onSubmit={send} className="space-y-2">
          <Textarea rows={3} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="Ask for analysis or a recovery schedule" />
          <Button type="submit">Send</Button>
        </form>
      </Panel>
    </div>
  );
}
