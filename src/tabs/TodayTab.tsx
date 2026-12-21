import { useEffect, useMemo, useRef, useState } from 'react'
import {
  BookOpen,
  Brain,
  CalendarDays,
  Check,
  ChevronLeft,
  ChevronRight,
  Droplets,
  Flame,
  ListTodo,
  Minus,
  Moon,
  PenLine,
  Plus,
  Repeat,
  Sparkles,
  Sunrise,
  Target,
  X,
} from 'lucide-react'
import { usePlanner } from '../store'
import {
  daysUntil2027,
  greetingFor,
  lastNDays,
  minutesToLabel,
  monthLabel,
  monthMatrix,
  toKey,
  weekdayLong,
} from '../lib/dates'
import { sunsetLabel } from '../lib/sunset'
import { formatChip, parseBrainDump, parsePlanLine } from '../lib/parse'
import { habitDoneCount, readingWeek, streakStats } from '../lib/stats'
import { averagePercent, paceFor, yearElapsed } from '../lib/goals'
import { DAYPARTS, daypartFor, energyMessage, groupPlan, minutesNow } from '../lib/dayparts'
import { areaProgress, yearNumbers } from '../lib/yearStats'
import { uid } from '../lib/ids'
import { CardTitle, Ring } from '../ui'
import type { ColumnId, CustomTracker, ParsedChip, PlannerState } from '../types'

export function TodayTab() {
  const { state } = usePlanner()
  const now = useNow()
  const columns: ColumnId[] = ['left', 'center', 'right']

  return (
    <div className="panel today-grid">
      {columns.map((column) => (
        <div className="col" key={column}>
          {state.widgets
            .filter((widget) => widget.visible && widget.column === column)
            .map((widget) => (
              <Widget key={widget.id} id={widget.id} now={now} state={state} />
            ))}
        </div>
      ))}
    </div>
  )
}

function useNow() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000)
    return () => window.clearInterval(id)
  }, [])
  return now
}

function Widget({ id, now, state }: { id: string; now: Date; state: PlannerState }) {
  if (id === 'greeting') return <Greeting now={now} />
  if (id === 'plan') return <PlanCard now={now} />
  if (id === 'list') return <ListCard />
  if (id === 'brain') return <BrainCard now={now} />
  if (id === 'water') return <WaterCard now={now} />
  if (id === 'sleep') return <SleepCard now={now} />
  if (id === 'habits') return <HabitsCard now={now} />
  if (id === 'calendar') return <CalendarCard now={now} />
  if (id === 'reading') return <ReadingCard now={now} />
  if (id === 'journal') return <JournalCard now={now} />
  if (id === 'streaks') return <StreaksCard now={now} />
  if (id === 'goals') return <GoalsCard now={now} />
  if (id === 'vision') return <VisionCard />
  if (id === 'numbers') return <NumbersCard />
  if (id === 'energy') return <EnergyCard now={now} />
  if (id.startsWith('tracker:')) {
    const tracker = state.trackers.find((item) => item.id === id.slice(8))
    return tracker ? <TrackerCard tracker={tracker} now={now} /> : null
  }
  return null
}

function daypart(date: Date): 'morning' | 'afternoon' | 'evening' | 'night' {
  const hour = date.getHours()
  if (hour < 6 || hour >= 21) return 'night'
  if (hour < 12) return 'morning'
  if (hour < 17) return 'afternoon'
  return 'evening'
}

function Greeting({ now }: { now: Date }) {
  const { state } = usePlanner()
  const countdown = daysUntil2027(now)
  const clock = now.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
  return (
    <section className={`card hero ${daypart(now)}`}>
      <Landscape />
      <div className="hero-top">
        <div>
          <div className="hero-date">{now.getDate()}</div>
          <div className="kicker" style={{ marginTop: 8 }}>{weekdayLong(now)}</div>
          <div className="muted">{monthLabel(now)} {now.getFullYear()}</div>
        </div>
        <div className="hero-meta">
          <div className="clock">{clock}</div>
          <div className="muted" style={{ marginTop: 4 }}>{state.settings.locationName}</div>
        </div>
      </div>
      <h2 className="hero-greeting">
        {greetingFor(now)}, {state.settings.name}.
      </h2>
      <div className="hero-chips">
        <span className="hero-chip"><Sunrise size={14} /> {sunsetLabel(now, state.settings.lat, state.settings.lon)}</span>
        <span className="hero-chip"><Sparkles size={14} /> {countdown.label}</span>
      </div>
    </section>
  )
}

