"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Button, Input, Panel } from "@/components/ui";

type Profile = {
  displayName: string | null;
  recoveryWage: string | number;
  workHoursPerDay: string | number;
  notificationLevel: string;
};

export default function SettingsPage() {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [wage, setWage] = useState("200");
  const [hours, setHours] = useState("8");
  const [level, setLevel] = useState("important");

  useEffect(() => {
    api<Profile>("/api/profile").then((p) => {
      setProfile(p);
      setName(p.displayName || "");
      setWage(String(p.recoveryWage ?? 200));
      setHours(String(p.workHoursPerDay ?? 8));
      setLevel(p.notificationLevel || "important");
    });
  }, []);

  async function save(event: FormEvent) {
    event.preventDefault();
    await api("/api/profile", {
      method: "PATCH",
      body: JSON.stringify({
        displayName: name,
        recoveryWage: Number(wage),
        workHoursPerDay: Number(hours),
        notificationLevel: level,
      }),
    });
  }

  async function enablePush() {
    if (!("serviceWorker" in navigator) || !("PushManager" in window)) return;
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return;
    const reg = await navigator.serviceWorker.ready;
    const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
    if (!key) return;
    const sub = await reg.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(key),
    });
    await api("/api/push/subscribe", { method: "POST", body: JSON.stringify(sub) });
  }

  async function logout() {
    await fetch("/api/auth/logout", { method: "POST", credentials: "include" });
    window.location.href = "/login";
  }

  if (!profile) return <p className="text-sm text-[var(--muted)]">Loading settings…</p>;

  return (
    <Panel kicker="SYSTEM" title="Settings">
      <form onSubmit={save} className="max-w-lg space-y-3">
        <label className="block text-sm">
          Display name
          <Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label className="block text-sm">
          Recovery wage (INR / hour)
          <Input className="mt-1" value={wage} onChange={(e) => setWage(e.target.value)} />
        </label>
        <label className="block text-sm">
          Work hours per day
          <Input className="mt-1" value={hours} onChange={(e) => setHours(e.target.value)} />
        </label>
        <label className="block text-sm">
          Notifications
          <select className="mt-1 w-full rounded-md border border-[var(--line)] bg-[#0b1017] px-3 py-2" value={level} onChange={(e) => setLevel(e.target.value)}>
            <option value="all">All</option>
            <option value="important">Important only</option>
            <option value="off">Off</option>
          </select>
        </label>
        <p className="text-xs text-[var(--muted)]">Quiet hours 23:30–06:00 IST. Opening the app never sends a push.</p>
        <div className="flex flex-wrap gap-2">
          <Button type="submit">Save</Button>
          <Button type="button" variant="ghost" onClick={enablePush}>
            Enable push
          </Button>
          <Button type="button" variant="danger" onClick={logout}>
            Log out
          </Button>
        </div>
      </form>
    </Panel>
  );
}

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(base64);
  const output = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i += 1) output[i] = raw.charCodeAt(i);
  return output;
}
