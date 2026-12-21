import type { YearGoal } from '../types'

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

export function yearElapsed(now: Date): number {
  const start = new Date(2027, 0, 1).getTime()
  const end = new Date(2028, 0, 1).getTime()
  if (now.getTime() <= start) return 0
  if (now.getTime() >= end) return 1
  return (now.getTime() - start) / (end - start)
}

export function goalPercent(goal: YearGoal): number {
  if (goal.kind === 'percent') return clamp(goal.current, 0, 100)
  if (goal.kind === 'milestones') {
    if (goal.milestones.length === 0) return 0
    const done = goal.milestones.filter((item) => item.done).length
    return (done / goal.milestones.length) * 100
  }
  if (goal.target <= 0) return 0
  return clamp((goal.current / goal.target) * 100, 0, 100)
}

export function averagePercent(goals: YearGoal[]): number {
  if (goals.length === 0) return 0
  return goals.reduce((sum, goal) => sum + goalPercent(goal), 0) / goals.length
}

export function paceFor(percent: number, elapsed: number): 'on-track' | 'behind' {
  return percent + 0.5 >= elapsed * 100 ? 'on-track' : 'behind'
}

export function goalStep(goal: YearGoal): number {
  if (goal.kind === 'percent') return 5
  if (goal.target >= 100000) return 10000
  if (goal.target >= 10000) return 1000
  if (goal.target >= 1000) return 100
  if (goal.target >= 100) return 5
  return 1
}

export function formatGoalValue(value: number, unit: string): string {
  const rounded = Number.isInteger(value) ? value : Math.round(value * 10) / 10
  const indian = unit.includes('₹') || unit.toLowerCase().includes('inr')
  const text = rounded.toLocaleString(indian ? 'en-IN' : 'en-US')
  if (unit.trim() === '₹') return `₹${text}`
  return unit ? `${text} ${unit}` : text
}

export function goalCaption(goal: YearGoal): string {
  if (goal.kind === 'percent') return `${Math.round(goalPercent(goal))}%`
  if (goal.kind === 'milestones') {
    const done = goal.milestones.filter((item) => item.done).length
    return `${done} of ${goal.milestones.length}`
  }
  if (goal.unit.trim() === '₹') return `${formatGoalValue(goal.current, '₹')} / ${formatGoalValue(goal.target, '₹')}`
  const current = goal.current.toLocaleString('en-IN')
  const target = goal.target.toLocaleString('en-IN')
  return goal.unit ? `${current} / ${target} ${goal.unit}` : `${current} / ${target}`
}
