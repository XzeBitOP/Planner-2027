import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { PlannerState } from './types'
import { applyTheme } from './lib/stats'
import { loadState, migrateState, saveState } from './lib/storage'

type Store = {
  state: PlannerState
  setState: (updater: (prev: PlannerState) => PlannerState) => void
  replace: (next: PlannerState) => void
}

const PlannerContext = createContext<Store | null>(null)

export function PlannerProvider({ profileId, children }: { profileId: string; children: ReactNode }) {
  const [state, setLocal] = useState<PlannerState>(() => loadState(profileId))

  useEffect(() => {
    saveState(profileId, state)
    applyTheme(state)
  }, [profileId, state])

  const value = useMemo<Store>(
    () => ({
      state,
      setState: (updater) => setLocal((prev) => updater(prev)),
      replace: (next) => setLocal(migrateState(next)),
    }),
    [state],
  )

  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>
}

export function usePlanner(): Store {
  const ctx = useContext(PlannerContext)
  if (!ctx) throw new Error('PlannerProvider missing')
  return ctx
}
