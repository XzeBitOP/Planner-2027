export type TabId = 'today' | 'week' | 'focus' | 'wheel' | 'settings'
export type ThemeMode = 'dark' | 'light'
export type ColumnId = 'left' | 'center' | 'right'
export type TrackerKind = 'counter' | 'check' | 'number'
export type StreakMark = 'kept' | 'slipped'

export type VoiceStyle = 'short' | 'full'
export type VoiceListenMode = 'device' | 'keyboard' | 'cloud'

export type Settings = {
  name: string
  waterGoal: number
  sleepGoal: number
  readingDailyGoal: number
  lat: number
  lon: number
  locationName: string
  theme: ThemeMode
  accent: string
  gyro: boolean
  morningStart: number
  afternoonStart: number
  eveningStart: number
  voiceSpeak: boolean
  voiceStyle: VoiceStyle
  voiceListenMode: VoiceListenMode
  voiceAnswerModel: string
  voiceTranscribeModel: string
}

export type VoiceTurn = {
  id: string
  at: number
  question: string
  answer: string
}

export type TodayWidget = {
  id: string
  visible: boolean
  column: ColumnId
}

export type Habit = { id: string; name: string }
export type Streak = { id: string; name: string; weekdaysOnly: boolean }
export type Todo = { id: string; title: string; done: boolean }
export type PlanItem = {
  id: string
  date: string
  time: string | null
  title: string
  done: boolean
}
export type JournalEntry = { date: string; text: string }
export type Book = {
  title: string
  current: number
  total: number
  dailyGoal: number
  log: Record<string, number>
}
export type WeekBlock = {
  id: string
  title: string
  date: string
  startMin: number
  endMin: number
  color: string
  kind: 'block' | 'night'
}
export type Recurrence = {
  id: string
  title: string
  days: number[]
  startMin: number
  endMin: number
}
export type MindNode = {
  id: string
  title: string
  parentId: string | null
}
export type WheelArea = { id: string; name: string }
export type WheelCheckin = {
  id: string
  date: string
  scores: Record<string, number>
}
export type CustomTracker = {
  id: string
  name: string
  kind: TrackerKind
  unit: string
  goal: number
  step: number
}
export type GoalKind = 'numeric' | 'milestones' | 'percent'
export type GoalArea = { id: string; name: string }
export type GoalMilestone = { id: string; title: string; done: boolean }
export type YearGoal = {
  id: string
  title: string
  areaId: string
  kind: GoalKind
  unit: string
  target: number
  current: number
  milestones: GoalMilestone[]
  deadline: string | null
}

export type PlannerState = {
  version: 1
  settings: Settings
  widgets: TodayWidget[]
  habits: Habit[]
  habitLogs: Record<string, Record<string, boolean>>
  streaks: Streak[]
  streakLogs: Record<string, Record<string, StreakMark>>
  streakResetAt: Record<string, string>
  todos: Todo[]
  plan: PlanItem[]
  water: Record<string, number>
  sleep: Record<string, number>
  book: Book | null
  journal: JournalEntry[]
  blocks: WeekBlock[]
  recurrences: Recurrence[]
  mind: MindNode[]
  wheelAreas: WheelArea[]
  wheelHistory: WheelCheckin[]
  wheelScores: Record<string, number>
  trackers: CustomTracker[]
  trackerLogs: Record<string, Record<string, number>>
  goalAreas: GoalArea[]
  goals: YearGoal[]
  vision: string
  visionAccent: string
  energy: Record<string, number>
  energyNotes: Record<string, string>
  voiceHistory: VoiceTurn[]
}

export type ParsedChip = {
  id: string
  raw: string
  title: string
  kind: 'plan' | 'todo' | 'recurring'
  date?: string
  time?: string | null
  startMin?: number
  endMin?: number
  days?: number[]
}
