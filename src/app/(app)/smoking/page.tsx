"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { api } from "@/lib/client";
import { Button, Input, Panel } from "@/components/ui";
import { formatIst } from "@/lib/ist";

type State = {
  todayCount: number;
  yesterdayCount: number;
  weekAverage: number;
  cravingsToday: number;
  streak: number;
  series: { date: string; cigarettes: number; cravings: number }[];
  milestone: { label: string; deadline: string; status: string };
  events: { id: string; kind: string; occurredAt: string; deletedAt: string | null }[];
};

export default function SmokingPage() {
  const [data, setData] = useState<State | null>(null);
  const [lastId, setLastId] = useState<string | null>(null);
  const [undoUntil, setUndoUntil] = useState(0);
  const [trigger, setTrigger] = useState("");

  async function load() {
    setData(await api<State>("/api/smoking"));
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function plusOne() {
    const row = await api<{ id: string }>("/api/smoking", { method: "POST", body: JSON.stringify({ kind: "cigarette" }) });
    setLastId(row.id);
    setUndoUntil(Date.now() + 10_000);
    await load();
  }

  async function undo() {
    if (!lastId || Date.now() > undoUntil) return;
    await api("/api/smoking", { method: "POST", body: JSON.stringify({ kind: "undo", id: lastId }) });
    setLastId(null);
    await load();
  }

  async function remove(id: string) {
    await api("/api/smoking", { method: "POST", body: JSON.stringify({ kind: "delete", id }) });
    await load();
  }

  async function craving() {
    await api("/api/smoking", { method: "POST", body: JSON.stringify({ kind: "craving", trigger }) });
    setTrigger("");
    await load();
  }

  async function markQuit() {
    await api("/api/smoking", { method: "POST", body: JSON.stringify({ kind: "settings", cessationStatus: "quit" }) });
    await load();
  }

  if (!data) return <p className="text-sm text-[var(--muted)]">Loading cessation log…</p>;

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Panel kicker="LOG" title="One tap, one cigarette">
        <div className="text-4xl font-semibold">{data.todayCount}</div>
        <p className="text-sm text-[var(--muted)]">today · yesterday {data.yesterdayCount} · 7-day avg {data.weekAverage}</p>
        <Button className="mt-4 w-full py-4 text-lg" onClick={plusOne}>
          +1 cigarette
        </Button>
        {lastId && Date.now() < undoUntil ? (
          <Button className="mt-2 w-full" variant="amber" onClick={undo}>
            Undo last log
          </Button>
        ) : null}
        <div className="mt-4 space-y-2">
          <Input placeholder="Craving trigger" value={trigger} onChange={(e) => setTrigger(e.target.value)} />
          <Button className="w-full" variant="ghost" onClick={craving}>
            Log craving
          </Button>
        </div>
        <p className="mt-3 text-xs text-[var(--muted)]">Cravings today: {data.cravingsToday}. Smoke-free streak {data.streak} is secondary.</p>
        <p className="mt-2 text-sm text-[var(--amber)]">{data.milestone.label}</p>
        <Button className="mt-3 w-full" variant="ghost" onClick={markQuit}>
          Mark quit
        </Button>
      </Panel>
      <div className="space-y-4">
        <Panel kicker="14 DAYS" title="Cigarettes per day">
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.series}>
                <XAxis dataKey="date" hide />
                <YAxis allowDecimals={false} stroke="#8b9bb0" />
                <Tooltip />
                <Bar dataKey="cigarettes" fill="#3ee0c5" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
        <Panel kicker="HISTORY" title="Events">
          <div className="space-y-2">
            {data.events
              .filter((e) => !e.deletedAt)
              .slice(0, 20)
              .map((event) => (
                <div key={event.id} className="flex items-center justify-between rounded-md border border-[var(--line)] px-3 py-2 text-sm">
                  <span>
                    {event.kind} · {formatIst(event.occurredAt)}
                  </span>
                  <Button variant="ghost" onClick={() => remove(event.id)}>
                    Delete
                  </Button>
                </div>
              ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
