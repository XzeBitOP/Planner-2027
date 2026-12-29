import { isResponse, json, requireUser } from "@/lib/http";
import { addLedger, createCard, listCards, updateCard } from "@/lib/services/finance";
import type { LedgerType } from "@/lib/engines/debt";

export async function GET(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  return json(await listCards(auth.userId));
}

export async function POST(request: Request) {
  const auth = await requireUser(request);
  if (isResponse(auth)) return auth;
  const body = (await request.json()) as Record<string, unknown>;
  if (body.kind === "card") {
    const card = await createCard(auth.userId, {
      name: String(body.name || "Card"),
      last4: body.last4 ? String(body.last4) : undefined,
      creditLimit: Number(body.creditLimit || 0),
      openingDebt: Number(body.openingDebt || 0),
      statementBalance: Number(body.statementBalance || 0),
      amountDue: Number(body.amountDue || 0),
    });
    return json(card, 201);
  }
  if (body.kind === "ledger") {
    const entry = await addLedger(auth.userId, {
      cardId: String(body.cardId),
      type: body.type as LedgerType,
      amount: Number(body.amount),
      description: body.description ? String(body.description) : undefined,
    });
    return json(entry, 201);
  }
  if (body.kind === "statement") {
    const card = await updateCard(auth.userId, String(body.cardId), {
      statementBalance: Number(body.statementBalance || 0),
      amountDue: Number(body.amountDue || 0),
    });
    return json(card);
  }
  return json({ error: "Unknown finance action" }, 400);
}
