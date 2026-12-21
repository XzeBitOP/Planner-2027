import { useState } from 'react'
import { Minus, Pencil, Plus, Target, Trash2 } from 'lucide-react'
import { usePlanner } from '../store'
import { uid } from '../lib/ids'
import {
  averagePercent,
  clamp,
  formatGoalValue,
  goalCaption,
  goalPercent,
  goalStep,
  paceFor,
  yearElapsed,
} from '../lib/goals'
import { CardTitle, Ring } from '../ui'
import type { GoalKind, YearGoal } from '../types'

type Draft = {
  id: string | null
  title: string
  areaId: string
  kind: GoalKind
  unit: string
  target: string
  current: string
  deadline: string
  milestones: string
}

const emptyDraft = (areaId: string): Draft => ({
  id: null,
  title: '',
  areaId,
  kind: 'numeric',
  unit: '',
  target: '1',
  current: '0',
  deadline: '',
  milestones: '',
})

export function GoalsPanel({ now }: { now: Date }) {
  const { state, setState } = usePlanner()
  const [draft, setDraft] = useState<Draft | null>(null)
  const [areaName, setAreaName] = useState('')
  const elapsed = yearElapsed(now)
  const average = averagePercent(state.goals)
  const overallPace = paceFor(average, elapsed)

  const labelForArea = (id: string) => state.goalAreas.find((area) => area.id === id)?.name ?? 'Life area'

  const openNew = () => setDraft(emptyDraft(state.goalAreas[0]?.id ?? ''))
  const openEdit = (goal: YearGoal) =>
    setDraft({
      id: goal.id,
      title: goal.title,
      areaId: goal.areaId,
      kind: goal.kind,
      unit: goal.unit,
      target: String(goal.target),
      current: String(goal.current),
      deadline: goal.deadline ?? '',
      milestones: goal.milestones.map((item) => item.title).join('\n'),
    })

  const saveDraft = () => {
    if (!draft || !draft.title.trim()) return
    const milestones = draft.milestones
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
    setState((prev) => {
      const previous = prev.goals.find((goal) => goal.id === draft.id)
      const nextGoal: YearGoal = {
        id: draft.id ?? uid(),
        title: draft.title.trim(),
        areaId: draft.areaId || prev.goalAreas[0]?.id || '',
        kind: draft.kind,
        unit: draft.kind === 'numeric' ? draft.unit.trim() : draft.kind === 'percent' ? '%' : '',
        target: draft.kind === 'numeric' ? Math.max(0, Number(draft.target) || 0) : draft.kind === 'percent' ? 100 : milestones.length,
        current: draft.kind === 'milestones' ? 0 : Math.max(0, Number(draft.current) || 0),
        deadline: draft.deadline || null,
        milestones:
          draft.kind === 'milestones'
            ? milestones.map((title) => {
                const existing = previous?.milestones.find((item) => item.title === title)
                return existing ?? { id: uid(), title, done: false }
              })
            : [],
      }
      if (nextGoal.kind === 'percent') nextGoal.current = clamp(nextGoal.current, 0, 100)
      const goals = draft.id ? prev.goals.map((goal) => (goal.id === draft.id ? nextGoal : goal)) : [...prev.goals, nextGoal]
      return { ...prev, goals }
    })
    setDraft(null)
  }

  const bump = (id: string, direction: number) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) => {
        if (goal.id !== id || goal.kind === 'milestones') return goal
        const step = goalStep(goal)
        const max = goal.kind === 'percent' ? 100 : Number.POSITIVE_INFINITY
        return { ...goal, current: clamp(goal.current + direction * step, 0, max) }
      }),
    }))
  }

  const setCurrent = (id: string, value: number) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((goal) => {
        if (goal.id !== id || goal.kind === 'milestones') return goal
        const max = goal.kind === 'percent' ? 100 : Number.POSITIVE_INFINITY
        return { ...goal, current: clamp(value, 0, max) }
      }),
    }))
  }

  return (
    <div className="panel goals-view">
      <section className="card goals-summary">
        <div className="goals-summary-main">
          <div className="ring-wrap goals-ring">
            <Ring value={average} max={100} size={92} tone="accent" />
            <span className="ring-label">{Math.round(average)}%</span>
          </div>
          <div>
            <CardTitle icon={Target}>2027 goals</CardTitle>
            <h2 className="goals-heading">Where the year is headed</h2>
            <p className="muted">
              Average progress across {state.goals.length} goal{state.goals.length === 1 ? '' : 's'}. {Math.round(elapsed * 100)}% of 2027 has passed.
            </p>
            <span className={`pace ${overallPace}`}>{overallPace === 'on-track' ? 'On track' : 'Behind'}</span>
          </div>
        </div>
        <div className="year-track" aria-hidden="true">
          <span style={{ width: `${elapsed * 100}%` }} />
        </div>
        <div className="row" style={{ marginTop: 12, flexWrap: 'wrap' }}>
          <button className="solid" onClick={openNew}><Plus size={16} /> Add goal</button>
          <input
            className="field"
            style={{ maxWidth: 220 }}
            placeholder="New life area"
            value={areaName}
            onChange={(e) => setAreaName(e.target.value)}
          />
          <button
            className="ghost"
            onClick={() => {
              const name = areaName.trim()
              if (!name) return
              setState((prev) => ({ ...prev, goalAreas: [...prev.goalAreas, { id: uid(), name }] }))
              setAreaName('')
            }}
          >
            Add area
          </button>
        </div>
      </section>

      {state.goals.length === 0 && (
        <section className="card">
          <p className="muted">No yearly goals yet. Add one with a number, a checklist, or a percent.</p>
        </section>
      )}

      {state.goals.length > 0 && (
            <div className="goal-grid">
              {state.goals.map((goal) => {
                const percent = goalPercent(goal)
                const pace = paceFor(percent, elapsed)
                return (
                  <article className="card goal-card" key={goal.id}>
                    <div className="spread">
                      <div>
                        <div className="kicker">{labelForArea(goal.areaId)}</div>
                        <div className="goal-title">{goal.title}</div>
                        <div className="muted">{goalCaption(goal)}</div>
                      </div>
                      <div className="ring-wrap">
                        <Ring value={percent} max={100} size={64} tone={pace === 'behind' ? 'blue' : 'accent'} />
                        <span className="ring-label">{Math.round(percent)}%</span>
                      </div>
                    </div>
                    <div className="goal-bar"><span style={{ width: `${percent}%` }} /></div>
                    <div className="spread" style={{ marginTop: 8 }}>
                      <span className={`pace ${pace}`}>{pace === 'on-track' ? 'On track' : 'Behind'}</span>
                      {goal.deadline && <span className="muted">Due {goal.deadline}</span>}
                    </div>
                    {goal.kind !== 'milestones' && (
                      <div className="goal-stepper">
                        <button className="icon-btn" aria-label={`Decrease ${goal.title}`} onClick={() => bump(goal.id, -1)}><Minus size={16} /></button>
                        <input
                          className="field"
                          inputMode="decimal"
                          aria-label={`${goal.title} current value`}
                          value={goal.current}
                          onChange={(e) => setCurrent(goal.id, Number(e.target.value) || 0)}
                        />
                        <button className="icon-btn" aria-label={`Increase ${goal.title}`} onClick={() => bump(goal.id, 1)}><Plus size={16} /></button>
                      </div>
                    )}
                    {goal.kind === 'milestones' && (
                      <div className="milestone-list">
                        {goal.milestones.map((item) => (
                          <button
                            key={item.id}
                            className={`milestone ${item.done ? 'on' : ''}`}
                            onClick={() =>
                              setState((prev) => ({
                                ...prev,
                                goals: prev.goals.map((entry) =>
                                  entry.id !== goal.id
                                    ? entry
                                    : {
                                        ...entry,
                                        milestones: entry.milestones.map((milestone) =>
                                          milestone.id === item.id ? { ...milestone, done: !milestone.done } : milestone,
                                        ),
                                      },
                                ),
                              }))
                            }
                          >
                            {item.title}
                          </button>
                        ))}
                      </div>
                    )}
                    <div className="row" style={{ marginTop: 10 }}>
                      <button className="ghost" onClick={() => openEdit(goal)}><Pencil size={14} /> Edit</button>
                      <button
                        className="ghost danger"
                        onClick={() => setState((prev) => ({ ...prev, goals: prev.goals.filter((entry) => entry.id !== goal.id) }))}
                      >
                        <Trash2 size={14} /> Delete
                      </button>
                    </div>
                  </article>
                )
              })}
            </div>
      )}

      {draft && (
        <div className="modal-back" onClick={() => setDraft(null)}>
          <div className="card modal goal-modal" onClick={(e) => e.stopPropagation()}>
            <div className="kicker" style={{ marginBottom: 8 }}>{draft.id ? 'Edit goal' : 'Add goal'}</div>
            <div className="stack">
              <input className="field" placeholder="Goal title" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
              <select className="field" value={draft.areaId} onChange={(e) => setDraft({ ...draft, areaId: e.target.value })}>
                {state.goalAreas.map((area) => (
                  <option key={area.id} value={area.id}>{area.name}</option>
                ))}
              </select>
              <div className="row">
                {(['numeric', 'milestones', 'percent'] as GoalKind[]).map((kind) => (
                  <button key={kind} className={`tab ${draft.kind === kind ? 'active' : ''}`} onClick={() => setDraft({ ...draft, kind })}>
                    {kind === 'numeric' ? 'Number' : kind === 'milestones' ? 'Milestones' : 'Percent'}
                  </button>
                ))}
              </div>
              {draft.kind === 'numeric' && (
                <div className="goal-form-row">
                  <input className="field" inputMode="decimal" placeholder="Target" value={draft.target} onChange={(e) => setDraft({ ...draft, target: e.target.value })} />
                  <input className="field" placeholder="Unit, like books" value={draft.unit} onChange={(e) => setDraft({ ...draft, unit: e.target.value })} />
                  <input className="field" inputMode="decimal" placeholder="Current" value={draft.current} onChange={(e) => setDraft({ ...draft, current: e.target.value })} />
                </div>
              )}
              {draft.kind === 'percent' && (
                <input className="field" inputMode="decimal" placeholder="Current percent" value={draft.current} onChange={(e) => setDraft({ ...draft, current: e.target.value })} />
              )}
              {draft.kind === 'milestones' && (
                <textarea className="area" placeholder="One milestone per line" value={draft.milestones} onChange={(e) => setDraft({ ...draft, milestones: e.target.value })} />
              )}
              <label className="stack">
                Deadline
                <input className="field" type="date" value={draft.deadline} onChange={(e) => setDraft({ ...draft, deadline: e.target.value })} />
              </label>
              {draft.kind === 'numeric' && draft.unit.includes('₹') && (
                <div className="muted">Shows as {formatGoalValue(Number(draft.current) || 0, draft.unit)}</div>
              )}
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="solid" onClick={saveDraft}>Save goal</button>
              <button className="ghost" onClick={() => setDraft(null)}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
