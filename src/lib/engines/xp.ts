export const RANKS = [
  { minXp: 0, rank: "Recruit", level: 1 },
  { minXp: 100, rank: "Cadet", level: 2 },
  { minXp: 300, rank: "Operator", level: 3 },
  { minXp: 700, rank: "Vanguard", level: 4 },
  { minXp: 1500, rank: "Commander", level: 5 },
  { minXp: 3000, rank: "Limit Breaker", level: 6 },
] as const;

export function rankForXp(xp: number) {
  let current: (typeof RANKS)[number] = RANKS[0];
  for (const row of RANKS) {
    if (xp >= row.minXp) current = row;
  }
  const next = RANKS.find((r) => r.minXp > current.minXp) ?? null;
  const span = next ? next.minXp - current.minXp : 1;
  const progress = next ? Math.min(1, (xp - current.minXp) / span) : 1;
  return {
    xp,
    rank: current.rank,
    level: current.level,
    nextRank: next?.rank ?? null,
    nextAt: next?.minXp ?? null,
    progress,
  };
}
