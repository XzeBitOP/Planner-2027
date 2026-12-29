"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Activity,
  Banknote,
  Bot,
  Cigarette,
  Flag,
  LayoutDashboard,
  ScrollText,
  Settings,
  Swords,
  Dumbbell,
} from "lucide-react";
import { api } from "@/lib/client";
import { Button } from "./ui";

const NAV = [
  { href: "/", label: "Command", icon: LayoutDashboard },
  { href: "/missions", label: "Missions", icon: Swords },
  { href: "/workouts", label: "Workouts", icon: Dumbbell },
  { href: "/finance", label: "Finance", icon: Banknote },
  { href: "/smoking", label: "Cessation", icon: Cigarette },
  { href: "/challenges", label: "Challenges", icon: Flag },
  { href: "/commander", label: "Commander", icon: Bot },
  { href: "/chronicle", label: "Chronicle", icon: ScrollText },
  { href: "/settings", label: "Settings", icon: Settings },
];

type Session = { onboarded: boolean; displayName: string | null };
type Dash = {
  profile: { displayName: string | null; rank: { rank: string; level: number; xp: number; progress: number } };
  notices: { banner: { id: string; title: string; body: string } | null; extraCount: number };
  ai: { online: boolean; label: string };
};

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [dash, setDash] = useState<Dash | null>(null);
  const [name, setName] = useState("");

  useEffect(() => {
    api<Session>("/api/auth/session")
      .then((s) => {
        setSession(s);
        if (s.onboarded) {
          api<Dash>("/api/dashboard").then(setDash).catch(() => undefined);
        }
      })
      .catch(() => router.replace("/login"));
  }, [router, pathname]);

  async function saveName() {
    if (!name.trim()) return;
    await api("/api/profile", {
      method: "PATCH",
      body: JSON.stringify({ displayName: name.trim(), onboarded: true }),
    });
    setSession({ onboarded: true, displayName: name.trim() });
    const next = await api<Dash>("/api/dashboard");
    setDash(next);
  }

  async function dismissBanner() {
    if (!dash?.notices.banner) return;
    await api("/api/notices", { method: "POST", body: JSON.stringify({ id: dash.notices.banner.id }) });
    const next = await api<Dash>("/api/dashboard");
    setDash(next);
  }

  if (!session) {
    return <div className="p-6 text-sm text-[var(--muted)]">SYSTEM booting…</div>;
  }

  if (!session.onboarded) {
    return (
      <main className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-4">
        <div className="panel rounded-xl p-6">
          <div className="sys-label mb-2">FIRST RUN</div>
          <h1 className="text-2xl font-semibold">How should the system address you?</h1>
          <p className="mt-2 text-sm text-[var(--muted)]">This name is used in headers and Commander briefings.</p>
          <input
            className="mt-4 w-full rounded-md border border-[var(--line)] bg-[#0b1017] px-3 py-2"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Kenil"
          />
          <Button className="mt-4 w-full" onClick={saveName}>
            Confirm identity
          </Button>
        </div>
      </main>
    );
  }

  const display = dash?.profile.displayName || session.displayName || "Operator";

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[84px_1fr]">
      <aside className="hidden w-[84px] border-r border-[var(--line)] bg-black/30 p-3 lg:block">
        <div className="sys-label text-center">LB</div>
        <div className="mt-1 text-center text-xs text-[var(--muted)]">2027</div>
        <nav className="mt-6 space-y-2">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={item.label}
                className={`flex flex-col items-center rounded-xl px-1 py-2 text-[10px] ${active ? "bg-white/10 text-[var(--cyan)]" : "text-[var(--muted)] hover:text-white"}`}
              >
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
      <div className="flex min-h-screen flex-col pb-24 lg:pb-0">
        <header className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
          <div>
            <div className="sys-label">YEAR OF EXECUTION</div>
            <div className="font-semibold">{display}</div>
          </div>
          <div className="flex items-center gap-3 text-right">
            {dash?.notices.extraCount ? (
              <span className="rounded-full border border-[var(--amber)] px-2 py-1 text-xs text-[var(--amber)]">
                SYSTEM: {dash.notices.extraCount} notices
              </span>
            ) : null}
            <div>
              <div className="text-xs text-[var(--muted)]">
                LV {dash?.profile.rank.level ?? 1} · {dash?.profile.rank.rank ?? "Recruit"}
              </div>
              <div className="mt-1 h-1.5 w-28 overflow-hidden rounded bg-[#1b2430]">
                <div
                  className="h-full bg-[var(--cyan)]"
                  style={{ width: `${Math.round((dash?.profile.rank.progress ?? 0) * 100)}%` }}
                />
              </div>
            </div>
            <Activity size={16} className={dash?.ai.online ? "text-[var(--cyan)]" : "text-[var(--muted)]"} />
          </div>
        </header>
        {dash?.notices.banner ? (
          <div className="mx-4 mt-3 flex items-start justify-between gap-3 rounded-lg border border-[var(--amber)]/40 bg-[#1a160c] p-3">
            <div>
              <div className="text-sm font-semibold">{dash.notices.banner.title}</div>
              <div className="text-xs text-[var(--muted)]">{dash.notices.banner.body}</div>
            </div>
            <Button variant="ghost" onClick={dismissBanner}>
              Dismiss
            </Button>
          </div>
        ) : null}
        <main className="flex-1 p-4">{children}</main>
        <nav className="fixed inset-x-0 bottom-0 flex gap-1 overflow-x-auto border-t border-[var(--line)] bg-[#0b1017]/95 p-2 lg:hidden">
          {NAV.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex min-w-[4.5rem] flex-col items-center rounded-md px-2 py-1 text-[11px] ${active ? "text-[var(--cyan)]" : "text-[var(--muted)]"}`}
              >
                <Icon size={16} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </div>
  );
}
