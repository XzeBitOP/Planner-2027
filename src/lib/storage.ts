import type { PlannerState } from '../types'
import { createDefaultState, ensureWidgets } from './defaults'

export const STORAGE_KEY = 'planner-2027-v1'

export function profileStorageKey(profileId: string) {
  return `${STORAGE_KEY}:${profileId}`
}

const localAtBoot = new Map<string, boolean>()

export function localExistedAtBoot(profileId: string) {
  if (!localAtBoot.has(profileId)) {
    localAtBoot.set(profileId, localStorage.getItem(profileStorageKey(profileId)) !== null)
  }
  return localAtBoot.get(profileId) === true
}

export function migrateState(parsed: PlannerState): PlannerState {
  const defaults = createDefaultState()
  return ensureWidgets({
    ...defaults,
    ...parsed,
    version: 1,
    settings: {
      ...defaults.settings,
      ...parsed.settings,
      gyro: parsed.settings?.gyro ?? true,
      voiceSpeak: parsed.settings?.voiceSpeak ?? true,
      voiceStyle: parsed.settings?.voiceStyle === 'full' ? 'full' : 'short',
      voiceListenMode: parsed.settings?.voiceListenMode === 'cloud' || parsed.settings?.voiceListenMode === 'keyboard' ? parsed.settings.voiceListenMode : 'device',
      voiceAnswerModel: parsed.settings?.voiceAnswerModel || defaults.settings.voiceAnswerModel,
      voiceTranscribeModel: !parsed.settings?.voiceTranscribeModel || parsed.settings.voiceTranscribeModel.startsWith('fish-audio/')
        ? defaults.settings.voiceTranscribeModel
        : parsed.settings.voiceTranscribeModel,
    },
    voiceHistory: Array.isArray(parsed.voiceHistory) ? parsed.voiceHistory.slice(-10) : [],
    goalAreas: parsed.goalAreas,
    goals: parsed.goals,
  })
}

export function adoptLegacyLocal(profileId: string, legacy: boolean) {
  if (!legacy) return
  const next = profileStorageKey(profileId)
  if (!localStorage.getItem(next)) {
    const previous = localStorage.getItem(STORAGE_KEY)
    if (previous) localStorage.setItem(next, previous)
  }
  const updated = localStorage.getItem('planner-2027-updated-at')
  if (updated && !localStorage.getItem(`planner-2027-updated-at:${profileId}`)) {
    localStorage.setItem(`planner-2027-updated-at:${profileId}`, updated)
  }
  const choice = localStorage.getItem('planner-2027-sync-choice')
  if (choice && !localStorage.getItem(`planner-2027-sync-choice:${profileId}`)) {
    localStorage.setItem(`planner-2027-sync-choice:${profileId}`, choice)
  }
}

export function loadState(profileId: string): PlannerState {
  try {
    const raw = localStorage.getItem(profileStorageKey(profileId))
    if (!raw) return createDefaultState()
    const parsed = JSON.parse(raw) as PlannerState
    if (!parsed || parsed.version !== 1) return createDefaultState()
    return migrateState(parsed)
  } catch {
    return createDefaultState()
  }
}

export function saveState(profileId: string, state: PlannerState): void {
  localStorage.setItem(profileStorageKey(profileId), JSON.stringify(state))
}

export function clearProfileLocal(profileId: string) {
  localStorage.removeItem(profileStorageKey(profileId))
  localStorage.removeItem(`planner-2027-updated-at:${profileId}`)
  localStorage.removeItem(`planner-2027-sync-choice:${profileId}`)
}

export function exportState(state: PlannerState): string {
  return JSON.stringify(state, null, 2)
}

export function importState(raw: string): PlannerState {
  const parsed = JSON.parse(raw) as PlannerState
  if (!parsed || typeof parsed !== 'object') throw new Error('Invalid backup')
  return migrateState(parsed)
}
