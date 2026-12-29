"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Button, Input, Panel } from "@/components/ui";

type Slot = {
  id: string;
  title: string;
  status: string;
  optional: boolean;
  exercises: string[];
};

type Suggestion = {
  id: string;
  exercise: string;
  reason: string;
};

export default function WorkoutsPage() {
  const [slots, setSlots] = useState<Slot[]>([]);
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [taskId, setTaskId] = useState("");
  const [exercise, setExercise] = useState("");
  const [sets, setSets] = useState("3");
  const [reps, setReps] = useState("8");
  const [weight, setWeight] = useState("0");

  async function load() {
    const data = await api<{ today: Slot[] }>("/api/workouts");
    setSlots(data.today);
    if (!taskId && data.today[0]) {
      setTaskId(data.today[0].id);
      setExercise(data.today[0].exercises[0] || "");
    }
    setSuggestions(await api<Suggestion[]>("/api/progression"));
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function log(event: FormEvent) {
    event.preventDefault();
    await api("/api/workouts", {
      method: "POST",
      body: JSON.stringify({
        taskId,
        exercise,
        sets: Number(sets),
        reps: Number(reps),
        weightKg: Number(weight),
      }),
    });
    await load();
  }

  async function resolve(id: string, accept: boolean) {
    await api("/api/progression", { method: "POST", body: JSON.stringify({ id, accept }) });
    await load();
  }

  const selected = slots.find((s) => s.id === taskId);

  return (
    <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
      <Panel kicker="LOG LIFT" title="Sets / reps / weight">
        <form onSubmit={log} className="space-y-2">
          <select
            className="w-full rounded-md border border-[var(--line)] bg-[#0b1017] px-3 py-2"
            value={taskId}
            onChange={(e) => {
              setTaskId(e.target.value);
              const slot = slots.find((s) => s.id === e.target.value);
              setExercise(slot?.exercises[0] || "");
            }}
          >
            {slots.map((slot) => (
              <option key={slot.id} value={slot.id}>
                {slot.title}
              </option>
            ))}
          </select>
          <select
            className="w-full rounded-md border border-[var(--line)] bg-[#0b1017] px-3 py-2"
            value={exercise}
            onChange={(e) => setExercise(e.target.value)}
          >
            {(selected?.exercises ?? []).map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
          <Input value={sets} onChange={(e) => setSets(e.target.value)} placeholder="Sets" />
          <Input value={reps} onChange={(e) => setReps(e.target.value)} placeholder="Reps" />
          <Input value={weight} onChange={(e) => setWeight(e.target.value)} placeholder="Weight kg" />
          <Button type="submit" className="w-full">
            Log set
          </Button>
        </form>
      </Panel>
      <div className="space-y-4">
        <Panel kicker="TODAY" title="Workout routine">
          <div className="space-y-2">
            {slots.map((slot) => (
              <div key={slot.id} className="rounded-md border border-[var(--line)] p-3 text-sm">
                <div className="font-medium">{slot.title}</div>
                <div className="text-xs text-[var(--muted)]">
                  {slot.status}
                  {slot.optional ? " · optional, skip without penalty, small bonus XP if done" : ""}
                </div>
                <div className="mt-1 text-xs text-[var(--muted)]">{slot.exercises.join(" · ")}</div>
              </div>
            ))}
            {slots.length === 0 ? <p className="text-sm text-[var(--muted)]">Sunday 11:00 is rest. Nothing to miss.</p> : null}
          </div>
        </Panel>
        <Panel kicker="LIMIT BREAK" title="Progression suggestions">
          <p className="mb-2 text-xs text-[var(--muted)]">Suggestions do nothing until you accept them.</p>
          {suggestions.map((s) => (
            <div key={s.id} className="mb-2 rounded-md border border-[var(--line)] p-3 text-sm">
              <p>{s.reason}</p>
              <div className="mt-2 flex gap-2">
                <Button onClick={() => resolve(s.id, true)}>Accept</Button>
                <Button variant="ghost" onClick={() => resolve(s.id, false)}>
                  Decline
                </Button>
              </div>
            </div>
          ))}
          {suggestions.length === 0 ? <p className="text-sm text-[var(--muted)]">No pending progression suggestions.</p> : null}
        </Panel>
      </div>
    </div>
  );
}