function PlanCard({ now }: { now: Date }) {
  const { state, setState } = usePlanner()
  const [text, setText] = useState('')
  const today = toKey(now)
  const items = state.plan
    .filter((item) => item.date === today)
    .sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'))
  const done = items.filter((item) => item.done).length
  const groups = groupPlan(items, state.settings)
  const currentPart = daypartFor(minutesNow(now), state.settings)

  const add = () => {
    const line = text.trim()
    if (!line) return
    const parsed = parsePlanLine(line)
    setState((prev) => ({
      ...prev,
      plan: [...prev.plan, { id: uid(), date: today, time: parsed.time, title: parsed.title, done: false }],
    }))
    setText('')
  }

  return (
    <section className="card">
      <div className="card-h">
        <CardTitle icon={ListTodo}>Today's plan</CardTitle>
        <div className="muted">{done} of {items.length}</div>
      </div>
      <div className="stack">
        {DAYPARTS.map((part) => (
          <div className="daypart" key={part.id}>
            <div className="spread">
              <div className="kicker">{part.label}</div>
              {currentPart === part.id && <span className="now-pill">NOW</span>}
            </div>
            {groups[part.id].length === 0 && <div className="muted">Nothing here yet.</div>}
            {groups[part.id].map((item) => (
              <PlanRow key={item.id} item={item} />
            ))}
          </div>
        ))}
        {groups.anytime.length > 0 && (
          <div className="daypart">
            <div className="kicker">Anytime</div>
            {groups.anytime.map((item) => (
              <PlanRow key={item.id} item={item} />
            ))}
          </div>
        )}
      </div>
      <form
        className="row"
        style={{ marginTop: 10 }}
        onSubmit={(e) => {
          e.preventDefault()
          add()
        }}
      >
        <input
          className="field"
          value={text}
          placeholder="Add to today: lunch with Alex 1pm"
          onChange={(e) => setText(e.target.value)}
        />
        <button className="solid" type="submit"><Plus size={16} /> Add</button>
      </form>
    </section>
  )
}

function clock(value: string): number {
  const [h, m] = value.split(':').map(Number)
  return (h ?? 0) * 60 + (m ?? 0)
}

function PlanRow({ item }: { item: { id: string; title: string; time: string | null; done: boolean } }) {
  const { setState } = usePlanner()
  return (
    <div className={`item ${item.done ? 'done' : ''}`}>
      <button
        className={`check ${item.done ? 'on' : ''}`}
        onClick={() =>
          setState((prev) => ({
            ...prev,
            plan: prev.plan.map((row) => (row.id === item.id ? { ...row, done: !row.done } : row)),
          }))
        }
      >
        {item.done ? <Check size={14} strokeWidth={3} /> : ''}
      </button>
      <div style={{ flex: 1 }}>
        <div className="item-title">{item.title}</div>
        <div className="muted">{item.time ? minutesToLabel(clock(item.time)) : 'Anytime'}</div>
      </div>
      <button
        className="ghost"
        onClick={() => setState((prev) => ({ ...prev, plan: prev.plan.filter((row) => row.id !== item.id) }))}
      >
        <X size={16} />
      </button>
    </div>
  )
}

