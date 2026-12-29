import { describe, expect, it } from "vitest";
import { outstandingDebt, recoveryHoursForAmount } from "@/lib/engines/debt";
import {
  completeRecovery,
  missRecovery,
  missTask,
  RECOVERY_WINDOW_MS,
  type AccountabilityTask,
} from "@/lib/engines/accountability";
import { generateChallenge, type DomainWeek } from "@/lib/engines/challenges";
import { quitMilestone, recordLapse, type SmokingEvent } from "@/lib/engines/smoking";
import { commanderStatus } from "@/lib/ai/status";

const task: AccountabilityTask = {
  id: "t1",
  title: "Duty log",
  status: "pending",
  dueAt: "2027-01-01T12:00:00.000Z",
  isRecovery: false,
  parentTaskId: null,
  recoveryDeadline: null,
  failureCount: 0,
  penaltyOpen: false,
  recurrence: "daily",
  occurrenceDate: "2027-01-01",
  seriesId: "s1",
};

describe("spec acceptance tests", () => {
  it("1. Log ₹200 purchase shows 1 recovery hour", () => {
    expect(recoveryHoursForAmount(200, 200)).toBe(1);
  });

  it("2. Log ₹1,000 purchase shows 5 recovery hours", () => {
    expect(recoveryHoursForAmount(1000, 200)).toBe(5);
  });

  it("3. Add ₹1,000 payment: actual outstanding falls by ₹1,000", () => {
    const after = outstandingDebt(2000, [{ type: "payment", amount: 1000 }]);
    expect(after).toBe(1000);
  });

  it("4. Miss a task creates a 48-hour recovery deadline", () => {
    const missedAt = new Date("2027-01-01T13:00:00.000Z");
    const result = missTask(task, missedAt, "r1");
    expect(result.recovery).not.toBeNull();
    expect(new Date(result.recovery!.dueAt).getTime() - missedAt.getTime()).toBe(RECOVERY_WINDOW_MS);
  });

  it("5. Miss recovery deadline escalates without deleting history", () => {
    const missedAt = new Date("2027-01-01T13:00:00.000Z");
    const first = missTask(task, missedAt, "r1");
    const later = missRecovery(first.recovery!, new Date(missedAt.getTime() + RECOVERY_WINDOW_MS + 1), "r2");
    expect(later.task.status).toBe("escalated");
    expect(first.task.id).toBe("t1");
    expect(later.events.some((e) => e.type === "recovery_missed")).toBe(true);
  });

  it("6. Complete recovery clears outstanding penalty", () => {
    const first = missTask(task, new Date("2027-01-01T13:00:00.000Z"), "r1");
    const done = completeRecovery(first.task, first.recovery!, new Date("2027-01-02T08:00:00.000Z"));
    expect(done.original.penaltyOpen).toBe(false);
  });

  it("7. AI unavailable: financial and task systems continue working", () => {
    const status = commanderStatus({ apiKey: undefined });
    expect(status.online).toBe(false);
    expect(recoveryHoursForAmount(200, 200)).toBe(1);
    expect(missTask(task, new Date("2027-01-01T13:00:00.000Z"), "r1").recovery).not.toBeNull();
  });

  it("8. Weekly review generates one progressive challenge", () => {
    const weeks: DomainWeek[] = [
      { weekStart: "2026-12-28", scores: { clinical: 2, fitness: 2, business: 1, discipline: 2, communication: 2 } },
    ];
    const challenge = generateChallenge(weeks, 1, null);
    expect(challenge.title).toBeTruthy();
    expect(challenge.target).toBeGreaterThan(0);
  });

  it("9. Smoking lapse records lapse without destroying previous history", () => {
    const history: SmokingEvent[] = [
      { id: "c1", kind: "cigarette", istDate: "2027-01-20", occurredAt: "2027-01-20T10:00:00.000Z" },
    ];
    const result = recordLapse(history, {
      id: "l1",
      kind: "lapse",
      istDate: "2027-02-04",
      occurredAt: "2027-02-04T10:00:00.000Z",
    });
    expect(result.events[0]).toEqual(history[0]);
    expect(result.historyPreserved).toBe(true);
  });

  it("10. January quit deadline shows cessation milestone status", () => {
    const status = quitMilestone("2027-01-10", "smoking");
    expect(status.deadline).toBe("2027-01-31");
    expect(status.label.length).toBeGreaterThan(0);
  });
});
