export type SyncStatus = 'synced' | 'syncing' | 'offline'

export type AuthStatus = {
  pinSet: boolean
  signedIn: boolean
  locked: boolean
  lockedUntil: number
  retryAfterMs: number
  attemptsLeft: number
}

const SIGNED_KEY = 'planner-2027-signed-in'
const UPDATED_KEY = 'planner-2027-updated-at'
const CHOICE_KEY = 'planner-2027-sync-choice'

export function readUpdatedAt(): number {
  const value = Number(localStorage.getItem(UPDATED_KEY) || 0)
  return Number.isFinite(value) ? value : 0
}

export function writeUpdatedAt(value: number) {
  localStorage.setItem(UPDATED_KEY, String(value))
}

export function markSignedIn(signedIn: boolean) {
  if (signedIn) localStorage.setItem(SIGNED_KEY, '1')
  else localStorage.removeItem(SIGNED_KEY)
}

export function wasSignedIn(): boolean {
  return localStorage.getItem(SIGNED_KEY) === '1'
}

export function readChoice(): 'local' | 'server' | null {
  const value = localStorage.getItem(CHOICE_KEY)
  return value === 'local' || value === 'server' ? value : null
}

export function writeChoice(choice: 'local' | 'server') {
  localStorage.setItem(CHOICE_KEY, choice)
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
