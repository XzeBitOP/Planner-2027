export type LiftLog = {
  exercise: string;
  sets: number;
  reps: number;
  weightKg: number;
  loggedAt: string;
};

export type ProgressionSuggestion = {
  exercise: string;
  currentWeightKg: number;
  currentReps: number;
  suggestedWeightKg: number;
  suggestedReps: number;
  reason: string;
};

export function proposeProgression(logs: LiftLog[]): ProgressionSuggestion[] {
  const byExercise = new Map<string, LiftLog[]>();
  for (const log of logs) {
    const list = byExercise.get(log.exercise) ?? [];
    list.push(log);
    byExercise.set(log.exercise, list);
  }
  const suggestions: ProgressionSuggestion[] = [];
  for (const [exercise, rows] of byExercise) {
    const recent = [...rows].sort((a, b) => a.loggedAt.localeCompare(b.loggedAt)).slice(-3);
    if (recent.length < 2) continue;
    const last = recent[recent.length - 1];
    const prev = recent[recent.length - 2];
    const stable =
      last.sets >= 3 &&
      prev.sets >= 3 &&
      last.reps >= prev.reps &&
      last.weightKg >= prev.weightKg &&
      last.reps >= 8;
    if (!stable) continue;
    const bumpWeight = last.weightKg > 0;
    suggestions.push({
      exercise,
      currentWeightKg: last.weightKg,
      currentReps: last.reps,
      suggestedWeightKg: bumpWeight ? Math.round((last.weightKg + 2.5) * 10) / 10 : 0,
      suggestedReps: bumpWeight ? last.reps : last.reps + 1,
      reason: bumpWeight
        ? `${exercise}: last two sessions held ${last.sets}x${last.reps} at ${last.weightKg} kg. Suggest +2.5 kg after you accept.`
        : `${exercise}: bodyweight work held. Suggest +1 rep after you accept.`,
    });
  }
  return suggestions;
}
