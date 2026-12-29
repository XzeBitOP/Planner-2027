import { describe, expect, it } from "vitest";
import { DEFAULT_MISSIONS } from "@/lib/defaults/missions";
import { studyWindows } from "@/lib/defaults/schedule";
import { missRecovery, missTask, shouldCreateRecovery, skipOptional } from "@/lib/engines/accountability";
import { excludeFromLimitBreak, sadhanaStreak } from "@/lib/engines/sadhana";
import { proposeProgression } from "@/lib/engines/progression";
import { generateChallenge, type DomainWeek } from "@/lib/engines/challenges";

describe("Kenil default missions", () => {
  it("includes two daily study courses, Sadhana, and the weekly workout slots", () => {
    expect(DEFAULT_MISSIONS.filter((m) => m.kind === "study")).toHaveLength(2);
    expect(DEFAULT_MISSIONS.some((m) => m.title === "Internal Medicine course")).toBe(true);
    expect(DEFAULT_MISSIONS.some((m) => m.title === "Critical Care course")).toBe(true);
    const sadhana = DEFAULT_MISSIONS.find((m) => m.kind === "sadhana");
    expect(sadhana?.neverEscalate).toBe(true);
    expect(sadhana?.consistencyOnly).toBe(true);
    expect(DEFAULT_MISSIONS.filter((m) => m.kind === "workout").length).toBe(13);
    expect(DEFAULT_MISSIONS.some((m) => m.optional && m.title.includes("Optional relaxed walk"))).toBe(true);
  });

  it("places study reminders in free windows", () => {
    expect(studyWindows("2027-01-04").medicine).toEqual({ hour: 13, minute: 0 }); // Monday
    expect(studyWindows("2027-01-06").medicine).toEqual({ hour: 15, minute: 30 }); // Wednesday
    expect(studyWindows("2027-01-09").medicine).toEqual({ hour: 12, minute: 0 }); // Saturday
    expect(studyWindows("2027-01-10").medicine).toEqual({ hour: 9, minute: 0 }); // Sunday
  });

  it("never escalates Sadhana and never puts it in limit-break scoring", () => {
    const recovery = {
      id: "r1",
      title: "Recover: Naam Mantra Jap",
      status: "recovery" as const,
      dueAt: "2027-01-04T12:00:00.000Z",
      isRecovery: true,
      parentTaskId: "t1",
      recoveryDeadline: "2027-01-04T12:00:00.000Z",
      failureCount: 1,
      penaltyOpen: true,
      recurrence: "none" as const,
      occurrenceDate: "2027-01-02",
      seriesId: "s1",
      neverEscalate: true,
    };
    const result = missRecovery(recovery, new Date("2027-01-04T13:00:00.000Z"), "r2");
    expect(result.task.status).toBe("missed");
    expect(result.events.some((e) => e.type === "escalated")).toBe(false);
    expect(excludeFromLimitBreak("sadhana", true)).toBe(true);
  });

  it("does not penalise a skipped optional Sunday walk", () => {
    const task = {
      id: "w1",
      title: "Rest · Optional relaxed walk",
      status: "pending" as const,
      dueAt: "2027-01-03T00:30:00.000Z",
      isRecovery: false,
      parentTaskId: null,
      recoveryDeadline: null,
      failureCount: 0,
      penaltyOpen: false,
      recurrence: "weekly" as const,
      occurrenceDate: "2027-01-03",
      seriesId: "s2",
      optional: true,
    };
    expect(shouldCreateRecovery(task, new Date("2027-01-03T12:00:00.000Z"))).toBe(false);
    const skipped = skipOptional(task, new Date("2027-01-03T12:00:00.000Z"));
    expect(skipped.task.penaltyOpen).toBe(false);
    expect(skipped.events[0].payload?.penalty).toBe(false);
  });

  it("still creates a 48-hour recovery for a missed required mission", () => {
    const result = missTask(
      {
        id: "t1",
        title: "Internal Medicine course",
        status: "pending",
        dueAt: "2027-01-04T10:00:00.000Z",
        isRecovery: false,
        parentTaskId: null,
        recoveryDeadline: null,
        failureCount: 0,
        penaltyOpen: false,
        recurrence: "daily",
        occurrenceDate: "2027-01-04",
        seriesId: "s3",
      },
      new Date("2027-01-04T11:00:00.000Z"),
      "r9",
    );
    expect(result.recovery).not.toBeNull();
  });

  it("tracks Sadhana by streak, not duration", () => {
    expect(
      sadhanaStreak(
        [
          { occurrenceDate: "2027-01-08", status: "completed" },
          { occurrenceDate: "2027-01-09", status: "completed" },
        ],
        "2027-01-09",
      ),
    ).toBe(2);
  });

  it("proposes gradual workout progression that still needs acceptance", () => {
    const suggestions = proposeProgression([
      { exercise: "Chest", sets: 3, reps: 8, weightKg: 40, loggedAt: "2027-01-04T06:00:00.000Z" },
      { exercise: "Chest", sets: 3, reps: 8, weightKg: 40, loggedAt: "2027-01-11T06:00:00.000Z" },
    ]);
    expect(suggestions[0]?.suggestedWeightKg).toBe(42.5);
  });

  it("does not let Sadhana change the weakest-domain challenge inputs", () => {
    const weeks: DomainWeek[] = [
      { weekStart: "2026-12-28", scores: { clinical: 2, fitness: 2, business: 1, discipline: 2, communication: 2 } },
    ];
    expect(generateChallenge(weeks, 1, null).domain).toBe("business");
  });
});
