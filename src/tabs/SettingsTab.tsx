import { useRef, useState } from 'react'
import {
  Download,
  Flame,
  MapPin,
  Orbit,
  Palette,
  Radar,
  Repeat,
  Sparkles,
  Target,
  Upload,
  UserRound,
  LayoutGrid,
  Cloud,
  Mic,
} from 'lucide-react'
import { usePlanner } from '../store'
import { useSync } from '../SyncProvider'
import { api, type AuthStatus } from '../lib/syncClient'
import { CardTitle } from '../ui'
import { ACCENTS, createDefaultState, widgetLabel } from '../lib/defaults'
import { readGlassMode, readWallpaper, WALLPAPERS, writeGlassMode, writeWallpaper, type GlassMode, type WallpaperId } from '../lib/glass'
import { exportState, importState } from '../lib/storage'
import { uid } from '../lib/ids'
import type { ColumnId, CustomTracker, MindNode, PlannerState, TrackerKind } from '../types'

export function SettingsTab() {
  const { state, setState, replace } = usePlanner()
  const { status, signOut } = useSync()
  const [currentPin, setCurrentPin] = useState('')
  const [nextPin, setNextPin] = useState('')
  const [confirmPin, setConfirmPin] = useState('')
  const [pinMessage, setPinMessage] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const [wallpaper, setWallpaper] = useState<WallpaperId>(() => readWallpaper())
  const [glassMode, setGlassMode] = useState<GlassMode>(() => readGlassMode())
  const [habitName, setHabitName] = useState('')
  const [streakName, setStreakName] = useState('')
  const [areaName, setAreaName] = useState('')
  const [goalParent, setGoalParent] = useState(state.mind.find((n) => n.parentId === null)?.id ?? 'root')
  const [goalName, setGoalName] = useState('')
  const [voiceTest, setVoiceTest] = useState('')
  const [tracker, setTracker] = useState({ name: '', kind: 'counter' as TrackerKind, unit: '', goal: '1', step: '1' })
  const root = state.mind.find((node) => node.parentId === null)

  const move = <T,>(list: T[], index: number, dir: number): T[] => {
    const next = [...list]
    const target = index + dir
    if (target < 0 || target >= next.length) return list
    const [item] = next.splice(index, 1)
    next.splice(target, 0, item as T)
    return next
  }

  return (
    <div className="panel settings">
      <section className="card">
        <CardTitle icon={UserRound}>Profile</CardTitle>
        <label className="stack" style={{ marginTop: 10 }}>
          Name
          <input className="field" value={state.settings.name} onChange={(e) => patchSettings(setState, { name: e.target.value })} />
        </label>
      </section>

      <section className="card">
        <CardTitle icon={Target}>Goals</CardTitle>
        <div className="stack" style={{ marginTop: 10 }}>
          <NumberField label="Water goal" value={state.settings.waterGoal} onChange={(waterGoal) => patchSettings(setState, { waterGoal })} />
          <NumberField label="Sleep goal (hours)" value={state.settings.sleepGoal} step={0.5} onChange={(sleepGoal) => patchSettings(setState, { sleepGoal })} />
          <NumberField label="Reading daily goal" value={state.settings.readingDailyGoal} onChange={(readingDailyGoal) => patchSettings(setState, { readingDailyGoal })} />
          <TimeField label="Morning starts" value={state.settings.morningStart} onChange={(morningStart) => patchSettings(setState, { morningStart })} />
          <TimeField label="Afternoon starts" value={state.settings.afternoonStart} onChange={(afternoonStart) => patchSettings(setState, { afternoonStart })} />
          <TimeField label="Evening starts" value={state.settings.eveningStart} onChange={(eveningStart) => patchSettings(setState, { eveningStart })} />
        </div>
      </section>

      <section className="card">
        <CardTitle icon={Palette}>Theme</CardTitle>
        <div className="row" style={{ marginTop: 10 }}>
          <button className={`tab ${state.settings.theme === 'dark' ? 'active' : ''}`} onClick={() => patchSettings(setState, { theme: 'dark' })}>Dark</button>
          <button className={`tab ${state.settings.theme === 'light' ? 'active' : ''}`} onClick={() => patchSettings(setState, { theme: 'light' })}>Light</button>
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          {ACCENTS.map((accent) => (
            <button
              key={accent.id}
              className={`swatch ${state.settings.accent === accent.value ? 'on' : ''}`}
              style={{ background: accent.value }}
              title={accent.label}
              onClick={() => patchSettings(setState, { accent: accent.value })}
            />
          ))}
        </div>
        <p className="muted" style={{ marginTop: 14 }}>Wallpaper</p>
        <div className="wallpaper-row">
          {WALLPAPERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`wallpaper-swatch ${wallpaper === item.id ? 'on' : ''}`}
              data-wallpaper-preview={item.id}
              onClick={() => {
                writeWallpaper(item.id)
                setWallpaper(item.id)
              }}
            >
              <span>{item.label}</span>
            </button>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 14 }}>Glass</p>
        <div className="seg-control" role="group" aria-label="Glass quality">
          {([
            ['auto', 'Auto'],
            ['full', 'Full'],
            ['reduced', 'Reduced'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={glassMode === id ? 'on' : ''}
              onClick={() => {
                writeGlassMode(id)
                setGlassMode(id)
              }}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 8 }}>
          Auto turns off blur and freezes the wallpaper if this device is low-end or the first seconds of animation drop below about 42 fps. Wallpaper and glass stay on this device.
        </p>
        <label className="row" style={{ marginTop: 12 }}>
          <input
            type="checkbox"
            checked={state.settings.gyro}
            onChange={(e) => patchSettings(setState, { gyro: e.target.checked })}
          />
          Gyroscope glass highlights
        </label>
      </section>

      <section className="card wide">
        <CardTitle icon={Mic}>Voice assistant</CardTitle>
        <label className="row" style={{ marginTop: 12 }}>
          <input
            type="checkbox"
            checked={state.settings.voiceSpeak}
            onChange={(e) => patchSettings(setState, { voiceSpeak: e.target.checked })}
          />
          Speak answers aloud
        </label>
        <p className="muted" style={{ marginTop: 12 }}>Answer style</p>
        <div className="seg-control" role="group" aria-label="Answer style">
          {([
            ['short', 'Short'],
            ['full', 'Fuller'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={state.settings.voiceStyle === id ? 'on' : ''}
              onClick={() => patchSettings(setState, { voiceStyle: id })}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 12 }}>Listening</p>
        <div className="seg-control" role="group" aria-label="Listening mode">
          {([
            ['device', 'On-device'],
            ['keyboard', 'Keyboard'],
            ['cloud', 'Voice upload'],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={state.settings.voiceListenMode === id ? 'on' : ''}
              onClick={() => patchSettings(setState, { voiceListenMode: id })}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="muted" style={{ marginTop: 8 }}>
          On-device uses the browser speech recognizer. If that is missing, as in Fully Kiosk, the mic opens keyboard dictation so Gboard voice typing can fill the question. Voice upload stays optional and needs OpenRouter audio credit.
        </p>
        <label className="stack" style={{ marginTop: 12 }}>
          Answer model
          <input className="field" value={state.settings.voiceAnswerModel || 'google/gemma-4-31b-it:free'} onChange={(e) => patchSettings(setState, { voiceAnswerModel: e.target.value })} />
        </label>
        <label className="stack" style={{ marginTop: 10 }}>
          Voice upload model
          <input className="field" value={state.settings.voiceTranscribeModel || 'nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free'} onChange={(e) => patchSettings(setState, { voiceTranscribeModel: e.target.value })} />
        </label>
        <p className="muted" style={{ marginTop: 8 }}>
          Default upload model is nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free. Voxtral remains available as mistralai/voxtral-small-24b-2507. Answers try google/gemma-4-31b-it:free, then the paid Gemma model. The OpenRouter key stays on the server.
        </p>
        <button
          className="solid"
          style={{ marginTop: 12 }}
          type="button"
          onClick={async () => {
            setVoiceTest('Checking…')
            try {
              const status = await api<{ configured?: boolean; error?: string }>('/api/assistant')
              if (!status.data.configured) {
                setVoiceTest('Assistant not set up yet')
                return
              }
              const result = await api<{ answer?: string; error?: string }>('/api/assistant', {
                method: 'POST',
                body: JSON.stringify({
                  text: 'Say in one short sentence that the planner voice assistant is ready.',
                  style: 'short',
                  answerModel: state.settings.voiceAnswerModel,
                  transcribeModel: state.settings.voiceTranscribeModel,
                }),
              })
              setVoiceTest(result.data.answer || result.data.error || 'The assistant did not answer.')
            } catch {
              setVoiceTest('Could not reach the assistant.')
            }
          }}
        >
          Test assistant
        </button>
        {voiceTest && <p className="muted" style={{ marginTop: 8 }}>{voiceTest}</p>}
      </section>

      <section className="card">
        <CardTitle icon={MapPin}>Location for sunset</CardTitle>
        <div className="stack" style={{ marginTop: 10 }}>
          <input className="field" value={state.settings.locationName} onChange={(e) => patchSettings(setState, { locationName: e.target.value })} />
          <NumberField label="Latitude" value={state.settings.lat} step={0.0001} onChange={(lat) => patchSettings(setState, { lat })} />
          <NumberField label="Longitude" value={state.settings.lon} step={0.0001} onChange={(lon) => patchSettings(setState, { lon })} />
        </div>
      </section>

      <section className="card wide">
        <CardTitle icon={Repeat}>Habits</CardTitle>
        <ListEditor
          items={state.habits}
          onRename={(id, name) => setState((prev) => ({ ...prev, habits: prev.habits.map((item) => (item.id === id ? { ...item, name } : item)) }))}
          onMove={(index, dir) => setState((prev) => ({ ...prev, habits: move(prev.habits, index, dir) }))}
          onDelete={(id) => setState((prev) => ({ ...prev, habits: prev.habits.filter((item) => item.id !== id) }))}
        />
        <form className="row" style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); if (!habitName.trim()) return; setState((prev) => ({ ...prev, habits: [...prev.habits, { id: uid(), name: habitName.trim() }] })); setHabitName('') }}>
          <input className="field" placeholder="Add a habit" value={habitName} onChange={(e) => setHabitName(e.target.value)} />
          <button className="solid" type="submit">Add</button>
        </form>
      </section>

      <section className="card wide">
        <CardTitle icon={Flame}>Streaks</CardTitle>
        <div className="list-edit" style={{ marginTop: 10 }}>
          {state.streaks.map((streak, index) => (
            <div className="edit-row" key={streak.id}>
              <input className="field" value={streak.name} onChange={(e) => setState((prev) => ({ ...prev, streaks: prev.streaks.map((item) => (item.id === streak.id ? { ...item, name: e.target.value } : item)) }))} />
              <label className="row muted"><input type="checkbox" checked={streak.weekdaysOnly} onChange={(e) => setState((prev) => ({ ...prev, streaks: prev.streaks.map((item) => (item.id === streak.id ? { ...item, weekdaysOnly: e.target.checked } : item)) }))} />Weekdays</label>
              <button className="ghost" onClick={() => setState((prev) => ({ ...prev, streaks: move(prev.streaks, index, -1) }))}>↑</button>
              <button className="ghost" onClick={() => setState((prev) => ({ ...prev, streaks: move(prev.streaks, index, 1) }))}>↓</button>
              <button className="ghost danger" onClick={() => setState((prev) => ({ ...prev, streaks: prev.streaks.filter((item) => item.id !== streak.id) }))}>×</button>
            </div>
          ))}
        </div>
        <form className="row" style={{ marginTop: 8 }} onSubmit={(e) => { e.preventDefault(); if (!streakName.trim()) return; setState((prev) => ({ ...prev, streaks: [...prev.streaks, { id: uid(), name: streakName.trim(), weekdaysOnly: false }] })); setStreakName('') }}>
          <input className="field" placeholder="Add a streak" value={streakName} onChange={(e) => setStreakName(e.target.value)} />
          <button className="solid" type="submit">Add</button>
        </form>
      </section>

      <section className="card wide">
        <CardTitle icon={Orbit}>2027 goals</CardTitle>
        <div className="list-edit" style={{ marginTop: 10 }}>
          {state.mind.filter((node) => node.parentId !== null).map((node) => (
            <GoalRow key={node.id} node={node} state={state} setState={setState} />
          ))}
        </div>
        <form
          className="row"
          style={{ marginTop: 8 }}
          onSubmit={(e) => {
            e.preventDefault()
            if (!goalName.trim()) return
            setState((prev) => ({ ...prev, mind: [...prev.mind, { id: uid(), title: goalName.trim(), parentId: goalParent }] }))
            setGoalName('')
          }}
        >
          <select className="field" value={goalParent} onChange={(e) => setGoalParent(e.target.value)}>
            {state.mind.map((node) => (
              <option key={node.id} value={node.id}>{node.title}</option>
            ))}
          </select>
          <input className="field" placeholder="Add a goal or sub-goal" value={goalName} onChange={(e) => setGoalName(e.target.value)} />
          <button className="solid" type="submit">Add</button>
        </form>
        {root && (
          <label className="stack" style={{ marginTop: 10 }}>
            Center title
            <input className="field" value={root.title} onChange={(e) => setState((prev) => ({ ...prev, mind: prev.mind.map((node) => (node.id === root.id ? { ...node, title: e.target.value } : node)) }))} />
          </label>
        )}
      </section>

      <section className="card wide">
        <CardTitle icon={Radar}>Life Wheel areas</CardTitle>
        <ListEditor
          items={state.wheelAreas}
          onRename={(id, name) => setState((prev) => ({ ...prev, wheelAreas: prev.wheelAreas.map((item) => (item.id === id ? { ...item, name } : item)) }))}
          onMove={(index, dir) => setState((prev) => ({ ...prev, wheelAreas: move(prev.wheelAreas, index, dir) }))}
          onDelete={(id) => setState((prev) => ({ ...prev, wheelAreas: prev.wheelAreas.filter((item) => item.id !== id) }))}
        />
        <form className="row" style={{ marginTop: 8 }} onSubmit={(e) => {
          e.preventDefault()
          if (!areaName.trim()) return
          const id = uid()
          setState((prev) => ({ ...prev, wheelAreas: [...prev.wheelAreas, { id, name: areaName.trim() }], wheelScores: { ...prev.wheelScores, [id]: 6 } }))
          setAreaName('')
        }}>
          <input className="field" placeholder="Add an area" value={areaName} onChange={(e) => setAreaName(e.target.value)} />
          <button className="solid" type="submit">Add</button>
        </form>
      </section>

      <section className="card wide">
        <CardTitle icon={Sparkles}>Custom trackers</CardTitle>
        <div className="list-edit" style={{ marginTop: 10 }}>
          {state.trackers.map((item, index) => (
            <div className="edit-row" key={item.id}>
              <input className="field" value={item.name} onChange={(e) => updateTracker(setState, item.id, { name: e.target.value })} />
              <span className="muted">{item.kind}{item.unit ? ` · ${item.unit}` : ''}</span>
              <button className="ghost" onClick={() => setState((prev) => ({ ...prev, trackers: move(prev.trackers, index, -1) }))}>↑</button>
              <button className="ghost" onClick={() => setState((prev) => ({ ...prev, trackers: move(prev.trackers, index, 1) }))}>↓</button>
              <button className="ghost danger" onClick={() => setState((prev) => ({
                ...prev,
                trackers: prev.trackers.filter((row) => row.id !== item.id),
                widgets: prev.widgets.filter((widget) => widget.id !== `tracker:${item.id}`),
              }))}>×</button>
            </div>
          ))}
        </div>
        <div className="stack" style={{ marginTop: 8 }}>
          <input className="field" placeholder="Tracker name" value={tracker.name} onChange={(e) => setTracker({ ...tracker, name: e.target.value })} />
          <select className="field" value={tracker.kind} onChange={(e) => setTracker({ ...tracker, kind: e.target.value as TrackerKind })}>
            <option value="counter">Counter</option>
            <option value="check">Yes / no daily check</option>
            <option value="number">Number with unit and goal</option>
          </select>
          {tracker.kind !== 'check' && (
            <div className="row">
              <input className="field" placeholder="Unit" value={tracker.unit} onChange={(e) => setTracker({ ...tracker, unit: e.target.value })} />
              <input className="field" placeholder="Daily goal" value={tracker.goal} onChange={(e) => setTracker({ ...tracker, goal: e.target.value })} />
              <input className="field" placeholder="Step" value={tracker.step} onChange={(e) => setTracker({ ...tracker, step: e.target.value })} />
            </div>
          )}
          <button
            className="solid"
            onClick={() => {
              if (!tracker.name.trim()) return
              const id = uid()
              const next: CustomTracker = {
                id,
                name: tracker.name.trim(),
                kind: tracker.kind,
                unit: tracker.unit,
                goal: Number(tracker.goal) || 0,
                step: Number(tracker.step) || 1,
              }
              setState((prev) => ({
                ...prev,
                trackers: [...prev.trackers, next],
                widgets: [...prev.widgets, { id: `tracker:${id}`, visible: true, column: 'center' }],
              }))
              setTracker({ name: '', kind: 'counter', unit: '', goal: '1', step: '1' })
            }}
          >
            Add tracker
          </button>
        </div>
      </section>

      <section className="card wide">
        <CardTitle icon={LayoutGrid}>Today widgets</CardTitle>
        <div className="list-edit" style={{ marginTop: 10 }}>
          {state.widgets.map((widget, index) => (
            <div className="edit-row" key={widget.id}>
              <label className="row">
                <input
                  type="checkbox"
                  checked={widget.visible}
                  onChange={(e) =>
                    setState((prev) => ({
                      ...prev,
                      widgets: prev.widgets.map((item) => (item.id === widget.id ? { ...item, visible: e.target.checked } : item)),
                    }))
                  }
                />
                {widgetLabel(widget.id, state)}
              </label>
              <select
                className="field"
                value={widget.column}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    widgets: prev.widgets.map((item) => (item.id === widget.id ? { ...item, column: e.target.value as ColumnId } : item)),
                  }))
                }
              >
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
              <button className="ghost" onClick={() => setState((prev) => ({ ...prev, widgets: move(prev.widgets, index, -1) }))}>↑</button>
              <button className="ghost" onClick={() => setState((prev) => ({ ...prev, widgets: move(prev.widgets, index, 1) }))}>↓</button>
              <span />
            </div>
          ))}
        </div>
      </section>

      <section className="card wide">
        <CardTitle icon={Cloud}>Sync</CardTitle>
        <p className="muted" style={{ marginTop: 8 }}>
          {status === 'synced' ? 'This profile is synced with your other device.' : status === 'syncing' ? 'Syncing…' : 'Offline. Changes stay on this device until it reconnects.'}
        </p>
        <form
          className="stack"
          style={{ marginTop: 10 }}
          onSubmit={async (event) => {
            event.preventDefault()
            setPinMessage('')
            try {
              const result = await api<AuthStatus & { error?: string }>('/api/auth/change', {
                method: 'POST',
                body: JSON.stringify({ currentPin, pin: nextPin, confirm: confirmPin }),
              })
              if (result.data.locked) {
                setPinMessage('PIN is locked. Try again later.')
                return
              }
              if (!result.ok) {
                setPinMessage(result.data.error || 'Could not change the PIN.')
                return
              }
              setCurrentPin('')
              setNextPin('')
              setConfirmPin('')
              setPinMessage('PIN changed.')
            } catch {
              setPinMessage('Could not reach the planner.')
            }
          }}
        >
          <input className="field" inputMode="numeric" maxLength={4} placeholder="Current PIN" value={currentPin} onChange={(e) => setCurrentPin(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          <input className="field" inputMode="numeric" maxLength={4} placeholder="New PIN" value={nextPin} onChange={(e) => setNextPin(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          <input className="field" inputMode="numeric" maxLength={4} placeholder="New PIN again" value={confirmPin} onChange={(e) => setConfirmPin(e.target.value.replace(/\D/g, '').slice(0, 4))} />
          <div className="row" style={{ flexWrap: 'wrap' }}>
            <button className="solid" type="submit">Change PIN</button>
            <button className="ghost" type="button" onClick={() => signOut()}>Sign out this device</button>
          </div>
          {pinMessage && <p className="muted">{pinMessage}</p>}
        </form>
      </section>

      <section className="card wide">
        <CardTitle icon={Download}>Backup</CardTitle>
        <div className="row" style={{ marginTop: 10, flexWrap: 'wrap' }}>
          <button
            className="solid"
            onClick={() => {
              const blob = new Blob([exportState(state)], { type: 'application/json' })
              const url = URL.createObjectURL(blob)
              const a = document.createElement('a')
              a.href = url
              a.download = 'planner-2027-backup.json'
              a.click()
              URL.revokeObjectURL(url)
            }}
          >
            <Download size={15} /> Export JSON
          </button>
          <button className="ghost" onClick={() => fileRef.current?.click()}><Upload size={15} /> Import JSON</button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              replace(importState(await file.text()))
            }}
          />
          <button
            className="ghost danger"
            onClick={() => {
              if (confirm('Reset all planner data on this device?')) replace(createDefaultState())
            }}
          >
            Reset data
          </button>
        </div>
      </section>
    </div>
  )
}

