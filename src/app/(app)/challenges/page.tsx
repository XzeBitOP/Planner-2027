"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Button, Input, Panel } from "@/components/ui";

type Challenge = {
  id: string;
  weekStart: string;
  title: string;
  description: string;
  domain: string;
  baseline: string;
  target: string;
  actual: string | null;
  difficulty: number;
  status: string;
};

export default function ChallengesPage() {
  const [rows, setRows] = useState<Challenge[]>([]);
  const [actual, setActual] = useState("");

  async function load() {
    setRows(await api<Challenge[]>("/api/challenges"));
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function evaluate(event: FormEvent) {
    event.preventDefault();
    await api("/api/challenges", { method: "POST", body: JSON.stringify({ actual: Number(actual) }) });
    setActual("");
    await load();
  }

  const current = rows[0];

  return (
    <div className="space-y-4">
      <Panel kicker="THIS WEEK" title={current?.title || "Generating challenge…"}>
        <p className="text-sm text-[var(--muted)]">{current?.description}</p>
        {current ? (
          <p className="mt-2 text-sm">
            Domain {current.domain} · baseline {current.baseline} · target {current.target} · difficulty {current.difficulty} · {current.status}
          </p>
        ) : null}
        {current?.status === "active" ? (
          <form onSubmit={evaluate} className="mt-3 flex gap-2">
            <Input placeholder="Actual result" value={actual} onChange={(e) => setActual(e.target.value)} />
            <Button type="submit">Evaluate</Button>
          </form>
        ) : null}
      </Panel>
      <Panel kicker="HISTORY" title="Previous attempts">
        <div className="space-y-2">
          {rows.map((row) => (
            <div key={row.id} className="rounded-md border border-[var(--line)] p-3 text-sm">
              {row.weekStart} · {row.title} · {row.status}
              {row.status === "failed" ? " · recorded as failed attempt, workload not increased" : ""}
            </div>
          ))}
        </div>
      </Panel>
    </div>
  );
}
