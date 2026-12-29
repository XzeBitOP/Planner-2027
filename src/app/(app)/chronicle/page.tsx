"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/client";
import { Panel } from "@/components/ui";
import { formatIst } from "@/lib/ist";

type EventRow = { id: string; eventType: string; createdAt: string; payload: Record<string, unknown> };

export default function ChroniclePage() {
  const [events, setEvents] = useState<EventRow[]>([]);
  useEffect(() => {
    api<EventRow[]>("/api/tasks/history").then(setEvents).catch(() => undefined);
  }, []);
  return (
    <Panel kicker="PERMANENT RECORD" title="Chronicle">
      <p className="mb-3 text-sm text-[var(--muted)]">No task disappears from history. Misses, recoveries, escalations, and exceptions stay here.</p>
      <div className="space-y-2">
        {events.map((event) => (
          <div key={event.id} className="rounded-md border border-[var(--line)] p-3 text-sm">
            <div className="font-medium">{event.eventType}</div>
            <div className="text-xs text-[var(--muted)]">{formatIst(event.createdAt)}</div>
          </div>
        ))}
        {events.length === 0 ? <p className="text-sm text-[var(--muted)]">The year record is empty until the first mission is logged.</p> : null}
      </div>
    </Panel>
  );
}
