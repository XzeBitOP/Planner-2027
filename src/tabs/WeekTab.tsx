import { useEffect, useMemo, useRef, useState } from 'react'
import { CalendarRange, ChevronLeft, ChevronRight, Moon } from 'lucide-react'
import { usePlanner } from '../store'
import { CardTitle } from '../ui'
import { addDays, clockToMinutes, fromKey, minutesToClock, minutesToLabel, startOfWeek, toKey, weekNumber, weekdayShort } from '../lib/dates'
import { BLOCK_COLORS } from '../lib/defaults'
import { blocksForDay, weekDates, weekSummary } from '../lib/stats'
import { uid } from '../lib/ids'
import type { WeekBlock } from '../types'

const HOUR = 48

type Draft = {
  id?: string
  title: string
  date: string
  start: string
  end: string
  kind: 'block' | 'night'
}

export function WeekTab() {
  const { state, setState } = usePlanner()
  const [anchor, setAnchor] = useState(() => new Date())
  const days = weekDates(anchor)
  const summary = weekSummary(state, anchor)
  const scroller = useRef<HTMLDivElement>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  useEffect(() => {
    const board = scroller.current
    if (!board) return
    const jump = () => {
      board.scrollTop = 17 * HOUR
    }
    jump()
    const id = window.setTimeout(jump, 50)
    return () => window.clearTimeout(id)
  }, [])

  const openNew = (date: string, startMin: number, night = false) => {
    setDraft({
      title: night ? 'Night shift' : 'New block',
      date,
      start: minutesToClock(night ? 21 * 60 : startMin),
      end: minutesToClock(night ? 7 * 60 : startMin + 60),
      kind: night ? 'night' : 'block',
    })
  }

  const saveDraft = () => {
    if (!draft) return
    const startMin = clockToMinutes(draft.start)
    let endMin = clockToMinutes(draft.end)
    if (draft.kind === 'night' && endMin <= startMin) endMin += 1440
    if (draft.kind !== 'night' && endMin <= startMin) endMin = startMin + 60
    setState((prev) => {
      if (draft.id && !draft.id.startsWith('rec:')) {
        return {
          ...prev,
          blocks: prev.blocks.map((block) =>
            block.id === draft.id
              ? { ...block, title: draft.title, date: draft.date, startMin, endMin: draft.kind === 'night' && endMin < 1440 && endMin <= startMin ? endMin + 1440 : endMin, kind: draft.kind }
              : block,
          ),
        }
      }
      const block: WeekBlock = {
        id: uid(),
        title: draft.title || 'Block',
        date: draft.date,
        startMin,
        endMin: draft.kind === 'night' && clockToMinutes(draft.end) <= startMin ? clockToMinutes(draft.end) + 1440 : endMin,
        color: BLOCK_COLORS[prev.blocks.length % BLOCK_COLORS.length] ?? '#8B7CFF',
        kind: draft.kind,
      }
      return { ...prev, blocks: [...prev.blocks, block] }
    })
    setDraft(null)
  }

  return (
    <div className="panel week-layout">
      <section className="card">
        <div className="card-h">
          <CardTitle icon={CalendarRange}>Week {weekNumber(anchor)} in numbers</CardTitle>
          <div className="row">
            <button className="ghost" onClick={() => setAnchor(addDays(startOfWeek(anchor), -7))}><ChevronLeft size={16} /> Prev</button>
            <button className="ghost" onClick={() => setAnchor(new Date())}>This week</button>
            <button className="ghost" onClick={() => setAnchor(addDays(startOfWeek(anchor), 7))}>Next <ChevronRight size={16} /></button>
            <button className="solid" onClick={() => openNew(toKey(new Date()), 21 * 60, true)}><Moon size={15} /> Night shift</button>
          </div>
        </div>
        <div className="stats">
          <div className="stat"><div className="muted">Habits done</div><div className="stat-value">{summary.habitsDone}</div></div>
          <div className="stat"><div className="muted">Water avg</div><div className="stat-value">{summary.waterAvg.toFixed(1)}</div></div>
          <div className="stat"><div className="muted">Sleep avg</div><div className="stat-value">{summary.sleepAvg.toFixed(1)}h</div></div>
          <div className="stat"><div className="muted">Tasks done</div><div className="stat-value">{summary.tasksDone}</div></div>
        </div>
      </section>

      <div className="week-board" ref={scroller}>
        <div className="week-head">
          <div />
          {days.map((day) => {
            const date = fromKey(day)
            return (
              <div key={day} className={toKey(new Date()) === day ? 'is-today' : ''}>
                <div>{weekdayShort(date)}</div>
                <strong style={{ color: toKey(new Date()) === day ? 'var(--accent)' : 'var(--text)' }}>{date.getDate()}</strong>
              </div>
            )
          })}
        </div>
        <div className="week-body">
          <div>
            {Array.from({ length: 24 }, (_, hour) => (
              <div className="hour-label" key={hour} style={{ height: HOUR }}>{String(hour).padStart(2, '0')}:00</div>
            ))}
          </div>
          {days.map((day) => (
            <DayColumn
              key={day}
              day={day}
              blocks={blocksForDay(state, day)}
              onCreate={(min) => openNew(day, min)}
              onEdit={(block) => {
                if (block.id.startsWith('rec:') || block.id.endsWith(':cont')) return
                setDraft({
                  id: block.id,
                  title: block.title,
                  date: block.date,
                  start: minutesToClock(block.startMin),
                  end: minutesToClock(block.endMin),
                  kind: block.kind,
                })
              }}
              onDrop={(id, startMin) => {
                setState((prev) => ({
                  ...prev,
                  blocks: prev.blocks.map((block) => {
                    if (block.id !== id) return block
                    const duration = Math.max(30, (block.endMin > block.startMin ? block.endMin : block.endMin + 1440) - block.startMin)
                    return { ...block, date: day, startMin, endMin: block.kind === 'night' ? startMin + duration : Math.min(1440, startMin + duration) }
                  }),
                }))
              }}
            />
          ))}
        </div>
      </div>

      {draft && (
        <div className="modal-back" onClick={() => setDraft(null)}>
          <div className="card modal" onClick={(e) => e.stopPropagation()}>
            <div className="card-h"><div className="kicker">{draft.id ? 'Edit block' : 'New block'}</div></div>
            <div className="stack">
              <input className="field" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              <input className="field" type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} />
              <div className="row">
                <input className="field" type="time" value={draft.start} onChange={(e) => setDraft({ ...draft, start: e.target.value })} />
                <input className="field" type="time" value={draft.end} onChange={(e) => setDraft({ ...draft, end: e.target.value })} />
              </div>
              <label className="row">
                <input type="checkbox" checked={draft.kind === 'night'} onChange={(e) => setDraft({ ...draft, kind: e.target.checked ? 'night' : 'block' })} />
                Night shift / overnight
              </label>
              <div className="row">
                <button className="solid" onClick={saveDraft}>Save</button>
                {draft.id && (
                  <button
                    className="ghost danger"
                    onClick={() => {
                      setState((prev) => ({ ...prev, blocks: prev.blocks.filter((block) => block.id !== draft.id) }))
                      setDraft(null)
                    }}
                  >
                    Delete
                  </button>
                )}
                <button className="ghost" onClick={() => setDraft(null)}>Cancel</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function DayColumn({
  day,
  blocks,
  onCreate,
  onEdit,
  onDrop,
}: {
  day: string
  blocks: WeekBlock[]
  onCreate: (min: number) => void
  onEdit: (block: WeekBlock) => void
  onDrop: (id: string, startMin: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const drag = useRef<{ id: string; grab: number } | null>(null)

  const visual = useMemo(() => {
    return blocks.flatMap((block) => {
      const overnight = block.endMin <= block.startMin || block.endMin > 1440
      if (block.id.endsWith(':cont')) {
        const originalEnd = block.endMin > 1440 ? block.endMin - 1440 : block.endMin
        return [{ block, top: 0, height: Math.max(24, (originalEnd / 60) * HOUR) }]
      }
      if (overnight && block.date === day) {
        return [{ block, top: (block.startMin / 60) * HOUR, height: Math.max(24, ((1440 - block.startMin) / 60) * HOUR) }]
      }
      const end = block.endMin > 1440 ? 1440 : block.endMin
      return [{ block, top: (block.startMin / 60) * HOUR, height: Math.max(24, ((end - block.startMin) / 60) * HOUR) }]
    })
  }, [blocks, day])

  return (
    <div
      className={`day-col ${day === toKey(new Date()) ? 'is-today' : ''}`}
      ref={ref}
      onClick={(event) => {
        if ((event.target as HTMLElement).closest('.block')) return
        const rect = ref.current?.getBoundingClientRect()
        if (!rect) return
        const min = Math.round(((event.clientY - rect.top) / HOUR) * 60 / 15) * 15
        onCreate(Math.max(0, Math.min(23 * 60, min)))
      }}
      onPointerMove={(event) => {
        if (!drag.current || !ref.current) return
        const rect = ref.current.getBoundingClientRect()
        const min = Math.round(((event.clientY - rect.top - drag.current.grab) / HOUR) * 60 / 15) * 15
        const el = ref.current.querySelector(`[data-id="${drag.current.id}"]`) as HTMLElement | null
        if (el) el.style.top = `${(Math.max(0, min) / 60) * HOUR}px`
      }}
      onPointerUp={(event) => {
        if (!drag.current || !ref.current) return
        const rect = ref.current.getBoundingClientRect()
        const min = Math.round(((event.clientY - rect.top - drag.current.grab) / HOUR) * 60 / 15) * 15
        onDrop(drag.current.id.replace(':cont', ''), Math.max(0, Math.min(23 * 60 + 45, min)))
        drag.current = null
      }}
    >
      {visual.map(({ block, top, height }) => (
        <div
          key={block.id}
          data-id={block.id}
          className={`block ${block.kind === 'night' ? 'night' : ''}`}
          style={{ top, height, background: block.kind === 'night' ? undefined : block.color }}
          onPointerDown={(event) => {
            event.stopPropagation()
            const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
            drag.current = { id: block.id, grab: event.clientY - rect.top }
            ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
          }}
          onClick={(event) => {
            event.stopPropagation()
            onEdit(block)
          }}
        >
          <strong>{block.title}</strong>
          <div>{minutesToLabel(block.startMin)} – {minutesToLabel(block.endMin)}</div>
        </div>
      ))}
    </div>
  )
}