function ListCard() {
  const { state, setState } = usePlanner()
  const [text, setText] = useState('')
  const open = state.todos.filter((todo) => !todo.done).length
  const done = state.todos.filter((todo) => todo.done).length
  return (
    <section className="card">
      <div className="card-h">
        <CardTitle icon={Check}>The list</CardTitle>
        <div className="muted">{open} open • {done} done</div>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const title = text.trim()
          if (!title) return
          setState((prev) => ({ ...prev, todos: [{ id: uid(), title, done: false }, ...prev.todos] }))
          setText('')
        }}
      >
        <input className="field" value={text} placeholder="Add a thing to do..." onChange={(e) => setText(e.target.value)} />
      </form>
      <div className="stack" style={{ marginTop: 8 }}>
        {state.todos.map((todo) => (
          <div className={`item ${todo.done ? 'done' : ''}`} key={todo.id}>
            <button
              className={`check ${todo.done ? 'on' : ''}`}
              onClick={() =>
                setState((prev) => ({
                  ...prev,
                  todos: prev.todos.map((row) => (row.id === todo.id ? { ...row, done: !row.done } : row)),
                }))
              }
            >
              {todo.done ? <Check size={14} strokeWidth={3} /> : ''}
            </button>
            <span className="item-title" style={{ flex: 1 }}>{todo.title}</span>
            <button className="ghost" onClick={() => setState((prev) => ({ ...prev, todos: prev.todos.filter((row) => row.id !== todo.id) }))}><X size={16} /></button>
          </div>
        ))}
      </div>
    </section>
  )
}

function BrainCard({ now }: { now: Date }) {
  const { setState } = usePlanner()
  const [text, setText] = useState('')
  const [chips, setChips] = useState<ParsedChip[]>([])

  const parse = () => setChips(parseBrainDump(text, now))

  const addChip = (chip: ParsedChip) => {
    setState((prev) => applyChip(prev, chip, now))
    setChips((prev) => prev.filter((item) => item.id !== chip.id))
  }

  const saveAll = () => {
    setState((prev) => chips.reduce((acc, chip) => applyChip(acc, chip, now), prev))
    setChips([])
    setText('')
  }

  return (
    <section className="card">
      <div className="card-h">
        <CardTitle icon={Brain}>Clear your head</CardTitle>
      </div>
      <textarea
        className="area"
        value={text}
        placeholder={'dentist tmr 4pm\ngym every mon wed fri 9am'}
        onChange={(e) => setText(e.target.value)}
      />
      <div className="row" style={{ marginTop: 8 }}>
        <button className="ghost" onClick={parse}>Parse</button>
        <button className="solid" onClick={saveAll} disabled={chips.length === 0}>Save</button>
      </div>
      <div className="chips" style={{ marginTop: 10 }}>
        {chips.map((chip) => (
          <div className="chip" key={chip.id}>
            <span>{formatChip(chip)}</span>
            <button className="check on" onClick={() => addChip(chip)}><Plus size={14} /></button>
          </div>
        ))}
      </div>
    </section>
  )
}

function applyChip(state: PlannerState, chip: ParsedChip, now: Date): PlannerState {
  if (chip.kind === 'todo') {
    return { ...state, todos: [{ id: uid(), title: chip.title, done: false }, ...state.todos] }
  }
  if (chip.kind === 'recurring') {
    return {
      ...state,
      recurrences: [
        ...state.recurrences,
        {
          id: uid(),
          title: chip.title,
          days: chip.days ?? [],
          startMin: chip.startMin ?? 9 * 60,
          endMin: chip.endMin ?? 10 * 60,
        },
      ],
      plan: [
        ...state.plan,
        {
          id: uid(),
          date: toKey(now),
          time: chip.time ?? null,
          title: chip.title,
          done: false,
        },
      ],
    }
  }
  const date = chip.date ?? toKey(now)
  const next: PlannerState = {
    ...state,
    plan: [...state.plan, { id: uid(), date, time: chip.time ?? null, title: chip.title, done: false }],
  }
  if (chip.startMin != null) {
    next.blocks = [
      ...state.blocks,
      {
        id: uid(),
        title: chip.title,
        date,
        startMin: chip.startMin,
        endMin: chip.endMin ?? chip.startMin + 60,
        color: '#8B7CFF',
        kind: 'block',
      },
    ]
  }
  return next
}

