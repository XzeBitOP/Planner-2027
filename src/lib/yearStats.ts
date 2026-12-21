import type { PlannerState, WheelArea } from '../types'
import { averagePercent, goalPercent } from './goals'

export function yearNumbers(state: PlannerState) {
  const tasksDone = state.todos.filter((todo) => todo.done).length + state.plan.filter((item) => item.done).length
  const goalsReached = state.goals.filter((goal) => goalPercent(goal) >= 100).length
  const moneySaved = state.goals
    .filter((goal) => goal.unit.includes('₹') || areaName(state, goal.areaId).toLowerCase().includes('money'))
    .reduce((sum, goal) => sum + (goal.kind === 'numeric' ? goal.current : 0), 0)
  const bookGoals = state.goals.filter((goal) => goal.unit.toLowerCase().includes('book'))
  const booksRead = state.book?.current ?? bookGoals.reduce((sum, goal) => sum + goal.current, 0)
  return { tasksDone, goalsReached, moneySaved, booksRead }
}

export function areaProgress(state: PlannerState) {
  return state.goalAreas.map((area) => {
    const goals = state.goals.filter((goal) => goal.areaId === area.id)
    return {
      area,
      count: goals.length,
      percent: goals.length === 0 ? 0 : averagePercent(goals),
    }
  })
}

export function wheelPercent(state: PlannerState, area: WheelArea): { percent: number; source: 'goals' | 'check-in' } {
  const matched = state.goalAreas.find((goalArea) => namesOverlap(area.name, goalArea.name) || synonymMatch(area.name, goalArea.name))
  const goals = matched ? state.goals.filter((goal) => goal.areaId === matched.id) : []
  if (goals.length > 0) return { percent: averagePercent(goals), source: 'goals' }
  return { percent: ((state.wheelScores[area.id] ?? 1) / 10) * 100, source: 'check-in' }
}

function areaName(state: PlannerState, id: string): string {
  return state.goalAreas.find((area) => area.id === id)?.name ?? ''
}

function namesOverlap(left: string, right: string): boolean {
  const a = tokens(left)
  const b = tokens(right)
  return a.some((token) => b.includes(token))
}

function synonymMatch(wheel: string, goalArea: string): boolean {
  const groups = [
    ['health', 'fitness'],
    ['wealth', 'money', 'investing'],
    ['family', 'relationships'],
    ['mind', 'career', 'medicine'],
    ['growth', 'brand', 'content'],
    ['soul'],
  ]
  const left = wheel.toLowerCase()
  const right = goalArea.toLowerCase()
  return groups.some((group) => group.some((word) => left.includes(word)) && group.some((word) => right.includes(word)))
}

function tokens(value: string): string[] {
  return value
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((token) => token.length > 2 && token !== 'and')
}
