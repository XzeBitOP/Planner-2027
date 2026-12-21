import type { PlannerState } from '../types'
import { createDefaultState, ensureWidgets } from './defaults'

export const STORAGE_KEY = 'planner-2027-v1'

export function loadState(): PlannerState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return createDefaultState()
    const parsed = JSON.parse(raw) as PlannerState
    if (!parsed || parsed.version !== 1) return createDefaultState()
    return ensureWidgets({
      ...createDefaultState(),
      ...parsed,
      settings: { ...createDefaultState().settings, ...parsed.settings, gyro: parsed.settings?.gyro ?? true },
    })
  } catch {
    return createDefaultState()
  }
}

export function saveState(state: PlannerState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

export function exportState(state: PlannerState): string {
  return JSON.stringify(state, null, 2)
}

export function importState(raw: string): PlannerState {
  const parsed = JSON.parse(raw) as PlannerState
  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid backup')
  return ensureWidgets({
    ...createDefaultState(),
    ...parsed,
    version: 1,
    settings: { ...createDefaultState().settings, ...parsed.settings, gyro: parsed.settings?.gyro ?? true },
  })
}