function WaterCard({ now }: { now: Date }) {
  const { state, setState } = usePlanner()
  const key = toKey(now)
  const goal = Math.max(1, state.settings.waterGoal)
  const value = state.water[key] ?? 0
  const set = (n: number) =>
    setState((prev) => ({ ...prev, water: { ...prev.water, [key]: Math.max(0, Math.min(Math.max(1, prev.settings.waterGoal), n)) } }))
  return (
    <section className="card">
      <div className="card-h">
        <CardTitle icon={Droplets}>Water</CardTitle>
        <div className="ring-wrap">
          <Ring value={value} max={goal} />
          <span className="ring-label">{Math.round((value / goal) * 100)}%</span>
        </div>
      </div>
      <div className="glass-wrap">
        <div className="glass">
          <div className="liquid" style={{ height: `${(value / goal) * 100}%` }} />
        </div>
        <div className="metric-side">
          <div className="big">{value}<span className="muted" style={{ fontSize: 18 }}>/{goal}</span></div>
          <div className="segs" style={{ marginTop: 8 }}>
            {Array.from({ length: goal }, (_, i) => (
              <button key={i} className={`seg ${i < value ? 'on' : ''}`} onClick={() => set(i + 1 === value ? i : i + 1)} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

function SleepCard({ now }: { now: Date }) {
  const { state, setState } = usePlanner()
  const key = toKey(now)
  const value = state.sleep[key] ?? 0
  const days = lastNDays(now, 7)
  const max = Math.max(state.settings.sleepGoal, ...days.map((day) => state.sleep[day] ?? 0), 1)
  const bump = (delta: number) =>
    setState((prev) => {
      const current = prev.sleep[key] ?? 0
      return { ...prev, sleep: { ...prev.sleep, [key]: Math.max(0, Math.min(16, current + delta)) } }
    })
  return (
    <section className="card">
      <div className="card-h">
        <CardTitle icon={Moon}>Sleep</CardTitle>
        <div className="muted">goal {state.settings.sleepGoal}h</div>
      </div>
      <div className="spread">
        <div className="big">{value.toFixed(1)}<span className="muted" style={{ fontSize: 18 }}> h</span></div>
        <div className="row">
          <button className="icon-btn" onClick={() => bump(-0.5)} aria-label="Decrease sleep"><Minus size={16} /></button>
          <button className="icon-btn" onClick={() => bump(0.5)} aria-label="Increase sleep"><Plus size={16} /></button>
        </div>
      </div>
      <div className="bars" style={{ marginTop: 10 }}>
        {days.map((day) => (
          <div
            key={day}
            className={`bar ${day === key ? 'today' : ''}`}
            style={{ height: `${Math.max(8, ((state.sleep[day] ?? 0) / max) * 100)}%` }}
            title={day}
          />
        ))}
      </div>
    </section>
  )
}

function HabitsCard({ now }: { now: Date }) {
  const { state, setState } = usePlanner()
  const today = toKey(now)
  const days = lastNDays(now, 7)
  const done = habitDoneCount(state, today)
  const complete = state.habits.length > 0 && done === state.habits.length
  const previous = useRef(done)
  const [burst, setBurst] = useState(false)

  useEffect(() => {
    if (complete && previous.current < done) {
      setBurst(true)
      const id = window.setTimeout(() => setBurst(false), 1500)
      previous.current = done
      return () => window.clearTimeout(id)
    }
    previous.current = done
  }, [complete, done])

  return (
    <section className={`card ${complete ? 'celebrate' : ''}`}>
      {burst && <Confetti />}
      <div className="card-h">
        <CardTitle icon={Repeat}>Habits</CardTitle>
        <div className="row">
          <div className="muted">{done}/{state.habits.length} today</div>
          <div className="ring-wrap">
            <Ring value={done} max={Math.max(1, state.habits.length)} tone="accent" size={46} />
          </div>
        </div>
      </div>
      <div className="habit-tiles">
        {state.habits.map((habit, index) => {
          const on = Boolean(state.habitLogs[today]?.[habit.id])
          return (
            <button
              key={habit.id}
              className={`habit-tile tint-${index % 5} ${on ? 'on' : ''}`}
              onClick={() =>
                setState((prev) => {
                  const log = { ...(prev.habitLogs[today] ?? {}) }
                  log[habit.id] = !log[habit.id]
                  return { ...prev, habitLogs: { ...prev.habitLogs, [today]: log } }
                })
              }
            >
              <span className="habit-tile-top">
                <span className={`check ${on ? 'on' : ''}`}>{on ? <Check size={14} strokeWidth={3} /> : ''}</span>
                <Sprout grown={on} />
              </span>
              <span className="habit-tile-name">{habit.name}</span>
              <span className="dots">
                {days.map((day) => (
                  <span key={day} className={`dot ${state.habitLogs[day]?.[habit.id] ? 'on' : ''} ${day === today ? 'today' : ''}`} />
                ))}
              </span>
            </button>
          )
        })}
      </div>
    </section>
  )
}

function GoalsCard({ now }: { now: Date }) {
  const { state } = usePlanner()
  const elapsed = yearElapsed(now)
  const average = averagePercent(state.goals)
  const pace = paceFor(average, elapsed)
  const areas = areaProgress(state)
  return (
    <section className="card">
      <div className="card-h">
        <CardTitle icon={Target}>Goals of the year</CardTitle>
        <span className={`pace ${pace}`}>{Math.round(average)}%</span>
      </div>
      <div className="muted" style={{ marginBottom: 8 }}>{Math.round(elapsed * 100)}% of 2027 passed</div>
      <div className="area-goal-list">
        {areas.map((row) => (
          <div className="area-goal" key={row.area.id}>
            <div className="spread">
              <span>{row.area.name}</span>
              <span className="muted">{Math.round(row.percent)}% · {row.count} goal{row.count === 1 ? '' : 's'}</span>
            </div>
            <div className="goal-bar"><span style={{ width: `${row.percent}%` }} /></div>
          </div>
        ))}
      </div>
    </section>
  )
}

function VisionCard() {
  const { state, setState } = usePlanner()
  const accent = state.visionAccent.trim()
  const parts = accent && state.vision.toLowerCase().includes(accent.toLowerCase())
    ? splitAccent(state.vision, accent)
    : [state.vision]
  return (
    <section className="card vision-card">
      <CardTitle icon={Sparkles}>Vision</CardTitle>
      <p className="vision-line">
        {parts.length === 3 ? (
          <>
            {parts[0]}
            <em>{parts[1]}</em>
            {parts[2]}
          </>
        ) : state.vision}
      </p>
      <input
        className="field"
        aria-label="Vision text"
        value={state.vision}
        onChange={(e) => setState((prev) => ({ ...prev, vision: e.target.value }))}
      />
      <input
        className="field"
        style={{ marginTop: 8 }}
        aria-label="Italic accent word"
        placeholder="Italic word"
        value={state.visionAccent}
        onChange={(e) => setState((prev) => ({ ...prev, visionAccent: e.target.value }))}
      />
    </section>
  )
}

function splitAccent(text: string, accent: string): string[] {
  const index = text.toLowerCase().indexOf(accent.toLowerCase())
  if (index < 0) return [text]
  return [text.slice(0, index), text.slice(index, index + accent.length), text.slice(index + accent.length)]
}

function NumbersCard() {
  const { state } = usePlanner()
  const numbers = yearNumbers(state)
  const tiles = [
    { label: 'Tasks done', value: String(numbers.tasksDone) },
    { label: 'Goals reached', value: String(numbers.goalsReached) },
    { label: 'Money saved', value: `₹${numbers.moneySaved.toLocaleString('en-IN')}` },
    { label: 'Books read', value: String(numbers.booksRead) },
  ]
  return (
    <section className="card">
      <CardTitle icon={Target}>2027 in numbers</CardTitle>
      <div className="number-grid">
        {tiles.map((tile) => (
          <div className="number-tile" key={tile.label}>
            <div className="stat-value">{tile.value}</div>
            <div className="muted">{tile.label}</div>
          </div>
        ))}
      </div>
    </section>
  )
}

function EnergyCard({ now }: { now: Date }) {
  const { state, setState } = usePlanner()
  const key = toKey(now)
  const value = state.energy[key] ?? 50
  const note = state.energyNotes[key] ?? energyMessage(value)
  const days = lastNDays(now, 7)
  return (
    <section className="card">
      <div className="card-h">
        <CardTitle icon={Sparkles}>Energy</CardTitle>
        <div className="muted">{value}%</div>
      </div>
      <input
        className="slider"
        type="range"
        min={0}
        max={100}
        value={value}
        aria-label="Energy check-in"
        onChange={(e) => {
          const next = Number(e.target.value)
          setState((prev) => ({
            ...prev,
            energy: { ...prev.energy, [key]: next },
            energyNotes: { ...prev.energyNotes, [key]: prev.energyNotes[key] || energyMessage(next) },
          }))
        }}
      />
      <input
        className="field"
        style={{ marginTop: 8 }}
        aria-label="Energy message"
        value={note}
        onChange={(e) => setState((prev) => ({ ...prev, energyNotes: { ...prev.energyNotes, [key]: e.target.value } }))}
      />
      <div className="bars" style={{ marginTop: 10 }}>
        {days.map((day) => (
          <div
            key={day}
            className={`bar ${day === key ? 'today' : ''}`}
            style={{ height: `${Math.max(8, state.energy[day] ?? 0)}%` }}
            title={`${day}: ${state.energy[day] ?? 0}%`}
          />
        ))}
      </div>
    </section>
  )
}

function Landscape() {
  return (
    <svg className="hero-scene" viewBox="0 0 640 220" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
      <circle className="scene-orb" cx="520" cy="48" r="22" />
      <path className="scene-hill back" d="M0 128 C 90 96, 170 150, 260 118 C 360 82, 450 140, 640 108 L 640 220 L 0 220 Z" />
      <path className="scene-hill front" d="M0 162 C 120 138, 210 178, 330 150 C 450 122, 530 168, 640 146 L 640 220 L 0 220 Z" />
      <g className="scene-bloom">
        <circle cx="78" cy="168" r="5" />
        <circle cx="148" cy="176" r="4" />
        <circle cx="402" cy="170" r="5" />
        <circle cx="468" cy="178" r="4" />
      </g>
    </svg>
  )
}

function Sprout({ grown }: { grown: boolean }) {
  return (
    <svg className={`sprout ${grown ? 'grown' : ''}`} viewBox="0 0 28 28" aria-hidden="true">
      <path d="M14 24 V14" />
      <path d="M14 16 C 8 16, 6 10, 8 7 C 13 9, 14 13, 14 16" />
      <path d="M14 15 C 20 14, 23 9, 21 6 C 16 8, 14 12, 14 15" />
    </svg>
  )
}

function Confetti() {
  const bits = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        left: `${6 + ((i * 17) % 88)}%`,
        delay: `${(i % 6) * 40}ms`,
        color: ['#E4C15A', '#7EB6FF', '#9B8CFF', '#F7F4EE'][i % 4],
        dx: `${(i % 2 === 0 ? -1 : 1) * (12 + (i % 5) * 8)}px`,
      })),
    [],
  )
  return (
    <div className="confetti" aria-hidden="true">
      {bits.map((bit) => (
        <i
          key={bit.id}
          style={{ left: bit.left, background: bit.color, animationDelay: bit.delay, ['--dx' as string]: bit.dx }}
        />
      ))}
    </div>
  )
}

function CalendarCard({ now }: { now: Date }) {
  const [cursor, setCursor] = useState(new Date(now.getFullYear(), now.getMonth(), 1))
  const cells = monthMatrix(cursor.getFullYear(), cursor.getMonth())
  const today = toKey(now)
  return (
    <section className="card">
      <div className="card-h">
        <button className="icon-btn" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() - 1, 1))} aria-label="Previous month">
          <ChevronLeft size={16} />
        </button>
        <CardTitle icon={CalendarDays}>{cursor.toLocaleString('en', { month: 'long' })} {cursor.getFullYear()}</CardTitle>
        <button className="icon-btn" onClick={() => setCursor(new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1))} aria-label="Next month">
          <ChevronRight size={16} />
        </button>
      </div>
      <div className="cal-grid muted" style={{ marginBottom: 6 }}>
        {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <div key={i}>{d}</div>)}
      </div>
      <div className="cal-grid">
        {cells.map((date, i) => (
          <button key={i} className={`cal-day ${date && toKey(date) === today ? 'today' : ''} ${date ? '' : 'mute'}`}>
            {date ? date.getDate() : ''}
          </button>
        ))}
      </div>
    </section>
  )
}

