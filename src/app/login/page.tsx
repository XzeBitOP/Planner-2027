"use client";

import { FormEvent, useState } from "react";
import { Button, Input, Panel } from "@/components/ui";

export default function LoginPage() {
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    const response = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ passcode }),
    });
    const data = await response.json().catch(() => ({}));
    setBusy(false);
    if (!response.ok) {
      setError(data.error || "Login failed");
      return;
    }
    window.location.href = "/";
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4">
      <Panel kicker="SYSTEM ACCESS" title="LimitBreaker 2027">
        <p className="mb-4 text-sm text-[var(--muted)]">
          Year of execution. Enter the owner passcode. This device stays signed in.
        </p>
        <form onSubmit={onSubmit} className="space-y-3">
          <Input
            type="password"
            autoComplete="current-password"
            placeholder="Passcode"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
          />
          {error ? <p className="text-sm text-[var(--rose)]">{error}</p> : null}
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? "Checking…" : "Enter"}
          </Button>
        </form>
      </Panel>
    </main>
  );
}
