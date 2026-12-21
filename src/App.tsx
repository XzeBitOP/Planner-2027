import { useEffect, useState } from 'react'
import type { TabId } from './types'
import { startGyro } from './lib/gyro'
import { usePlanner } from './store'
import { TodayTab } from './tabs/TodayTab'
import { WeekTab } from './tabs/WeekTab'
import { FocusTab } from './tabs/FocusTab'
import { LifeWheelTab } from './tabs/LifeWheelTab'
import { SettingsTab } from './tabs/SettingsTab'

const TABS: { id: TabId; label: string }[] = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Week' },
  { id: 'focus', label: '2027' },
  { id: 'wheel', label: 'Life Wheel' },
  { id: 'settings', label: 'Settings' },
]

export default function App() {
  const [tab, setTab] = useState<TabId>('today')
  const { state } = usePlanner()

  useEffect(() => startGyro(state.settings.gyro), [state.settings.gyro])

  useEffect(() => {
    const goFull = () => {
      const el = document.documentElement
      if (!document.fullscreenElement && el.requestFullscreen) {
        el.requestFullscreen().catch(() => undefined)
      }
    }
    window.addEventListener('pointerdown', goFull, { once: true })
    return () => window.removeEventListener('pointerdown', goFull)
  }, [])

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">2027 PLANNER</div>
        <nav className="tabs">
          {TABS.map((item) => (
            <button
              key={item.id}
              className={`tab ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
        <button
          className="icon-btn"
          title="Fullscreen"
          onClick={() => {
            if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined)
            else document.documentElement.requestFullscreen().catch(() => undefined)
          }}
        >
          ⛶
        </button>
      </header>
      <main className="main">
        {tab === 'today' && <TodayTab />}
        {tab === 'week' && <WeekTab />}
        {tab === 'focus' && <FocusTab />}
        {tab === 'wheel' && <LifeWheelTab />}
        {tab === 'settings' && <SettingsTab />}
      </main>
    </div>
  )
}
