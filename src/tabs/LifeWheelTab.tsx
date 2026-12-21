import { useMemo, useState } from 'react'
import { usePlanner } from '../store'
import { toKey } from '../lib/dates'
import { uid } from '../lib/ids'

export function LifeWheelTab() {
  const { state, setState } = usePlanner()
  const [selected, setSelected] = useState(state.wheelAreas[0]?.id ?? '')
  const areas = state.wheelAreas
  const scores = state.wheelScores
  const selectedArea = areas.find((area) => area.id === selected) ?? areas[0]

  const points = useMemo(() => polygon(areas.length, 150, (i) => (scores[areas[i]?.id ?? ''] ?? 1) / 10), [areas, scores])
  const grid = useMemo(() => [0.25, 0.5, 0.75, 1].map((scale) => polygon(areas.length, 150 * scale, () => 1)), [areas.length])

  return (
    <div className="panel wheel-layout">
      <div className="wheel-wrap">
        <svg viewBox="0 0 420 420">
          <g transform="translate(210 210)">
            {grid.map((ring, i) => (
              <polygon key={i} points={ring} fill="none" stroke="rgba(255,255,255,.12)" />
            ))}
            {areas.map((area, i) => {
              const angle = angleFor(i, areas.length)
              const x = Math.cos(angle) * 168
              const y = Math.sin(angle) * 168
              return (
                <g key={area.id} onClick={() => setSelected(area.id)} style={{ cursor: 'pointer' }}>
                  <line x1="0" y1="0" x2={Math.cos(angle) * 150} y2={Math.sin(angle) * 150} stroke="rgba(255,255,255,.12)" />
                  <text x={x} y={y} textAnchor="middle" fill={selected === area.id ? 'var(--accent)' : 'var(--muted)'} fontSize="12">
                    {area.name} {scores[area.id] ?? 1}
                  </text>
                </g>
              )
            })}
            <polygon points={points} fill="color-mix(in srgb, var(--blue) 35%, transparent)" stroke="var(--blue)" strokeWidth="2" />
          </g>
        </svg>
      </div>
      <section className="card">
        <div className="card-h"><div className="kicker">Life wheel</div></div>
        {selectedArea && (
          <>
            <div className="spread">
              <strong>{selectedArea.name}</strong>
              <span className="big" style={{ fontSize: 28 }}>{scores[selectedArea.id] ?? 1}</span>
            </div>
            <input
              className="slider"
              type="range"
              min={1}
              max={10}
              value={scores[selectedArea.id] ?? 1}
              onChange={(e) =>
                setState((prev) => ({
                  ...prev,
                  wheelScores: { ...prev.wheelScores, [selectedArea.id]: Number(e.target.value) },
                }))
              }
            />
          </>
        )}
        <button
          className="solid"
          style={{ marginTop: 12 }}
          onClick={() =>
            setState((prev) => ({
              ...prev,
              wheelHistory: [{ id: uid(), date: toKey(new Date()), scores: { ...prev.wheelScores } }, ...prev.wheelHistory],
            }))
          }
        >
          Save check-in
        </button>
        <div className="stack" style={{ marginTop: 14 }}>
          <div className="kicker">History</div>
          {state.wheelHistory.length === 0 && <div className="muted">No check-ins yet.</div>}
          {state.wheelHistory.map((entry) => (
            <button
              key={entry.id}
              className="ghost"
              style={{ justifyContent: 'flex-start', textAlign: 'left' }}
              onClick={() => setState((prev) => ({ ...prev, wheelScores: { ...entry.scores } }))}
            >
              {entry.date} · {areas.map((area) => `${area.name[0]}${entry.scores[area.id] ?? '-'}`).join(' ')}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

function angleFor(index: number, count: number): number {
  return -Math.PI / 2 + (index / Math.max(count, 1)) * Math.PI * 2
}

function polygon(count: number, radius: number, scaleAt: (index: number) => number): string {
  return Array.from({ length: Math.max(count, 3) }, (_, i) => {
    const angle = angleFor(i, count)
    const r = radius * scaleAt(i)
    return `${Math.cos(angle) * r},${Math.sin(angle) * r}`
  }).join(' ')
}