function patchSettings(setState: (updater: (prev: PlannerState) => PlannerState) => void, patch: Partial<PlannerState['settings']>) {
  setState((prev) => ({ ...prev, settings: { ...prev.settings, ...patch } }))
}

function TimeField({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const hours = String(Math.floor(value / 60)).padStart(2, '0')
  const minutes = String(value % 60).padStart(2, '0')
  return (
    <label className="stack">
      {label}
      <input
        className="field"
        type="time"
        value={`${hours}:${minutes}`}
        onChange={(e) => {
          const [h, m] = e.target.value.split(':').map(Number)
          onChange((h ?? 0) * 60 + (m ?? 0))
        }}
      />
    </label>
  )
}

function NumberField({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (n: number) => void; step?: number }) {
  return (
    <label className="stack">
      {label}
      <input className="field" type="number" step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </label>
  )
}

function ListEditor({
  items,
  onRename,
  onMove,
  onDelete,
}: {
  items: { id: string; name: string }[]
  onRename: (id: string, name: string) => void
  onMove: (index: number, dir: number) => void
  onDelete: (id: string) => void
}) {
  return (
    <div className="list-edit" style={{ marginTop: 10 }}>
      {items.map((item, index) => (
        <div className="edit-row" key={item.id}>
          <input className="field" value={item.name} onChange={(e) => onRename(item.id, e.target.value)} />
          <button className="ghost" onClick={() => onMove(index, -1)}>↑</button>
          <button className="ghost" onClick={() => onMove(index, 1)}>↓</button>
          <button className="ghost danger" onClick={() => onDelete(item.id)}>×</button>
          <span />
        </div>
      ))}
    </div>
  )
}

function GoalRow({
  node,
  state,
  setState,
}: {
  node: MindNode
  state: PlannerState
  setState: (updater: (prev: PlannerState) => PlannerState) => void
}) {
  const parent = state.mind.find((item) => item.id === node.parentId)
  return (
    <div className="edit-row">
      <input className="field" value={node.title} onChange={(e) => setState((prev) => ({ ...prev, mind: prev.mind.map((item) => (item.id === node.id ? { ...item, title: e.target.value } : item)) }))} />
      <span className="muted">{parent?.title ?? ''}</span>
      <button className="ghost danger" onClick={() => setState((prev) => ({ ...prev, mind: prev.mind.filter((item) => item.id !== node.id && item.parentId !== node.id) }))}>×</button>
      <span />
      <span />
    </div>
  )
}

function updateTracker(setState: (updater: (prev: PlannerState) => PlannerState) => void, id: string, patch: Partial<CustomTracker>) {
  setState((prev) => ({ ...prev, trackers: prev.trackers.map((item) => (item.id === id ? { ...item, ...patch } : item)) }))
}