function ReadingCard({ now }: { now: Date }) {
  const { state, setState } = usePlanner()
  const [title, setTitle] = useState('')
  const [total, setTotal] = useState('300')
  const [goal, setGoal] = useState(String(state.settings.readingDailyGoal))
  const book = state.book
  const today = toKey(now)

  if (!book) {
    return (
      <section className="card">
        <div className="card-h"><CardTitle icon={BookOpen}>Reading</CardTitle></div>
        <div className="muted" style={{ marginBottom: 8 }}>No book yet.</div>
        <div className="stack">
          <input className="field" placeholder="Book title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <input className="field" placeholder="Total pages" value={total} onChange={(e) => setTotal(e.target.value)} />
          <input className="field" placeholder="Daily page goal" value={goal} onChange={(e) => setGoal(e.target.value)} />
          <button
            className="solid"
            onClick={() => {
              if (!title.trim()) return
              setState((prev) => ({
                ...prev,
                book: {
                  title: title.trim(),
                  current: 0,
                  total: Math.max(1, Number(total) || 1),
                  dailyGoal: Math.max(1, Number(goal) || prev.settings.readingDailyGoal),
                  log: {},
                },
                settings: { ...prev.settings, readingDailyGoal: Math.max(1, Number(goal) || prev.settings.readingDailyGoal) },
              }))
            }}
          >
            Add a book
          </button>
        </div>
      </section>
    )
  }

  const bump = (delta: number) =>
    setState((prev) => {
      if (!prev.book) return prev
      const current = Math.max(0, Math.min(prev.book.total, prev.book.current + delta))
      const change = current - prev.book.current
      const log = { ...prev.book.log, [today]: Math.max(0, (prev.book.log[today] ?? 0) + change) }
      return { ...prev, book: { ...prev.book, current, log } }
    })

  const left = Math.max(0, book.total - book.current)
  const todayPages = book.log[today] ?? 0
  return (
    <section className="card">
      <div className="card-h">
        <CardTitle icon={BookOpen}>Reading</CardTitle>
        <button className="ghost" onClick={() => setState((prev) => ({ ...prev, book: null }))}>Remove</button>
      </div>
      <div className="reading-row">
        <div className="ring-wrap">
          <Ring value={todayPages} max={Math.max(1, book.dailyGoal)} tone="accent" />
          <span className="ring-label">{todayPages}</span>
        </div>
        <div style={{ flex: 1 }}>
          <div className="book-pill">{book.title}</div>
          <div className="big" style={{ margin: '8px 0', fontSize: 32 }}>{book.current}<span className="muted" style={{ fontSize: 16 }}> / {book.total}</span></div>
        </div>
      </div>
      <div className="progress" style={{ marginTop: 10 }}><span style={{ width: `${(book.current / book.total) * 100}%` }} /></div>
      <div className="muted" style={{ margin: '8px 0' }}>{left} to go • {readingWeek(state, now)} this week</div>
      <div className="row">
        {[-5, -1, 1, 5].map((n) => (
          <button key={n} className="ghost" onClick={() => bump(n)}>{n > 0 ? `+${n}` : n}</button>
        ))}
      </div>
    </section>
  )
}

