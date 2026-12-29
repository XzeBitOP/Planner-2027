import { describe, expect, it } from "vitest";
import {
  cardSnapshot,
  outstandingDebt,
  recoveryHours,
  recoveryHoursForAmount,
  workdaysFromHours,
} from "@/lib/engines/debt";

describe("debt engine", () => {
  it("computes outstanding debt from the accounting identity", () => {
    const outstanding = outstandingDebt(10000, [
      { type: "purchase", amount: 2000 },
      { type: "interest", amount: 300 },
      { type: "fee", amount: 100 },
      { type: "payment", amount: 1500 },
      { type: "refund", amount: 200 },
    ]);
    expect(outstanding).toBe(10700);
  });

  it("logs a ₹200 purchase as 1 recovery hour", () => {
    expect(recoveryHoursForAmount(200, 200)).toBe(1);
  });

  it("logs a ₹1,000 purchase as 5 recovery hours", () => {
    expect(recoveryHoursForAmount(1000, 200)).toBe(5);
  });

  it("reduces outstanding by a ₹1,000 payment", () => {
    const before = outstandingDebt(0, [{ type: "purchase", amount: 5000 }]);
    const after = outstandingDebt(0, [
      { type: "purchase", amount: 5000 },
      { type: "payment", amount: 1000 },
    ]);
    expect(before).toBe(5000);
    expect(after).toBe(4000);
  });

  it("maps ₹30,000 debt to 150 hours and 18.75 workdays", () => {
    const hours = recoveryHours(30000, 200);
    expect(hours).toBe(150);
    expect(workdaysFromHours(hours, 8)).toBe(18.75);
  });

  it("keeps statement balance, outstanding, and amount due distinct", () => {
    const snap = cardSnapshot(
      { openingDebt: 0, statementBalance: 12000, amountDue: 4000 },
      [{ type: "purchase", amount: 15000 }],
      200,
    );
    expect(snap.statementBalance).toBe(12000);
    expect(snap.currentOutstanding).toBe(15000);
    expect(snap.amountDue).toBe(4000);
    expect(snap.wageNote).toMatch(/not disposable income/);
  });
});
