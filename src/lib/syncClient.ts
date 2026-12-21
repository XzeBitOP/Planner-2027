export type SyncStatus = 'synced' | 'syncing' | 'offline'

export type ProfileSummary = {
  id: string
  name: string
  avatar: string
  legacy?: boolean
  locked?: boolean
  lockedUntil?: number
  retryAfterMs?: number
  attemptsLeft?: number
}

export type AuthStatus = {
  pinSet: boolean
  signedIn: boolean
  profile: ProfileSummary | null
  remembered: string[]
  locked: boolean
  lockedUntil: number
  retryAfterMs: number
  attemptsLeft: number
}

const SIGNED_KEY = 'planner-2027-signed-in'
const LAST_KEY = 'planner-2027-last-profile'

export function readUpdatedAt(profileId: string): number {
  const value = Number(localStorage.getItem(`planner-2027-updated-at:${profileId}`) || 0)
  return Number.isFinite(value) ? value : 0
}

export function writeUpdatedAt(profileId: string, value: number) {
  localStorage.setItem(`planner-2027-updated-at:${profileId}`, String(value))
}

export function markSignedIn(profile: ProfileSummary | null) {
  if (profile) {
    localStorage.setItem(SIGNED_KEY, profile.id)
    localStorage.setItem(LAST_KEY, JSON.stringify(profile))
  } else {
    localStorage.removeItem(SIGNED_KEY)
  }
}

export function lastProfile(): ProfileSummary | null {
  try {
    const raw = localStorage.getItem(LAST_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as ProfileSummary
    return parsed?.id ? parsed : null
  } catch {
    return null
  }
}

export function wasSignedIn(): boolean {
  return Boolean(localStorage.getItem(SIGNED_KEY))
}

export function readChoice(profileId: string): 'local' | 'server' | null {
  const value = localStorage.getItem(`planner-2027-sync-choice:${profileId}`)
  return value === 'local' || value === 'server' ? value : null
}

export function writeChoice(profileId: string, choice: 'local' | 'server') {
  localStorage.setItem(`planner-2027-sync-choice:${profileId}`, choice)
}

export async function api<T>(path: string, init?: RequestInit): Promise<{ ok: boolean; status: number; data: T }> {
  const response = await fetch(path, {
    credentials: 'include',
    ...init,
    headers: {
      'content-type': 'application/json',
      ...(init?.headers || {}),
    },
  })
  const data = (await response.json().catch(() => ({}))) as T
  return { ok: response.ok, status: response.status, data }
}
