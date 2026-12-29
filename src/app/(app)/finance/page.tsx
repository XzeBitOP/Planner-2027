"use client";

import { FormEvent, useEffect, useState } from "react";
import { api } from "@/lib/client";
import { hoursLabel, inr } from "@/lib/format";
import { Button, Input, Panel } from "@/components/ui";

type Card = {
  id: string;
  name: string;
  snapshot: {
    statementBalance: number;
    currentOutstanding: number;
    amountDue: number;
    recoveryHours: number;
    wageNote: string;
  };
  ledger: { id: string; type: string; amount: number; description: string | null; recoveryHours: number; occurredAt: string }[];
};

export default function FinancePage() {
  const [cards, setCards] = useState<Card[]>([]);
  const [name, setName] = useState("");
  const [opening, setOpening] = useState("");
  const [cardId, setCardId] = useState("");
  const [type, setType] = useState("purchase");
  const [amount, setAmount] = useState("");
  const [description, setDescription] = useState("");
  const [statement, setStatement] = useState("");
  const [due, setDue] = useState("");

  async function load() {
    const next = await api<Card[]>("/api/finance");
    setCards(next);
    if (!cardId && next[0]) setCardId(next[0].id);
  }

  useEffect(() => {
    load().catch(() => undefined);
  }, []);

  async function addCard(event: FormEvent) {
    event.preventDefault();
    await api("/api/finance", {
      method: "POST",
      body: JSON.stringify({ kind: "card", name, openingDebt: Number(opening), statementBalance: Number(opening) }),
    });
    setName("");
    await load();
  }

  async function addLedger(event: FormEvent) {
    event.preventDefault();
    await api("/api/finance", {
      method: "POST",
      body: JSON.stringify({ kind: "ledger", cardId, type, amount: Number(amount), description }),
    });
    setAmount("");
    await load();
  }

  async function saveStatement(event: FormEvent) {
    event.preventDefault();
    await api("/api/finance", {
      method: "POST",
      body: JSON.stringify({ kind: "statement", cardId, statementBalance: Number(statement), amountDue: Number(due) }),
    });
    await load();
  }

  const selected = cards.find((c) => c.id === cardId) ?? cards[0];

  return (
    <div className="grid gap-4 xl:grid-cols-[320px_1fr]">
      <div className="space-y-4">
        <Panel kicker="CARD" title="Add card">
          <form onSubmit={addCard} className="space-y-2">
            <Input placeholder="Card name" value={name} onChange={(e) => setName(e.target.value)} required />
            <Input placeholder="Opening debt" value={opening} onChange={(e) => setOpening(e.target.value)} />
            <Button type="submit" className="w-full">
              Save card
            </Button>
          </form>
        </Panel>
        <Panel kicker="LEDGER" title="Post entry">
          <form onSubmit={addLedger} className="space-y-2">
            <select className="w-full rounded-md border border-[var(--line)] bg-[#0b1017] px-3 py-2" value={cardId} onChange={(e) => setCardId(e.target.value)}>
              {cards.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select className="w-full rounded-md border border-[var(--line)] bg-[#0b1017] px-3 py-2" value={type} onChange={(e) => setType(e.target.value)}>
              <option value="purchase">Purchase</option>
              <option value="payment">Payment</option>
              <option value="refund">Refund</option>
              <option value="fee">Fee</option>
              <option value="interest">Interest</option>
            </select>
            <Input placeholder="Amount INR" value={amount} onChange={(e) => setAmount(e.target.value)} required />
            <Input placeholder="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
            <Button type="submit" className="w-full">
              Record
            </Button>
          </form>
        </Panel>
      </div>
      <div className="space-y-4">
        {selected ? (
          <Panel kicker="COMMAND FINANCE" title={selected.name}>
            <div className="grid gap-3 md:grid-cols-3">
              <Metric label="Statement balance" value={inr(selected.snapshot.statementBalance)} />
              <Metric label="Current outstanding" value={inr(selected.snapshot.currentOutstanding)} />
              <Metric label="Amount due" value={inr(selected.snapshot.amountDue)} />
            </div>
            <p className="mt-3 text-sm text-[var(--muted)]">
              Recovery cost {hoursLabel(selected.snapshot.recoveryHours)}. {selected.snapshot.wageNote}
            </p>
            <form onSubmit={saveStatement} className="mt-3 grid gap-2 md:grid-cols-3">
              <Input placeholder="Statement balance" value={statement} onChange={(e) => setStatement(e.target.value)} />
              <Input placeholder="Amount due" value={due} onChange={(e) => setDue(e.target.value)} />
              <Button type="submit" variant="ghost">
                Update statement
              </Button>
            </form>
            <div className="mt-4 space-y-2">
              {selected.ledger.map((row) => (
                <div key={row.id} className="flex items-center justify-between rounded-md border border-[var(--line)] px-3 py-2 text-sm">
                  <div>
                    <div className="font-medium">
                      {row.type} · {inr(row.amount)}
                    </div>
                    <div className="text-xs text-[var(--muted)]">{row.description || "—"}</div>
                  </div>
                  <div className="text-[var(--cyan)]">{hoursLabel(row.recoveryHours)}</div>
                </div>
              ))}
            </div>
          </Panel>
        ) : (
          <Panel kicker="FINANCE" title="No cards yet">
            <p className="text-sm text-[var(--muted)]">Add a card to start outstanding-debt accounting.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md border border-[var(--line)] p-3">
      <div className="text-xs uppercase tracking-wide text-[var(--muted)]">{label}</div>
      <div className="mt-1 text-xl font-semibold">{value}</div>
    </div>
  );
}
