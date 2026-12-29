import { describe, expect, it } from "vitest";
import {
  evaluateChallenge,
  generateChallenge,
  weakestImprovingDomain,
  type DomainWeek,
} from "@/lib/engines/challenges";

const weeks: DomainWeek[] = [
  {
    weekStart: "2026-12-07",
    scores: { clinical: 4, fitness: 3, business: 2, discipline: 5, communication: 3 },
  },
  {
    weekStart: "2026-12-14",
    scores: { clinical: 5, fitness: 3, business: 2, discipline: 6, communication: 4 },
  },
  {
    weekStart: "2026-12-21",
    scores: { clinical: 6, fitness: 4, business: 2, discipline: 6, communication: 4 },
  },
  {
    weekStart: "2026-12-28",
    scores: { clinical: 7, fitness: 4, business: 2, discipline: 7, communication: 5 },
  },
];

describe("weekly challenges", () => {
  it("identifies the weakest improving domain", () => {
    expect(weakestImprovingDomain(weeks)).toBe("business");
  });

  it("generates one progressive challenge", () => {
    const challenge = generateChallenge(weeks, 1, null);
    expect(challenge.domain).toBe("business");
    expect(challenge.target).toBeGreaterThan(challenge.baseline);
    expect(challenge.difficulty).toBe(1);
  });

  it("increases difficulty after success", () => {
    const next = generateChallenge(weeks, 1, "success");
    expect(next.difficulty).toBe(2);
    const outcome = evaluateChallenge(4, 4, 1);
    expect(outcome.status).toBe("success");
    expect(outcome.nextDifficulty).toBe(2);
    expect(outcome.workloadIncreased).toBe(true);
  });

  it("records a failed challenge without increasing workload", () => {
    const outcome = evaluateChallenge(5, 2, 3);
    expect(outcome.status).toBe("failed");
    expect(outcome.recordedAsFailedAttempt).toBe(true);
    expect(outcome.workloadIncreased).toBe(false);
    expect(outcome.nextDifficulty).toBe(3);
  });
});
