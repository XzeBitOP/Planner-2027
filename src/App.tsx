import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  CalendarDays,
  CalendarRange,
  Maximize2,
  Orbit,
  Radar,
  Settings,
  SunMedium,
} from 'lucide-react'
import type { TabId } from './types'
import { startGyro } from './lib/gyro'
import { usePlanner } from './store'
import { useSync } from './SyncProvider'
import { AvatarArt } from './avatars'
import { GlassStage } from './GlassStage'
import type { ProfileSummary } from './lib/syncClient'
import { TodayTab } from './tabs/TodayTab'
import { WeekTab } from './tabs/WeekTab'
import { FocusTab } from './tabs/FocusTab'
import { LifeWheelTab } from './tabs/LifeWheelTab'
import { SettingsTab } from './tabs/SettingsTab'
import { VoiceAssistant } from './VoiceAssistant'

const TABS: { id: TabId; label: string; icon: typeof SunMedium }[] = [
  { id: 'today', label: 'Today', icon: SunMedium },
  { id: 'week', label: 'Week', icon: CalendarRange },
  { id: 'focus', label: '2027', icon: Orbit },
  { id: 'wheel', label: 'Life Wheel', icon: Radar },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function App({ profile, onSwitchProfile }: { profile: ProfileSummary; onSwitchProfile: () => void }) {
  const [tab, setTab] = useState<TabId>('today')
  const { state } = usePlanner()
  const { status } = useSync()
  const dockRef = useRef<HTMLElement>(null)

  useEffect(() => startGyro(state.settings.gyro), [state.settings.gyro])

  useLayoutEffect(() => {
    const dock = dockRef.current
    const active = dock?.querySelector<HTMLElement>('.dock-tab.active')
    if (!dock || !active) return
    const place = () => {
      dock.style.setProperty('--dock-x', `${active.offsetLeft}px`)
      dock.style.setProperty('--dock-w', `${active.offsetWidth}px`)
    }
    place()
    window.addEventListener('resize', place)
    return () => window.removeEventListener('resize', place)
  }, [tab])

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
      <GlassStage />
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">
            <CalendarDays size={15} strokeWidth={2.2} />
          </span>
          2027 Planner
        </div>
        <span className={`sync-dot ${status}`} title={status === 'synced' ? 'Synced' : status === 'syncing' ? 'Syncing' : 'Offline'} />
        <button className="profile-switch" aria-label={`Switch profile, ${profile.name}`} title="Switch profile" onClick={onSwitchProfile}>
          <AvatarArt id={profile.avatar} />
          <span>{profile.name}</span>
        </button>
        <button
          className="icon-btn"
          title="Fullscreen"
          onClick={() => {
            if (document.fullscreenElement) document.exitFullscreen().catch(() => undefined)
            else document.documentElement.requestFullscreen().catch(() => undefined)
          }}
        >
          <Maximize2 size={16} />
        </button>
      </header>
      <main className="main">
        <div className="panel-enter" key={tab}>
          {tab === 'today' && <TodayTab />}
          {tab === 'week' && <WeekTab />}
          {tab === 'focus' && <FocusTab />}
          {tab === 'wheel' && <LifeWheelTab />}
          {tab === 'settings' && <SettingsTab />}
        </div>
      </main>
      <nav className="dock" ref={dockRef} aria-label="Planner">
        <span className="dock-indicator" aria-hidden="true" />
        {TABS.map((item) => {
          const Icon = item.icon
          return (
            <button
              key={item.id}
              className={`dock-tab ${tab === item.id ? 'active' : ''}`}
              onClick={() => setTab(item.id)}
            >
              <Icon size={16} strokeWidth={2.1} />
              {item.label}
            </button>
          )
        })}
      </nav>
      <VoiceAssistant />
    </div>
  )
}
