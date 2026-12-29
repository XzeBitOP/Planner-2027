export const DOMAINS = [
  "clinical",
  "fitness",
  "business",
  "discipline",
  "communication",
] as const;

export type Domain = (typeof DOMAINS)[number];

export type DomainWeek = {
  weekStart: string;
  scores: Record<Domain, number>;
};

export type ChallengeDraft = {
  domain: Domain;
  title: string;
  description: string;
  metric: string;
  baseline: number;
  target: number;
  difficulty: number;
};

export type ChallengeOutcome = {
  status: "success" | "failed";
  nextDifficulty: number;
  recordedAsFailedAttempt: boolean;
  workloadIncreased: boolean;
};

const DOMAIN_LABEL: Record<Domain, string> = {
  clinical: "clinical knowledge",
  fitness: "fitness",
  business: "business",
  discipline: "discipline",
  communication: "communication",
};

const METRIC: Record<Domain, string> = {
  clinical: "focused study blocks completed",
  fitness: "training sessions completed",
  business: "deep-work hours on the venture",
  discipline: "on-time mission completions",
  communication: "deliberate communication reps",
};

export function improvementRate(weeks: DomainWeek[], domain: Domain): number {
  if (weeks.length < 2) {
    return weeks[0]?.scores[domain] ?? 0;
  }
  const first = weeks[0].scores[domain] ?? 0;
  const last = weeks[weeks.length - 1].scores[domain] ?? 0;
  return last - first;
}

export function weakestImprovingDomain(weeks: DomainWeek[]): Domain {
  const window = weeks.slice(-4);
  let weakest: Domain = DOMAINS[0];
  let weakestRate = Number.POSITIVE_INFINITY;
  for (const domain of DOMAINS) {
    const rate = improvementRate(window, domain);
    if (rate < weakestRate) {
      weakestRate = rate;
      weakest = domain;
    }
  }
  return weakest;
}

export function generateChallenge(
  weeks: DomainWeek[],
  previousDifficulty: number,
  lastOutcome: "success" | "failed" | null,
): ChallengeDraft {
  const domain = weakestImprovingDomain(weeks);
  const window = weeks.slice(-4);
  const latest = window[window.length - 1]?.scores[domain] ?? 0;
  const difficulty =
    lastOutcome === "success" ? previousDifficulty + 1 : Math.max(1, previousDifficulty || 1);
  const baseline = Math.max(1, Math.round(latest) || 1);
  const lift = 1 + 0.1 * difficulty;
  const target = Math.max(baseline + 1, Math.round(baseline * lift));
  return {
    domain,
    title: `Limit break: ${DOMAIN_LABEL[domain]}`,
    description: `Raise ${METRIC[domain]} from ${baseline} to ${target} this week. Difficulty ${difficulty}.`,
    metric: METRIC[domain],
    baseline,
    target,
    difficulty,
  };
}

export function evaluateChallenge(
  target: number,
  actual: number,
  difficulty: number,
): ChallengeOutcome {
  if (actual >= target) {
    return {
      status: "success",
      nextDifficulty: difficulty + 1,
      recordedAsFailedAttempt: false,
      workloadIncreased: true,
    };
  }
  return {
    status: "failed",
    nextDifficulty: difficulty,
    recordedAsFailedAttempt: true,
    workloadIncreased: false,
  };
}
