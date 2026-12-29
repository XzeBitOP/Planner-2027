export type LedgerType = "opening" | "purchase" | "payment" | "refund" | "fee" | "interest";

export type LedgerEntry = {
  type: LedgerType;
  amount: number;
};

export type CardBalances = {
  openingDebt: number;
  statementBalance: number;
  amountDue: number;
};

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function outstandingDebt(openingDebt: number, entries: LedgerEntry[]): number {
  let total = openingDebt;
  for (const entry of entries) {
    const amount = Number(entry.amount) || 0;
    if (entry.type === "opening") continue;
    if (entry.type === "purchase" || entry.type === "interest" || entry.type === "fee") {
      total += amount;
    } else if (entry.type === "payment" || entry.type === "refund") {
      total -= amount;
    }
  }
  return roundMoney(total);
}

export function recoveryHours(debt: number, wagePerHour = 200): number {
  if (wagePerHour <= 0) return 0;
  return Math.round((Math.max(0, debt) / wagePerHour) * 10000) / 10000;
}

export function recoveryHoursForAmount(amount: number, wagePerHour = 200): number {
  return recoveryHours(amount, wagePerHour);
}

export function workdaysFromHours(hours: number, hoursPerDay = 8): number {
  if (hoursPerDay <= 0) return 0;
  return Math.round((hours / hoursPerDay) * 100) / 100;
}

export function cardSnapshot(card: CardBalances, entries: LedgerEntry[], wagePerHour = 200) {
  const outstanding = outstandingDebt(card.openingDebt, entries);
  const hours = recoveryHours(outstanding, wagePerHour);
  return {
    openingDebt: roundMoney(card.openingDebt),
    statementBalance: roundMoney(card.statementBalance),
    currentOutstanding: outstanding,
    amountDue: roundMoney(card.amountDue),
    recoveryHours: hours,
    workdays: workdaysFromHours(hours),
    wagePerHour,
    wageNote:
      "₹" +
      wagePerHour +
      "/hour is an earning-equivalent benchmark, not disposable income. Do not treat every working hour as available for repayment.",
  };
}

export function applyLedgerDelta(type: LedgerType, amount: number): number {
  if (type === "purchase" || type === "interest" || type === "fee" || type === "opening") return amount;
  if (type === "payment" || type === "refund") return -amount;
  return 0;
}
