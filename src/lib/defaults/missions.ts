export type DefaultMission = {
  templateKey: string;
  title: string;
  notes: string;
  domain: "clinical" | "fitness" | "discipline" | "business" | "communication";
  kind: "study" | "sadhana" | "workout" | "general";
  recurrence: "daily" | "weekly";
  weeklyWeekday?: number;
  hour: number;
  minute: number;
  defaultMinutes: number;
  optional: boolean;
  neverEscalate: boolean;
  consistencyOnly: boolean;
  bonusXp: number;
  exercises: string[];
};

const WORKOUTS: Array<{
  weekday: number;
  morning: { title: string; exercises: string[]; optional?: boolean };
  midday?: { title: string; exercises: string[] };
}> = [
  {
    weekday: 1,
    morning: { title: "Push · Core + walking", exercises: ["Core", "Walking"] },
    midday: { title: "Push · Chest + triceps", exercises: ["Chest", "Triceps"] },
  },
  {
    weekday: 2,
    morning: { title: "Pull · Walking + resistance tube", exercises: ["Walking", "Resistance tube"] },
    midday: { title: "Pull · Back + biceps", exercises: ["Back", "Biceps"] },
  },
  {
    weekday: 3,
    morning: { title: "Legs · Easy walking + mobility", exercises: ["Easy walking", "Mobility"] },
    midday: { title: "Legs · Quads + hamstrings + calves", exercises: ["Quads", "Hamstrings", "Calves"] },
  },
  {
    weekday: 4,
    morning: { title: "Recovery · Walking 30-40 minutes", exercises: ["Walking"] },
    midday: { title: "Recovery · Full body strength training", exercises: ["Full body strength"] },
  },
  {
    weekday: 5,
    morning: { title: "Upper body · Core + walking", exercises: ["Core", "Walking"] },
    midday: {
      title: "Upper body · Chest + back + shoulders + arms",
      exercises: ["Chest", "Back", "Shoulders", "Arms"],
    },
  },
  {
    weekday: 6,
    morning: { title: "Lower body · Easy walking + mobility", exercises: ["Easy walking", "Mobility"] },
    midday: { title: "Lower body · Glutes + hamstrings + legs", exercises: ["Glutes", "Hamstrings", "Legs"] },
  },
  {
    weekday: 0,
    morning: {
      title: "Rest · Optional relaxed walk",
      exercises: ["Relaxed walk"],
      optional: true,
    },
  },
];

export const DEFAULT_MISSIONS: DefaultMission[] = [
  {
    templateKey: "study-internal-medicine",
    title: "Internal Medicine course",
    notes: "Daily study, 25-30 minutes. Log actual minutes. Clinical knowledge benchmark.",
    domain: "clinical",
    kind: "study",
    recurrence: "daily",
    hour: 15,
    minute: 30,
    defaultMinutes: 30,
    optional: false,
    neverEscalate: false,
    consistencyOnly: false,
    bonusXp: 0,
    exercises: [],
  },
  {
    templateKey: "study-critical-care",
    title: "Critical Care course",
    notes: "Daily study, 25-30 minutes. Log actual minutes. Clinical knowledge benchmark.",
    domain: "clinical",
    kind: "study",
    recurrence: "daily",
    hour: 17,
    minute: 30,
    defaultMinutes: 30,
    optional: false,
    neverEscalate: false,
    consistencyOnly: false,
    bonusXp: 0,
    exercises: [],
  },
  {
    templateKey: "sadhana-naam-mantra-jap",
    title: "Naam Mantra Jap",
    notes: "Daily Sadhana, about 20 minutes. Consistency practice, not a duration contest. Never escalated.",
    domain: "discipline",
    kind: "sadhana",
    recurrence: "daily",
    hour: 12,
    minute: 45,
    defaultMinutes: 20,
    optional: false,
    neverEscalate: true,
    consistencyOnly: true,
    bonusXp: 0,
    exercises: [],
  },
  ...WORKOUTS.flatMap((day) => {
    const rows: DefaultMission[] = [
      {
        templateKey: `workout-${day.weekday}-morning`,
        title: day.morning.title,
        notes: "Fitness slot 06:00 IST. Log sets, reps, and weight.",
        domain: "fitness",
        kind: "workout",
        recurrence: "weekly",
        weeklyWeekday: day.weekday,
        hour: 6,
        minute: 0,
        defaultMinutes: day.weekday === 4 ? 35 : 30,
        optional: Boolean(day.morning.optional),
        neverEscalate: Boolean(day.morning.optional),
        consistencyOnly: false,
        bonusXp: day.morning.optional ? 10 : 0,
        exercises: day.morning.exercises,
      },
    ];
    if (day.midday) {
      rows.push({
        templateKey: `workout-${day.weekday}-midday`,
        title: day.midday.title,
        notes: "Fitness slot 11:00 IST. Log sets, reps, and weight.",
        domain: "fitness",
        kind: "workout",
        recurrence: "weekly",
        weeklyWeekday: day.weekday,
        hour: 11,
        minute: 0,
        defaultMinutes: 45,
        optional: false,
        neverEscalate: false,
        consistencyOnly: false,
        bonusXp: 0,
        exercises: day.midday.exercises,
      });
    }
    return rows;
  }),
];

export function sundayRestNote() {
  return "Sunday 11:00 is a rest day. Nothing to miss.";
}
