"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Button, Input, Panel } from "@/components/ui";
import { formatIst } from "@/lib/ist";

type Task = {
  id: string;
  title: string;
  domain: string;
  dueAt: string;
  status: string;
  isRecovery: boolean;
  penaltyOpen: boolean;
  recurrence: string;
  kind?: string;
  defaultMinutes?: number | null;
  actualMinutes?: number | null;
  optional?: boolean;
  consistencyOnly?: boolean;
};

export default function MissionsPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [domain, setDomain] = useState("discipline");
  const [recurrence, setRecurrence] = useState("none");
  const [reason, setReason] = useState("");
  const [minutes, setMinutes] = useState<Record<string, string>>({});

  async function load() {
    setTasks(await api<Task[]>("/api/tasks"));
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function create(event: FormEvent) {
    event.preventDefault();
    await api("/api/tasks", {
      method: "POST",
      body: JSON.stringify({ title, dueAt: new Date(dueAt).toISOString(), domain, recurrence }),
    });
    setTitle("");
    await load();
  }

  async function complete(id: string) {
    const actualMinutes = minutes[id] ? Number(minutes[id]) : undefined;
    await api(`/api/tasks/${id}/complete`, {
      method: "POST",
      body: JSON.stringify({ actualMinutes }),
    });
    await load();
  }

  async function except(id: string) {
    if (!reason.trim()) return;
    await api(`/api/tasks/${id}/exception`, { method: "POST", body: JSON.stringify({ reason }) });
    setReason("");
    await load();
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Panel kicker="NEW MISSION" title="Commit">
        <form onSubmit={create} className="space-y-2">
          <Input placeholder="Mission title" value={title} onChange={(e) => setTitle(e.target.value)} required />
          <Input type="datetime-local" value={dueAt} onChange={(e) => setDueAt(e.target.value)} required />
          <select className="w-full rounded-md border border-[var(--line)] bg-[#0b1017] px-3 py-2" value={domain} onChange={(e) => setDomain(e.target.value)}>
            <option value="clinical">Clinical knowledge</option>
            <option value="fitness">Fitness</option>
            <option value="business">Business</option>
            <option value="discipline">Discipline</option>
            <option value="communication">Communication</option>
          </select>
          <select className="w-full rounded-md border border-[var(--line)] bg-[#0b1017] px-3 py-2" value={recurrence} onChange={(e) => setRecurrence(e.target.value)}>
            <option value="none">One-off</option>
            <option value="daily">Daily</option>
            <option value="weekdays">Weekdays</option>
            <option value="weekly">Weekly</option>
          </select>
          <Button type="submit" className="w-full">
            Add mission
          </Button>
        </form>
        <Input className="mt-4" placeholder="Exception reason (illness / emergency)" value={reason} onChange={(e) => setReason(e.target.value)} />
      </Panel>
      <Panel kicker="BOARD" title="Missions">
        <div className="space-y-2">
          {tasks.map((task) => (
            <div key={task.id} className="rounded-lg border border-[var(--line)] p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-medium">{task.title}</div>
                  <div className="text-xs text-[var(--muted)]">
                    {task.domain} · {formatIst(task.dueAt)} · {task.status}
                    {task.isRecovery ? " · recovery" : ""}
                    {task.penaltyOpen ? " · penalty open" : ""}
                    {task.recurrence !== "none" ? ` · ${task.recurrence}` : ""}
                    {task.kind ? ` · ${task.kind}` : ""}
                    {task.defaultMinutes ? ` · default ${task.defaultMinutes} min` : ""}
                    {task.optional ? " · optional" : ""}
                    {task.consistencyOnly ? " · consistency only" : ""}
                  </div>
                  {task.kind === "study" || task.kind === "sadhana" ? (
                    <input
                      className="mt-2 w-32 rounded-md border border-[var(--line)] bg-[#0b1017] px-2 py-1 text-xs"
                      placeholder={task.kind === "sadhana" ? "minutes (optional)" : "actual minutes"}
                      value={minutes[task.id] ?? ""}
                      onChange={(e) => setMinutes((prev) => ({ ...prev, [task.id]: e.target.value }))}
                    />
                  ) : null}
                </div>
                <div className="flex gap-2">
                  {task.status === "pending" || task.status === "recovery" ? (
                    <Button onClick={() => complete(task.id)}>Complete</Button>
                  ) : null}
                  {task.status === "pending" || task.status === "recovery" || task.status === "missed" ? (
                    <Button variant="ghost" onClick={() => except(task.id)}>
                      Exception
                    </Button>
                  ) : null}
                </div>
              </div>
            </div>
          ))}
          {tasks.length === 0 ? <p className="text-sm text-[var(--muted)]">No missions yet. Add the first commitment.</p> : null}
        </div>
      </Panel>
    </div>
  );
}