function JournalCard({ now }: { now: Date }) {
  const { state, setState } = usePlanner()
  const today = toKey(now)
  const existing = state.journal.find((entry) => entry.date === today)?.text ?? ''
  const [text, setText] = useState(existing)
  return (
    <section className="card">
      <div className="card-h"><CardTitle icon={PenLine}>One line a day</CardTitle></div>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const line = text.trim()
          if (!line) return
          setState((prev) => ({
            ...prev,
            journal: [{ date: today, text: line }, ...prev.journal.filter((entry) => entry.date !== today)],
          }))
        }}
      >
        <input className="field" value={text} placeholder="What is worth remembering about today?" onChange={(e) => setText(e.target.value)} />
      </form>
      <div className="stack" style={{ marginTop: 10 }}>
        {state.journal.slice(0, 6).map((entry) => (
          <div key={entry.date} className="muted">
            <strong className="accent">{entry.date.slice(8)}</strong> {entry.text}
          </div>
        ))}
      </div>
    </section>
  )
}

function StreaksCard({ now }: { now: Date }) {
  const { state, setState } = usePlanner()
  const today = toKey(now)
  return (
    <section className="card">
      <div className="card-h"><CardTitle icon={Flame}>Streaks</CardTitle></div>
      {state.streaks.map((streak) => {
        const stats = streakStats(state, streak, now)
        const mark = state.streakLogs[streak.id]?.[today]
        return (
          <div className="streak" key={streak.id}>
            <div>
              <div className="row">
                <Flame size={15} color="var(--accent)" />
                <strong>{stats.current}</strong>
                <span>{streak.name}</span>
              </div>
              <div className="muted">longest {stats.longest}</div>
            </div>
            <div className="row">
              <button
                className={`ghost ${mark === 'kept' ? 'solid' : ''}`}
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    streakLogs: {
                      ...prev.streakLogs,
                      [streak.id]: { ...(prev.streakLogs[streak.id] ?? {}), [today]: mark === 'kept' ? 'slipped' : 'kept' },
                    },
                  }))
                }
              >
                {mark === 'kept' ? 'Kept' : 'Mark today'}
              </button>
              <button
                className="ghost"
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    streakResetAt: { ...prev.streakResetAt, [streak.id]: today },
                    streakLogs: { ...prev.streakLogs, [streak.id]: {} },
                  }))
                }
              >
                Reset
              </button>
            </div>
          </div>
        )
      })}
    </section>
  )
}

