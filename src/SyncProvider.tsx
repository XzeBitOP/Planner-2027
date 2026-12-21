import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react'
import type { PlannerState } from './types'
import { usePlanner } from './store'
import {
  api,
  readChoice,
  readUpdatedAt,
  writeChoice,
  writeUpdatedAt,
  type SyncStatus,
} from './lib/syncClient'

type SyncApi = {
  status: SyncStatus
  signOut: () => Promise<void>
}

const SyncContext = createContext<SyncApi | null>(null)

export function SyncProvider({ profileId, hadLocal, children }: { profileId: string; hadLocal: boolean; children: ReactNode }) {
  const { state, replace } = usePlanner()
  const [status, setStatus] = useState<SyncStatus>('syncing')
  const [choice, setChoice] = useState<'ask' | null>(null)
  const ready = useRef(false)
  const applying = useRef(false)
  const stateRef = useRef(state)
  const timer = useRef<number | null>(null)
  const hadLocalAtBoot = useRef(hadLocal)
  stateRef.current = state

  const applyRemote = (next: PlannerState, updatedAt: number) => {
    applying.current = true
    writeUpdatedAt(profileId, updatedAt)
    replace(next)
  }

  const pull = async () => {
    if (!ready.current) return
    try {
      const result = await api<{ empty: boolean; updatedAt: number; state: PlannerState | null }>('/api/sync')
      if (result.status === 401) return
      if (!result.ok || result.data.empty || !result.data.state) {
        setStatus('synced')
        return
      }
      if (result.data.updatedAt > readUpdatedAt(profileId)) applyRemote(result.data.state, result.data.updatedAt)
      setStatus('synced')
    } catch {
      setStatus('offline')
    }
  }

  const push = async () => {
    if (!ready.current) return
    setStatus('syncing')
    const updatedAt = readUpdatedAt(profileId) || Date.now()
    writeUpdatedAt(profileId, updatedAt)
    try {
      const result = await api<{ updatedAt: number; state: PlannerState; stale?: boolean }>('/api/sync', {
        method: 'PUT',
        body: JSON.stringify({ state: stateRef.current, updatedAt }),
      })
      if (result.status === 409 && result.data.state) {
        applyRemote(result.data.state, result.data.updatedAt)
      }
      setStatus(result.ok || result.status === 409 ? 'synced' : 'offline')
    } catch {
      setStatus('offline')
    }
  }

  const schedulePush = () => {
    if (!ready.current || applying.current) {
      applying.current = false
      return
    }
    writeUpdatedAt(profileId, Date.now())
    if (timer.current) window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => {
      push().catch(() => setStatus('offline'))
    }, 1000)
  }

  useEffect(() => {
    schedulePush()
  }, [state])

  useEffect(() => {
    let cancelled = false
    const boot = async () => {
      setStatus('syncing')
      try {
        const result = await api<{ empty: boolean; updatedAt: number; state: PlannerState | null }>('/api/sync')
        if (cancelled) return
        if (!result.ok) {
          setStatus('offline')
          ready.current = true
          return
        }
        const serverHas = !result.data.empty && result.data.state
        const localHas = hadLocalAtBoot.current
        if (!serverHas) {
          ready.current = true
          await push()
          return
        }
        if (!localHas) {
          applyRemote(result.data.state as PlannerState, result.data.updatedAt)
          ready.current = true
          setStatus('synced')
          return
        }
        const decided = readChoice(profileId)
        if (!decided) {
          if (result.data.updatedAt === readUpdatedAt(profileId)) {
            applyRemote(result.data.state as PlannerState, result.data.updatedAt)
            ready.current = true
            setStatus('synced')
            return
          }
          setChoice('ask')
          setStatus('synced')
          return
        }
        if (decided === 'server' || result.data.updatedAt >= readUpdatedAt(profileId)) {
          applyRemote(result.data.state as PlannerState, result.data.updatedAt)
        }
        ready.current = true
        if (decided === 'local') await push()
        else setStatus('synced')
      } catch {
        if (!cancelled) {
          setStatus('offline')
          ready.current = true
        }
      }
    }
    boot()
    return () => {
      cancelled = true
    }
  }, [profileId])

  useEffect(() => {
    const onFocus = () => {
      if (document.visibilityState === 'visible') pull().catch(() => setStatus('offline'))
    }
    const onOnline = () => {
      pull().catch(() => setStatus('offline'))
      push().catch(() => setStatus('offline'))
    }
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onFocus)
    window.addEventListener('online', onOnline)
    window.addEventListener('offline', () => setStatus('offline'))
    const poll = window.setInterval(() => {
      if (document.visibilityState === 'visible') pull().catch(() => setStatus('offline'))
    }, 30000)
    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onFocus)
      window.removeEventListener('online', onOnline)
      window.clearInterval(poll)
    }
  }, [profileId])

  const choose = async (next: 'local' | 'server') => {
    writeChoice(profileId, next)
    setChoice(null)
    ready.current = true
    if (next === 'server') {
      const result = await api<{ updatedAt: number; state: PlannerState | null }>('/api/sync')
      if (result.data.state) applyRemote(result.data.state, result.data.updatedAt)
      setStatus('synced')
      return
    }
    await push()
  }

  const signOut = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST', body: JSON.stringify({ forget: true }) })
    } catch {
      // Cookie clear can fail offline; the local flag still drops.
    }
    localStorage.removeItem('planner-2027-signed-in')
    window.location.reload()
  }

  return (
    <SyncContext.Provider value={{ status, signOut }}>
      {children}
      {choice === 'ask' && (
        <div className="modal-back">
          <div className="modal card">
            <p className="kicker">SYNC</p>
            <h2>Which planner should stay?</h2>
            <p className="muted">This device and the cloud both have data. Pick one. The other copy is replaced.</p>
            <div className="row" style={{ marginTop: 14 }}>
              <button className="solid" onClick={() => choose('server')}>Use cloud copy</button>
              <button className="ghost" onClick={() => choose('local')}>Keep this device</button>
            </div>
          </div>
        </div>
      )}
    </SyncContext.Provider>
  )
}

export function useSync() {
  const ctx = useContext(SyncContext)
  if (!ctx) throw new Error('SyncProvider missing')
  return ctx
}
