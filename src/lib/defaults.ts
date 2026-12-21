import type { MindNode, PlannerState, TodayWidget } from '../types'
import { uid } from './ids'

export const ACCENTS = [
  { id: 'gold', label: 'Gold', value: '#E4C15A' },
  { id: 'blue', label: 'Blue', value: '#6EA8FF' },
  { id: 'mint', label: 'Mint', value: '#5DCAA5' },
  { id: 'rose', label: 'Rose', value: '#F0A0B0' },
  { id: 'violet', label: 'Violet', value: '#B9A0FF' },
]

export const BLOCK_COLORS = ['#8B7CFF', '#6EA8FF', '#C4B5A0', '#9AA3B5', '#E4C15A']

export const DEFAULT_WIDGETS: TodayWidget[] = [
  { id: 'greeting', visible: true, column: 'left' },
  { id: 'plan', visible: true, column: 'left' },
  { id: 'list', visible: true, column: 'left' },
  { id: 'brain', visible: true, column: 'left' },
  { id: 'water', visible: true, column: 'center' },
  { id: 'sleep', visible: true, column: 'center' },
  { id: 'habits', visible: true, column: 'center' },
  { id: 'calendar', visible: true, column: 'right' },
  { id: 'reading', visible: true, column: 'right' },
  { id: 'journal', visible: true, column: 'right' },
  { id: 'streaks', visible: true, column: 'right' },
  { id: 'goals', visible: true, column: 'right' },
  { id: 'vision', visible: true, column: 'left' },
  { id: 'numbers', visible: true, column: 'center' },
  { id: 'energy', visible: true, column: 'center' },
]

export const WIDGET_LABELS: Record<string, string> = {
  greeting: 'Date and greeting',
  plan: "Today's plan",
  list: 'The list',
  brain: 'Clear your head',
  water: 'Water',
  sleep: 'Sleep',
  habits: 'Habits',
  calendar: 'Calendar',
  reading: 'Reading',
  journal: 'One line a day',
  streaks: 'Streaks',
  goals: 'Goals of the year',
  vision: 'Vision',
  numbers: '2027 in numbers',
  energy: 'Energy',
}

export const DEFAULT_GOAL_AREAS = [
  { id: 'area-career', name: 'Career and medicine' },
  { id: 'area-brand', name: 'Brand and content' },
  { id: 'area-fitness', name: 'Fitness' },
  { id: 'area-money', name: 'Money and investing' },
  { id: 'area-family', name: 'Family and relationships' },
]

function node(title: string, parentId: string | null, id = uid()): MindNode {
  return { id, title, parentId }
}

export function createDefaultState(): PlannerState {
  const root = node("XZEBITOP'S 2027 FOCUS", null, 'root')
  const career = node('Career and medicine', root.id, 'career')
  const brand = node('Brand and content', root.id, 'brand')
  const fitness = node('Fitness', root.id, 'fitness')
  const money = node('Money and investing', root.id, 'money')
  const family = node('Family and relationships', root.id, 'family')

  const wheelAreas = [
    { id: 'health', name: 'Health' },
    { id: 'wealth', name: 'Wealth' },
    { id: 'family', name: 'Family' },
    { id: 'soul', name: 'Soul' },
    { id: 'mind', name: 'Mind' },
    { id: 'growth', name: 'Growth' },
  ]

  return {
    version: 1,
    settings: {
      name: 'XzeBitOP',
      waterGoal: 10,
      sleepGoal: 6,
      readingDailyGoal: 20,
      lat: 23.0225,
      lon: 72.5714,
      locationName: 'Ahmedabad, India',
      theme: 'dark',
      accent: '#E4C15A',
      gyro: true,
      morningStart: 5 * 60,
      afternoonStart: 12 * 60,
      eveningStart: 17 * 60,
      voiceSpeak: true,
      voiceStyle: 'short',
      voiceListenMode: 'device',
      voiceAnswerModel: 'google/gemma-4-31b-it:free',
      voiceTranscribeModel: 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
    },
    widgets: DEFAULT_WIDGETS.map((w) => ({ ...w })),
    habits: [
      { id: 'habit-workout', name: 'Workout for 30 minutes' },
      { id: 'habit-read', name: 'Read before bed' },
      { id: 'habit-plan', name: 'Plan tomorrow' },
      { id: 'habit-meditate', name: 'Meditate' },
    ],
    habitLogs: {},
    streaks: [
      { id: 'streak-sugar', name: 'No sugar on weekdays', weekdaysOnly: true },
      { id: 'streak-junk', name: 'No junk food', weekdaysOnly: false },
      { id: 'streak-workout', name: 'No skipped workouts', weekdaysOnly: false },
    ],
    streakLogs: {},
    streakResetAt: {},
    todos: [],
    plan: [],
    water: {},
    sleep: {},
    book: null,
    journal: [],
    blocks: [],
    recurrences: [],
    mind: [
      root,
      career,
      brand,
      fitness,
      money,
      family,
      node('Finish pending certifications', career.id),
      node('Protect sleep after night shifts', career.id),
      node('Build a calmer clinic rhythm', career.id),
      node('Publish one useful post a week', brand.id),
      node('Film short explainers', brand.id),
      node('Train 4 times a week', fitness.id),
      node('Walk on recovery days', fitness.id),
      node('Keep a simple emergency fund', money.id),
      node('Review investments monthly', money.id),
      node('Weekly family dinner', family.id),
      node('Call parents twice a week', family.id),
      node('Plan one trip together', family.id),
    ],
    wheelAreas,
    wheelHistory: [],
    wheelScores: Object.fromEntries(wheelAreas.map((area) => [area.id, 6])),
    trackers: [],
    trackerLogs: {},
    goalAreas: DEFAULT_GOAL_AREAS.map((area) => ({ ...area })),
    goals: [],
    vision: 'I deserve to enjoy the life I am building',
    visionAccent: 'enjoy',
    energy: {},
    energyNotes: {},
    voiceHistory: [],
  }
}

