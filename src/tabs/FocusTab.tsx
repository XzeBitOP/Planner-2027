import { useMemo, useState } from 'react'
import { usePlanner } from '../store'
import { uid } from '../lib/ids'
import type { MindNode } from '../types'

export function FocusTab() {
  const { state, setState } = usePlanner()
  const root = state.mind.find((node) => node.parentId === null)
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
    <div className="panel mind">
      <svg viewBox="0 0 1000 640">
        {layout.map(({ child, x, y }) => (
          <line key={`l-${child.id}`} x1="500" y1="320" x2={x} y2={y} stroke="rgba(180,180,200,.35)" strokeDasharray="4 6" />
        ))}
        <g className="mind-node" onClick={() => setEditing(focus.id)}>
          <circle cx="500" cy="320" r="78" fill="color-mix(in srgb, var(--accent) 28%, #1a1a24)" stroke="var(--accent)" />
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
            <circle cx={x} cy={y} r="62" fill="var(--card-2)" stroke="rgba(255,255,255,.16)" />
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
        <button className="ghost" onClick={() => setFocusId(focus.parentId ?? root.id)}>Back / zoom out</button>
        <button className="solid" onClick={addChild}>Add goal</button>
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
