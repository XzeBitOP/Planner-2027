"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BookOpen,
  Briefcase,
  CreditCard,
  HeartPulse,
  MapPin,
  Mic,
  Phone,
  ShoppingBag,
  Check,
} from "lucide-react";
import { api } from "@/lib/client";
import { greetingFor } from "@/lib/greeting";
import { formatIst, istDate, istParts } from "@/lib/ist";
import { Button, Input, Panel, Textarea } from "@/components/ui";

type Item = {
  id: string;
  title: string;
  dueAt: string;
  status: string;
  kind: string;
  todoType: string | null;
  commitment: boolean;
  payLink: boolean;
  sortOrder: number;
  optional: boolean;
};

type Parsed = {
  title: string;
  type: string;
  domain: string;
  priority: string;
  dueHint: string | null;
  dueAt: string | null;
  commitment: boolean;
  payLink: boolean;
};

type Dash = {
  today: string;
  profile: { displayName: string | null };
  todayItems: Item[];
  water: { glasses: number; goal: number };
  journal: { body: string };
  workout: { id: string; title: string; status: string; optional: boolean }[];
  sadhana: { streak: number; consistency: number };
  smoking: { todayCount: number };
};

const ICONS: Record<string, typeof Phone> = {
  call: Phone,
  visit: MapPin,
  errand: ShoppingBag,
  pay: CreditCard,
  study: BookOpen,
  work: Briefcase,
  health: HeartPulse,
};

