import { describe, expect, it } from "vitest";
import {
  completeRecovery,
  completeTask,
  documentException,
  missRecovery,
  missTask,
  recoveryDeadlineFrom,
  RECOVERY_WINDOW_MS,
  type AccountabilityTask,
} from "@/lib/engines/accountability";

function pending(overrides: Partial<AccountabilityTask> = {}): AccountabilityTask {
  return {
    id: "t1",
    title: "Read ICU protocol",
    status: "pending",
    dueAt: "2027-01-02T12:00:00.000Z",
    isRecovery: false,
    parentTaskId: null,
    recoveryDeadline: null,
    failureCount: 0,
    penaltyOpen: false,
    recurrence: "none",
    occurrenceDate: "2027-01-02",
    seriesId: null,
    ...overrides,
  };
}

describe("accountability engine", () => {
  it("creates a 48-hour recovery deadline when a task is missed", () => {
    const missedAt = new Date("2027-01-02T13:00:00.000Z");
    const result = missTask(pending(), missedAt, "r1");
    expect(result.task.status).toBe("missed");
    expect(result.recovery?.status).toBe("recovery");
    expect(result.recovery?.recoveryDeadline).toBe(recoveryDeadlineFrom(missedAt).toISOString());
    expect(new Date(result.recovery!.recoveryDeadline!).getTime() - missedAt.getTime()).toBe(
      RECOVERY_WINDOW_MS,
    );
    expect(result.events.some((e) => e.type === "recovery_created")).toBe(true);
  });

  it("escalates a missed recovery deadline without deleting history", () => {
    const missedAt = new Date("2027-01-02T13:00:00.000Z");
    const first = missTask(pending(), missedAt, "r1");
    const later = new Date(missedAt.getTime() + RECOVERY_WINDOW_MS + 1000);
    const escalated = missRecovery(first.recovery!, later, "r2");
    expect(escalated.task.status).toBe("escalated");
    expect(escalated.events.some((e) => e.type === "escalated")).toBe(true);
    expect(escalated.events.every((e) => e.payload?.historyRetained !== false)).toBe(true);
    expect(first.task.status).toBe("missed");
  });

  it("clears the outstanding penalty when recovery is completed", () => {
    const missedAt = new Date("2027-01-02T13:00:00.000Z");
    const first = missTask(pending(), missedAt, "r1");
    const done = completeRecovery(first.task, first.recovery!, new Date("2027-01-03T10:00:00.000Z"));
    expect(done.original.penaltyOpen).toBe(false);
    expect(done.original.status).toBe("recovered");
    expect(done.recovery.status).toBe("recovered");
    expect(done.xp).toBeGreaterThan(0);
  });

  it("reassesses workload on a second failure", () => {
    const recovery = pending({
      id: "r1",
      isRecovery: true,
      status: "recovery",
      failureCount: 2,
      parentTaskId: "t1",
      recoveryDeadline: "2027-01-04T13:00:00.000Z",
    });
    const result = missRecovery(recovery, new Date("2027-01-04T14:00:00.000Z"), "r2");
    expect(result.events.some((e) => e.type === "second_failure")).toBe(true);
    expect(result.events.some((e) => e.type === "reassessed")).toBe(true);
    expect(result.recovery?.status).toBe("recovery");
  });

  it("records a documented exception and keeps the audit trail", () => {
    const result = documentException(pending(), "Night ICU emergency", new Date("2027-01-02T18:00:00.000Z"));
    expect(result.task.status).toBe("exception");
    expect(result.task.penaltyOpen).toBe(false);
    expect(result.events[0].type).toBe("exception");
    expect(result.events[0].payload?.historyRetained).toBe(true);
  });

  it("awards XP for on-time completion", () => {
    const result = completeTask(pending(), new Date("2027-01-02T11:00:00.000Z"));
    expect(result.task.status).toBe("completed");
    expect(result.xp).toBe(25);
  });
});
