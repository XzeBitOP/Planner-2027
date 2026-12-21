import { addDays, fromKey, isWeekend, lastNDays, startOfWeek, toKey } from './dates'
import type { PlannerState, Streak, WeekBlock } from '../types'

export function habitDoneCount(state: PlannerState, date: string): number {
  const log = state.habitLogs[date] ?? {}
  return state.habits.filter((habit) => log[habit.id]).length
}

export function streakStats(state: PlannerState, streak: Streak, today: Date): { current: number; longest: number } {
  const reset = state.streakResetAt[streak.id]
  const logs = state.streakLogs[streak.id] ?? {}
  let current = 0
  let longest = 0
  let run = 0
  let cursor = new Date(today)
  cursor.setHours(0, 0, 0, 0)

  const consider = (key: string) => {
    if (reset && key < reset) return 'skip' as const
    if (streak.weekdaysOnly && isWeekend(key)) return 'skip' as const
    return logs[key] === 'kept' ? ('kept' as const) : ('miss' as const)
  }

  // current: walk backward, allowing today to be unmarked without breaking
  let started = false
  for (let i = 0; i < 800; i += 1) {
    const key = toKey(cursor)
    const result = consider(key)
    if (result === 'skip') {
      cursor = addDays(cursor, -1)
      continue
    }
    if (result === 'kept') {
      current += 1
      started = true
    } else if (!started && key === toKey(today)) {
      // today not marked yet
    } else {
      break
    }
    cursor = addDays(cursor, -1)
  }

  const start = reset ? fromKey(reset) : addDays(today, -800)
  for (let d = new Date(start); d <= today; d = addDays(d, 1)) {
    const result = consider(toKey(d))
    if (result === 'kept') {
      run += 1
      longest = Math.max(longest, run)
    } else if (result === 'miss') {
      run = 0
    }
  }
  longest = Math.max(longest, current)
  return { current, longest }
}

export function weekDates(anchor: Date): string[] {
  const start = startOfWeek(anchor)
  return Array.from({ length: 7 }, (_, i) => toKey(addDays(start, i)))
}

export function weekSummary(state: PlannerState, anchor: Date) {
  const days = weekDates(anchor)
  const habitsDone = days.reduce((sum, day) => sum + habitDoneCount(state, day), 0)
  const waterAvg = days.reduce((sum, day) => sum + (state.water[day] ?? 0), 0) / 7
  const sleepDays = days.filter((day) => state.sleep[day] != null)
  const sleepAvg = sleepDays.length
    ? sleepDays.reduce((sum, day) => sum + (state.sleep[day] ?? 0), 0) / sleepDays.length
    : 0
  const tasksDone =
    state.plan.filter((item) => days.includes(item.date) && item.done).length +
    state.todos.filter((todo) => todo.done).length
  return { habitsDone, waterAvg, sleepAvg, tasksDone }
}

export function blocksForDay(state: PlannerState, date: string): WeekBlock[] {
  const day = fromKey(date)
  const weekday = day.getDay()
  const own = state.blocks.filter((block) => block.date === date)
  const overnight = state.blocks.filter((block) => {
    if (block.endMin > block.startMin) return false
    const next = toKey(addDays(fromKey(block.date), 1))
    return next === date
  })
  const recurring: WeekBlock[] = state.recurrences
    .filter((rule) => rule.days.includes(weekday))
    .map((rule) => ({
      id: `rec:${rule.id}:${date}`,
      title: rule.title,
      date,
      startMin: rule.startMin,
      endMin: rule.endMin,
      color: '#8B7CFF',
      kind: 'block' as const,
    }))
  return [...own, ...overnight.map((block) => ({ ...block, id: `${block.id}:cont`, date, startMin: 0 })), ...recurring]
}

export function readingWeek(state: PlannerState, today: Date): number {
  return lastNDays(today, 7).reduce((sum, day) => sum + (state.book?.log[day] ?? 0), 0)
}

export function applyTheme(state: PlannerState): void {
  const root = document.documentElement
  root.dataset.theme = state.settings.theme
  root.style.setProperty('--accent', state.settings.accent)
  const meta = document.querySelector('meta[name="theme-color"]')
  if (meta) meta.setAttribute('content', state.settings.theme === 'dark' ? '#07080F' : '#F3EFE6')
}