export function DayBoard({ data, onReload }: { data: Dash; onReload: () => Promise<void> }) {
  const name = data.profile.displayName || "Operator";
  const [text, setText] = useState("");
  const [preview, setPreview] = useState<Parsed[] | null>(null);
  const [source, setSource] = useState("");
  const [listening, setListening] = useState(false);
  const [journal, setJournal] = useState(data.journal.body);
  const [focusLeft, setFocusLeft] = useState(25 * 60);
  const [focusOn, setFocusOn] = useState(false);
  const [focusTask, setFocusTask] = useState("");
  const dateLine = new Intl.DateTimeFormat("en-IN", {
    timeZone: "Asia/Kolkata",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  useEffect(() => {
    if (!focusOn) return;
    const id = window.setInterval(() => {
      setFocusLeft((s) => {
        if (s <= 1) {
          window.clearInterval(id);
          setFocusOn(false);
          api("/api/focus", { method: "POST", body: JSON.stringify({ minutes: 25, taskId: focusTask || undefined }) }).catch(
            () => undefined,
          );
          return 25 * 60;
        }
        return s - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [focusOn, focusTask]);

  const habits = useMemo(
    () => data.todayItems.filter((i) => i.kind === "study" || i.kind === "sadhana" || i.kind === "workout"),
    [data.todayItems],
  );

  async function parseDump(event?: FormEvent) {
    event?.preventDefault();
    if (!text.trim()) return;
    const result = await api<{ items: Parsed[]; source: string }>("/api/todos/parse", {
      method: "POST",
      body: JSON.stringify({ text }),
    });
    setPreview(result.items);
    setSource(result.source);
  }

  async function confirmDump() {
    if (!preview) return;
    await api("/api/todos", { method: "POST", body: JSON.stringify({ items: preview }) });
    setPreview(null);
    setText("");
    await onReload();
  }

  function speak() {
    const Speech = (window as unknown as { webkitSpeechRecognition?: new () => {
      lang: string;
      start: () => void;
      onresult: ((event: { results: Array<Array<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
    }; SpeechRecognition?: new () => {
      lang: string;
      start: () => void;
      onresult: ((event: { results: Array<Array<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
    } }).SpeechRecognition || (window as unknown as { webkitSpeechRecognition?: new () => {
      lang: string;
      start: () => void;
      onresult: ((event: { results: Array<Array<{ transcript: string }>> }) => void) | null;
      onerror: (() => void) | null;
      onend: (() => void) | null;
    } }).webkitSpeechRecognition;
    if (!Speech) {
      alert("Speech recognition is not available here. Use the keyboard dictation key, then edit the sentence.");
      return;
    }
    const rec = new Speech();
    rec.lang = "en-IN";
    rec.onresult = (event) => {
      setText(event.results[0][0].transcript);
      setListening(false);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    setListening(true);
    rec.start();
  }

  async function complete(id: string) {
    await api(`/api/tasks/${id}/complete`, { method: "POST", body: JSON.stringify({}) });
    await onReload();
  }

  async function snooze(id: string) {
    await api(`/api/todos/${id}`, { method: "PATCH", body: JSON.stringify({ snooze: true }) });
    await onReload();
  }

  async function remove(id: string) {
    await api(`/api/todos/${id}`, { method: "DELETE" });
    await onReload();
  }

  async function saveTitle(id: string, title: string) {
    await api(`/api/todos/${id}`, { method: "PATCH", body: JSON.stringify({ title }) });
  }

  async function reorder(from: number, to: number) {
    const list = [...data.todayItems];
    const [moved] = list.splice(from, 1);
    list.splice(to, 0, moved);
    await Promise.all(list.map((item, index) => api(`/api/todos/${item.id}`, { method: "PATCH", body: JSON.stringify({ sortOrder: index }) })));
    await onReload();
  }

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() + i - 3);
    return d;
  });

  return (
    <div className="space-y-4 pb-16">
      <div className="hero-shell panel">
        <img src="/hero-dusk-lake.jpg" alt="" />
        <div className="hero-copy">
          <div className="text-sm text-white/70">{dateLine}</div>
          <h1 className="mt-1 text-3xl font-semibold md:text-4xl">{greetingFor(name)}</h1>
          <p className="mt-2 max-w-xl text-sm text-white/70">SYSTEM dayboard · IST {istParts().hour.toString().padStart(2, "0")}:{istParts().minute.toString().padStart(2, "0")}</p>
          <form onSubmit={parseDump} className="mt-5 flex flex-col gap-2 md:flex-row">
            <Input
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Type your day in one sentence"
              className="bg-black/30"
            />
            <Button type="button" variant="ghost" onClick={speak}>
              <Mic size={16} /> {listening ? "Listening" : "Speak"}
            </Button>
            <Button type="submit">Plan it</Button>
          </form>
        </div>
      </div>

      {preview ? (
        <Panel kicker="PREVIEW" title={`Parsed with ${source === "ai" ? "Commander AI" : "rule fallback"}`}>
          <div className="space-y-2">
            {preview.map((item, index) => (
              <div key={`${item.title}-${index}`} className="flex items-center justify-between rounded-md border border-[var(--line)] p-2 text-sm">
                <span>
                  {item.title} · {item.type}
                  {item.dueHint ? ` · ${item.dueHint}` : ""}
                </span>
                <label className="text-xs text-[var(--muted)]">
                  <input
                    type="checkbox"
                    checked={item.commitment}
                    onChange={(e) =>
                      setPreview((prev) =>
                        prev ? prev.map((row, i) => (i === index ? { ...row, commitment: e.target.checked } : row)) : prev,
                      )
                    }
                  />{" "}
                  commitment
                </label>
              </div>
            ))}
          </div>
          <div className="mt-3 flex gap-2">
            <Button onClick={confirmDump}>Save to today</Button>
            <Button variant="ghost" onClick={() => setPreview(null)}>
              Cancel
            </Button>
          </div>
        </Panel>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
        <Panel kicker="TODAY" title="Planned items">
          <div className="space-y-2">
            {data.todayItems.map((item, index) => {
              const Icon = ICONS[item.todoType || ""] || Briefcase;
              const done = item.status === "completed" || item.status === "recovered";
              return (
                <div
                  key={item.id}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData("text/plain", String(index))}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    const from = Number(e.dataTransfer.getData("text/plain"));
                    reorder(from, index).catch(() => undefined);
                  }}
                  className={`flex items-center gap-2 rounded-xl border border-[var(--line)] p-3 ${done ? "todo-done opacity-60" : ""}`}
                >
                  <button onClick={() => complete(item.id)} className="rounded-full border border-[var(--cyan)] p-1 text-[var(--cyan)]">
                    <Check size={14} />
                  </button>
                  <Icon size={16} className="text-[var(--cyan)]" />
                  <div className="min-w-0 flex-1">
                    <input
                      className="w-full bg-transparent text-sm outline-none"
                      defaultValue={item.title}
                      onBlur={(e) => {
                        if (item.kind === "todo" && e.target.value !== item.title) saveTitle(item.id, e.target.value);
                      }}
                    />
                    <div className="text-[11px] text-[var(--muted)]">
                      {formatIst(item.dueAt)} · {item.status}
                      {item.commitment ? " · commitment" : " · quick to-do"}
                    </div>
                  </div>
                  {item.payLink ? (
                    <Link href="/finance" className="text-xs text-[var(--amber)]">
                      Pay card
                    </Link>
                  ) : null}
                  {item.kind === "todo" ? (
                    <>
                      <button className="text-xs text-[var(--muted)]" onClick={() => snooze(item.id)}>
                        Tomorrow
                      </button>
                      <button className="text-xs text-[var(--rose)]" onClick={() => remove(item.id)}>
                        Delete
                      </button>
                    </>
                  ) : null}
                </div>
              );
            })}
          </div>
        </Panel>
        <div className="space-y-4">
          <Panel kicker="WATER" title="Glass tracker">
            <div className="flex items-center gap-4">
              <div className="water-glass">
                <span style={{ height: `${Math.min(100, (data.water.glasses / data.water.goal) * 100)}%` }} />
              </div>
              <div>
                <div className="text-2xl font-semibold">
                  {data.water.glasses}/{data.water.goal}
                </div>
                <div className="mt-2 flex gap-2">
                  <Button onClick={() => api("/api/water", { method: "POST", body: JSON.stringify({ delta: 1 }) }).then(onReload)}>
                    +1
                  </Button>
                  <Button variant="ghost" onClick={() => api("/api/water", { method: "POST", body: JSON.stringify({ delta: -1 }) }).then(onReload)}>
                    -1
                  </Button>
                </div>
              </div>
            </div>
          </Panel>
          <Panel kicker="HABITS" title="Today checklist">
            {habits.map((habit) => (
              <label key={habit.id} className="mb-2 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={habit.status === "completed" || habit.status === "recovered"} onChange={() => complete(habit.id)} />
                {habit.title}
              </label>
            ))}
          </Panel>
          <Panel kicker="FOCUS" title="Pomodoro">
            <div className="text-3xl font-semibold">
              {String(Math.floor(focusLeft / 60)).padStart(2, "0")}:{String(focusLeft % 60).padStart(2, "0")}
            </div>
            <select
              className="mt-2 w-full rounded-md border border-[var(--line)] bg-black/20 px-3 py-2 text-sm"
              value={focusTask}
              onChange={(e) => setFocusTask(e.target.value)}
            >
              <option value="">Log against a study / task</option>
              {data.todayItems
                .filter((i) => i.kind === "study" || i.kind === "todo")
                .map((i) => (
                  <option key={i.id} value={i.id}>
                    {i.title}
                  </option>
                ))}
            </select>
            <Button className="mt-2" onClick={() => setFocusOn((v) => !v)}>
              {focusOn ? "Pause" : "Start 25 min"}
            </Button>
          </Panel>
        </div>
      </div>

      <Panel kicker="JOURNAL" title="Short daily note">
        <Textarea rows={3} value={journal} onChange={(e) => setJournal(e.target.value)} />
        <Button className="mt-2" variant="ghost" onClick={() => api("/api/journal", { method: "POST", body: JSON.stringify({ body: journal }) })}>
          Save journal
        </Button>
      </Panel>

      <div className="flex gap-2 overflow-x-auto pb-2">
        {days.map((day) => {
          const iso = istDate(day);
          const active = iso === data.today;
          return (
            <div
              key={iso}
              className={`min-w-16 rounded-xl border px-3 py-2 text-center text-xs ${active ? "border-[var(--cyan)] text-[var(--cyan)]" : "border-[var(--line)] text-[var(--muted)]"}`}
            >
              <div>{day.toLocaleDateString("en-IN", { weekday: "short", timeZone: "Asia/Kolkata" })}</div>
              <div className="text-base font-semibold">{day.toLocaleDateString("en-IN", { day: "numeric", timeZone: "Asia/Kolkata" })}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