export function widgetLabel(id: string, state: PlannerState): string {
  if (WIDGET_LABELS[id]) return WIDGET_LABELS[id]
  if (id.startsWith('tracker:')) {
    const tracker = state.trackers.find((item) => item.id === id.slice(8))
    return tracker ? tracker.name : 'Custom tracker'
  }
  return id
}

export function ensureWidgets(state: PlannerState): PlannerState {
  const known = new Set(state.widgets.map((w) => w.id))
  const next = [...state.widgets]
  for (const widget of DEFAULT_WIDGETS) {
    if (!known.has(widget.id)) next.push({ ...widget })
  }
  for (const tracker of state.trackers) {
    const id = `tracker:${tracker.id}`
    if (!known.has(id)) next.push({ id, visible: true, column: 'center' })
  }
  const areas = Array.isArray(state.goalAreas) && state.goalAreas.length > 0
    ? state.goalAreas
    : DEFAULT_GOAL_AREAS.map((area) => ({ ...area }))
  const goals = Array.isArray(state.goals) ? state.goals.map(normalizeGoal) : []
  return {
    ...state,
    goalAreas: areas,
    goals,
    vision: typeof state.vision === 'string' ? state.vision : 'I deserve to enjoy the life I am building',
    visionAccent: typeof state.visionAccent === 'string' ? state.visionAccent : 'enjoy',
    energy: state.energy ?? {},
    energyNotes: state.energyNotes ?? {},
    voiceHistory: Array.isArray(state.voiceHistory) ? state.voiceHistory.slice(-10) : [],
    settings: {
      ...state.settings,
      morningStart: state.settings.morningStart ?? 5 * 60,
      afternoonStart: state.settings.afternoonStart ?? 12 * 60,
      eveningStart: state.settings.eveningStart ?? 17 * 60,
      voiceSpeak: state.settings.voiceSpeak ?? true,
      voiceStyle: state.settings.voiceStyle === 'full' ? 'full' : 'short',
      voiceListenMode: state.settings.voiceListenMode === 'cloud' || state.settings.voiceListenMode === 'keyboard' ? state.settings.voiceListenMode : 'device',
      voiceAnswerModel: state.settings.voiceAnswerModel || 'google/gemma-4-31b-it:free',
      voiceTranscribeModel: state.settings.voiceTranscribeModel || 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free',
    },
    widgets: next.filter((w) => !w.id.startsWith('tracker:') || state.trackers.some((t) => `tracker:${t.id}` === w.id)),
  }
}

function normalizeGoal(goal: PlannerState['goals'][number]): PlannerState['goals'][number] {
  return {
    id: goal.id,
    title: goal.title ?? '',
    areaId: goal.areaId ?? '',
    kind: goal.kind === 'milestones' || goal.kind === 'percent' ? goal.kind : 'numeric',
    unit: goal.unit ?? '',
    target: Number.isFinite(goal.target) ? goal.target : 0,
    current: Number.isFinite(goal.current) ? goal.current : 0,
    milestones: Array.isArray(goal.milestones) ? goal.milestones : [],
    deadline: goal.deadline ?? null,
  }
}
