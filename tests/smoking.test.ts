import { describe, expect, it } from "vitest";
import {
  canUndo,
  cigarettesOn,
  cravingsOn,
  quitMilestone,
  recordLapse,
  sevenDayAverage,
  smokeFreeStreak,
  type SmokingEvent,
} from "@/lib/engines/smoking";

const events: SmokingEvent[] = [
  { id: "1", kind: "cigarette", istDate: "2027-01-10", occurredAt: "2027-01-10T04:00:00.000Z" },
  { id: "2", kind: "cigarette", istDate: "2027-01-10", occurredAt: "2027-01-10T08:00:00.000Z" },
  { id: "3", kind: "craving", istDate: "2027-01-10", occurredAt: "2027-01-10T09:00:00.000Z" },
  { id: "4", kind: "cigarette", istDate: "2027-01-09", occurredAt: "2027-01-09T08:00:00.000Z" },
];

describe("smoking log", () => {
  it("counts cigarettes per IST day from timestamped events", () => {
    expect(cigarettesOn(events, "2027-01-10")).toBe(2);
    expect(cigarettesOn(events, "2027-01-09")).toBe(1);
    expect(cravingsOn(events, "2027-01-10")).toBe(1);
  });

  it("computes a 7-day average", () => {
    expect(sevenDayAverage(events, "2027-01-10")).toBeCloseTo(3 / 7, 2);
  });

  it("treats smoke-free streak as secondary and zero on a smoking day", () => {
    expect(smokeFreeStreak(events, "2027-01-10")).toBe(0);
  });

  it("allows undo within 10 seconds", () => {
    expect(canUndo("2027-01-10T08:00:00.000Z", new Date("2027-01-10T08:00:09.000Z"))).toBe(true);
    expect(canUndo("2027-01-10T08:00:00.000Z", new Date("2027-01-10T08:00:11.000Z"))).toBe(false);
  });

  it("records a lapse without destroying previous history", () => {
    const lapse: SmokingEvent = {
      id: "lapse-1",
      kind: "lapse",
      istDate: "2027-02-02",
      occurredAt: "2027-02-02T10:00:00.000Z",
    };
    const result = recordLapse(events, lapse);
    expect(result.events).toHaveLength(events.length + 1);
    expect(result.events.slice(0, events.length)).toEqual(events);
    expect(result.historyPreserved).toBe(true);
  });

  it("shows January quit deadline milestone status", () => {
    const upcoming = quitMilestone("2027-01-15", "smoking");
    expect(upcoming.deadline).toBe("2027-01-31");
    expect(upcoming.milestone).toBe("upcoming");
    expect(upcoming.daysRemaining).toBe(16);
    const due = quitMilestone("2027-01-31", "quit_attempt");
    expect(due.milestone).toBe("due_today");
  });
});
