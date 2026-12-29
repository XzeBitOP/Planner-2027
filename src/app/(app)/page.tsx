"use client";

import { useEffect, useState } from "react";
import { api, cached } from "@/lib/client";
import { DayBoard } from "@/components/DayBoard";
import { Panel } from "@/components/ui";
import { inr, hoursLabel } from "@/lib/format";

type Dash = Parameters<typeof DayBoard>[0]["data"] & {
  finance: { outstanding: number; recoveryHours: number };
  smoking: { todayCount: number; yesterdayCount: number; weekAverage: number; streak: number; milestone: { label: string } };
  challenge: { title: string; description: string } | null;
  ai: { label: string; reason: string | null };
};

export default function CommandPage() {
  const [data, setData] = useState<Dash | null>(cached<Dash>("/api/dashboard"));

  async function reload() {
    setData(await api<Dash>("/api/dashboard"));
  }

  useEffect(() => {
    reload().catch(() => undefined);
  }, []);

  if (!data) return <p className="text-sm text-[var(--muted)]">Loading dayboard…</p>;

  return (
    <div className="space-y-4">
      <DayBoard data={data} onReload={reload} />
      <div className="grid gap-4 md:grid-cols-3">
        <Panel kicker="FINANCE" title="Outstanding">
          <div className="text-2xl font-semibold">{inr(data.finance.outstanding)}</div>
          <p className="text-sm text-[var(--muted)]">{hoursLabel(data.finance.recoveryHours)} recovery</p>
        </Panel>
        <Panel kicker="CESSATION" title="Cigarettes today">
          <div className="text-2xl font-semibold">{data.smoking.todayCount}</div>
          <p className="text-sm text-[var(--amber)]">{data.smoking.milestone.label}</p>
        </Panel>
        <Panel kicker="LIMIT BREAK" title={data.challenge?.title || "Weekly challenge"}>
          <p className="text-sm text-[var(--muted)]">{data.challenge?.description}</p>
        </Panel>
      </div>
    </div>
  );
}
