import { useMemo, useState } from 'react'
import { Orbit, Plus, Target, Undo2 } from 'lucide-react'
import { usePlanner } from '../store'
import { uid } from '../lib/ids'
import type { MindNode } from '../types'
import { GoalsPanel } from './GoalsPanel'

export function FocusTab() {
  const { state, setState } = usePlanner()
  const root = state.mind.find((node) => node.parentId === null)
  const [view, setView] = useState<'map' | 'goals'>('goals')
  const [focusId, setFocusId] = useState(root?.id ?? 'root')
  const [editing, setEditing] = useState<string | null>(null)
  const focus = state.mind.find((node) => node.id === focusId) ?? root
  const children = state.mind.filter((node) => node.parentId === focus?.id)

  const layout = useMemo(() => {
    const cx = 500
    const cy = 320
    const radius = children.length > 6 ? 230 : 200
    return children.map((child, index) => {
      const angle = (-Math.PI / 2) + (index / Math.max(children.length, 1)) * Math.PI * 2
      return {
        child,
        x: cx + Math.cos(angle) * radius,
        y: cy + Math.sin(angle) * radius,
      }
    })
  }, [children])

  const rename = (id: string, title: string) => {
    setState((prev) => ({ ...prev, mind: prev.mind.map((node) => (node.id === id ? { ...node, title } : node)) }))
  }

  const addChild = () => {
    if (!focus) return
    const title = 'New goal'
    setState((prev) => ({ ...prev, mind: [...prev.mind, { id: uid(), title, parentId: focus.id }] }))
  }

  const remove = (id: string) => {
    if (!root || id === root.id) return
    const ids = collect(state.mind, id)
    setState((prev) => ({ ...prev, mind: prev.mind.filter((node) => !ids.has(node.id)) }))
    if (ids.has(focusId)) setFocusId(root.id)
  }

  if (!focus || !root) return null

  return (
    <div className="focus-shell">
      <div className="focus-switch">
        <button className={`tab ${view === 'goals' ? 'active' : ''}`} onClick={() => setView('goals')}><Target size={15} /> Goals</button>
        <button className={`tab ${view === 'map' ? 'active' : ''}`} onClick={() => setView('map')}><Orbit size={15} /> Focus map</button>
      </div>
      {view === 'goals' ? <GoalsPanel now={new Date()} /> : (
    <div className="panel mind">
      <svg viewBox="0 0 1000 640">
        <defs>
          <radialGradient id="mind-core" cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.95" />
            <stop offset="100%" stopColor="var(--accent)" stopOpacity="0.28" />
          </radialGradient>
          <radialGradient id="mind-node" cx="50%" cy="35%" r="70%">
            <stop offset="0%" stopColor="var(--text)" stopOpacity="0.12" />
            <stop offset="100%" stopColor="var(--card-2)" stopOpacity="0.9" />
          </radialGradient>
          <linearGradient id="mind-edge" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.85" />
            <stop offset="100%" stopColor="var(--blue)" stopOpacity="0.35" />
          </linearGradient>
          <filter id="mind-glow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="8" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>
        {layout.map(({ child, x, y }) => (
          <line
            key={`l-${child.id}`}
            x1="500"
            y1="320"
            x2={x}
            y2={y}
            stroke="url(#mind-edge)"
            strokeWidth="2"
            strokeDasharray="5 7"
          />
        ))}
        <g className="mind-node" onClick={() => setEditing(focus.id)}>
          <circle cx="500" cy="320" r="92" fill="var(--accent)" opacity="0.16" filter="url(#mind-glow)" />
          <circle cx="500" cy="320" r="78" fill="url(#mind-core)" stroke="var(--accent)" strokeWidth="1.5" />
          <text x="500" y="314" textAnchor="middle" fill="var(--text)" fontSize="13" fontWeight="700">
            {wrap(focus.title, 16)[0]}
          </text>
          <text x="500" y="332" textAnchor="middle" fill="var(--text)" fontSize="13" fontWeight="700">
            {wrap(focus.title, 16)[1] ?? ''}
          </text>
          <text x="500" y="352" textAnchor="middle" fill="var(--muted)" fontSize="11">tap to edit</text>
        </g>
        {layout.map(({ child, x, y }) => (
          <g
            key={child.id}
            className="mind-node"
            onClick={() => {
              setFocusId(child.id)
              setEditing(null)
            }}
          >
            <circle cx={x} cy={y} r="70" fill="var(--blue)" opacity="0.08" />
            <circle cx={x} cy={y} r="62" fill="url(#mind-node)" stroke="color-mix(in srgb, var(--text) 18%, transparent)" />
            <text x={x} y={y - 10} textAnchor="middle" fill="var(--text)" fontSize="11" fontWeight="700">
              {wrap(child.title, 13)[0]}
            </text>
            <text x={x} y={y + 4} textAnchor="middle" fill="var(--text)" fontSize="11" fontWeight="700">
              {wrap(child.title, 13)[1] ?? ''}
            </text>
            <text x={x} y={y + 20} textAnchor="middle" fill="var(--muted)" fontSize="10">
              {state.mind.filter((node) => node.parentId === child.id).length} goals
            </text>
          </g>
        ))}
      </svg>
      <div className="toolbar">
        <button className="ghost" onClick={() => setFocusId(focus.parentId ?? root.id)}><Undo2 size={15} /> Back / zoom out</button>
        <button className="solid" onClick={addChild}><Plus size={15} /> Add goal</button>
        {focus.id !== root.id && <button className="ghost danger" onClick={() => remove(focus.id)}>Delete</button>}
      </div>
      {editing && (
        <div className="modal-back" onClick={() => setEditing(null)}>
          <div className="card modal" onClick={(e) => e.stopPropagation()}>
            <div className="kicker" style={{ marginBottom: 8 }}>Rename</div>
            <input
              className="field"
              value={state.mind.find((node) => node.id === editing)?.title ?? ''}
              onChange={(e) => rename(editing, e.target.value)}
            />
            <div className="row" style={{ marginTop: 10 }}>
              <button className="solid" onClick={() => setEditing(null)}>Done</button>
              {editing !== root.id && <button className="ghost danger" onClick={() => { remove(editing); setEditing(null) }}>Delete</button>}
            </div>
          </div>
        </div>
      )}
    </div>
      )}
    </div>
  )
}

function collect(nodes: MindNode[], id: string): Set<string> {
  const ids = new Set<string>([id])
  let grew = true
  while (grew) {
    grew = false
    for (const node of nodes) {
      if (node.parentId && ids.has(node.parentId) && !ids.has(node.id)) {
        ids.add(node.id)
        grew = true
      }
    }
  }
  return ids
}

function wrap(text: string, size: number): string[] {
  if (text.length <= size) return [text]
  const cut = text.lastIndexOf(' ', size)
  const at = cut > 4 ? cut : size
  return [text.slice(0, at), text.slice(at).trim()]
}