function TrackerCard({ tracker, now }: { tracker: CustomTracker; now: Date }) {
  const { state, setState } = usePlanner()
  const today = toKey(now)
  const value = state.trackerLogs[today]?.[tracker.id] ?? 0
  const set = (n: number) =>
    setState((prev) => ({
      ...prev,
      trackerLogs: {
        ...prev.trackerLogs,
        [today]: { ...(prev.trackerLogs[today] ?? {}), [tracker.id]: Math.max(0, n) },
      },
    }))
  const bump = (delta: number) =>
    setState((prev) => {
      const current = prev.trackerLogs[today]?.[tracker.id] ?? 0
      return {
        ...prev,
        trackerLogs: {
          ...prev.trackerLogs,
          [today]: { ...(prev.trackerLogs[today] ?? {}), [tracker.id]: Math.max(0, current + delta) },
        },
      }
    })
  return (
    <section className="card">
      <div className="card-h">
        <CardTitle icon={Sparkles}>{tracker.name}</CardTitle>
        <div className="muted">{tracker.kind}</div>
      </div>
      {tracker.kind === 'check' ? (
        <button className={`check ${value ? 'on' : ''}`} style={{ width: 52, height: 52 }} onClick={() => set(value ? 0 : 1)}>
          {value ? <Check size={22} strokeWidth={3} /> : ''}
        </button>
      ) : (
        <div className="spread">
          <div className="row">
            {tracker.goal > 0 && (
              <div className="ring-wrap">
                <Ring value={value} max={tracker.goal} />
                <span className="ring-label">{Math.round(Math.min(100, (value / tracker.goal) * 100))}%</span>
              </div>
            )}
            <div className="big">
              {value}
              <span className="muted" style={{ fontSize: 16 }}> {tracker.unit}{tracker.goal ? ` / ${tracker.goal}` : ''}</span>
            </div>
          </div>
          <div className="row">
            <button className="icon-btn" onClick={() => bump(-tracker.step)}><Minus size={16} /></button>
            <button className="icon-btn" onClick={() => bump(tracker.step)}><Plus size={16} /></button>
          </div>
        </div>
      )}
    </section>
  )
}
