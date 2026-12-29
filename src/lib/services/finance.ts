import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { cardLedger, creditCards, profiles } from "@/db/schema";
import { cardSnapshot, recoveryHoursForAmount, type LedgerType } from "@/lib/engines/debt";
import { num } from "@/lib/mappers";

export async function wageFor(userId: string) {
  const db = getDb();
  const [profile] = await db.select().from(profiles).where(eq(profiles.userId, userId)).limit(1);
  return num(profile?.recoveryWage ?? 200) || 200;
}

export async function listCards(userId: string) {
  const db = getDb();
  const cards = await db.select().from(creditCards).where(eq(creditCards.userId, userId));
  const wage = await wageFor(userId);
  const result = [];
  for (const card of cards) {
    const entries = await db
      .select()
      .from(cardLedger)
      .where(and(eq(cardLedger.userId, userId), eq(cardLedger.cardId, card.id)))
      .orderBy(desc(cardLedger.occurredAt));
    const snapshot = cardSnapshot(
      {
        openingDebt: num(card.openingDebt),
        statementBalance: num(card.statementBalance),
        amountDue: num(card.amountDue),
      },
      entries.map((e) => ({ type: e.type as LedgerType, amount: num(e.amount) })),
      wage,
    );
    result.push({
      ...card,
      creditLimit: num(card.creditLimit),
      openingDebt: num(card.openingDebt),
      statementBalance: num(card.statementBalance),
      amountDue: num(card.amountDue),
      snapshot,
      ledger: entries.map((e) => ({
        ...e,
        amount: num(e.amount),
        recoveryHours: num(e.recoveryHours),
      })),
    });
  }
  return result;
}

export async function createCard(
  userId: string,
  input: {
    name: string;
    last4?: string;
    creditLimit?: number;
    openingDebt?: number;
    statementBalance?: number;
    amountDue?: number;
    statementDay?: number;
    dueDay?: number;
  },
) {
  const db = getDb();
  const [card] = await db
    .insert(creditCards)
    .values({
      userId,
      name: input.name,
      last4: input.last4,
      creditLimit: String(input.creditLimit ?? 0),
      openingDebt: String(input.openingDebt ?? 0),
      statementBalance: String(input.statementBalance ?? input.openingDebt ?? 0),
      amountDue: String(input.amountDue ?? 0),
      statementDay: input.statementDay,
      dueDay: input.dueDay,
    })
    .returning();
  if ((input.openingDebt ?? 0) > 0) {
    const wage = await wageFor(userId);
    await db.insert(cardLedger).values({
      userId,
      cardId: card.id,
      type: "opening",
      amount: String(input.openingDebt),
      description: "Opening debt",
      recoveryHours: String(recoveryHoursForAmount(input.openingDebt ?? 0, wage)),
    });
  }
  return card;
}

export async function updateCard(
  userId: string,
  cardId: string,
  patch: Partial<{
    name: string;
    statementBalance: number;
    amountDue: number;
    creditLimit: number;
  }>,
) {
  const db = getDb();
  const [card] = await db
    .update(creditCards)
    .set({
      ...(patch.name ? { name: patch.name } : {}),
      ...(patch.statementBalance !== undefined ? { statementBalance: String(patch.statementBalance) } : {}),
      ...(patch.amountDue !== undefined ? { amountDue: String(patch.amountDue) } : {}),
      ...(patch.creditLimit !== undefined ? { creditLimit: String(patch.creditLimit) } : {}),
      updatedAt: new Date(),
    })
    .where(and(eq(creditCards.id, cardId), eq(creditCards.userId, userId)))
    .returning();
  return card;
}

export async function addLedger(
  userId: string,
  input: {
    cardId: string;
    type: LedgerType;
    amount: number;
    description?: string;
    occurredAt?: string;
  },
) {
  const db = getDb();
  const [card] = await db
    .select()
    .from(creditCards)
    .where(and(eq(creditCards.id, input.cardId), eq(creditCards.userId, userId)))
    .limit(1);
  if (!card) throw new Error("Card not found");
  const wage = await wageFor(userId);
  const hours = recoveryHoursForAmount(input.amount, wage);
  const [entry] = await db
    .insert(cardLedger)
    .values({
      userId,
      cardId: input.cardId,
      type: input.type,
      amount: String(input.amount),
      description: input.description,
      occurredAt: input.occurredAt ? new Date(input.occurredAt) : new Date(),
      recoveryHours: String(hours),
    })
    .returning();
  return { ...entry, amount: num(entry.amount), recoveryHours: hours };
}
