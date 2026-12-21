import { useMemo, useState } from 'react'
import { Radar, Save } from 'lucide-react'
import { usePlanner } from '../store'
import { toKey } from '../lib/dates'
import { uid } from '../lib/ids'
import { CardTitle } from '../ui'

export function LifeWheelTab() {
  const { state, setState } = usePlanner()
  const [selected, setSelected] = useState(state.wheelAreas[0]?.id ?? '')
  const areas = state.wheelAreas
  const scores = state.wheelScores
  const selectedArea = areas.find((area) => area.id === selected) ?? areas[0]

  const points = useMemo(() => polygon(areas.length, 150, (i) => (scores[areas[i]?.id ?? ''] ?? 1) / 10), [areas, scores])
  const grid = useMemo(() => [0.25, 0.5, 0.75, 1].map((scale) => polygon(areas.length, 150 * scale, () => 1)), [areas.length])
  const vertices = useMemo(
    () =>
      areas.map((area, i) => {
        const angle = angleFor(i, areas.length)
        const scale = (scores[area.id] ?? 1) / 10
        return { area, x: Math.cos(angle) * 150 * scale, y: Math.sin(angle) * 150 * scale }
      }),
    [areas, scores],
  )

  return (
    <div className="panel wheel-layout">
      <div className="wheel-wrap">
        <svg viewBox="0 0 420 420">
          <defs>
            <radialGradient id="wheel-fill" cx="50%" cy="50%" r="65%">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity="0.55" />
              <stop offset="100%" stopColor="var(--blue)" stopOpacity="0.18" />
            </radialGradient>
          </defs>
          <g transform="translate(210 210)">
            {grid.map((ring, i) => (
              <polygon key={i} points={ring} fill={i === grid.length - 1 ? 'color-mix(in srgb, var(--blue) 6%, transparent)' : 'none'} stroke="var(--line)" />
            ))}
            {areas.map((area, i) => {
              const angle = angleFor(i, areas.length)
              const x = Math.cos(angle) * 168
              const y = Math.sin(angle) * 168
              return (
                <g key={area.id} onClick={() => setSelected(area.id)} style={{ cursor: 'pointer' }}>
                  <line x1="0" y1="0" x2={Math.cos(angle) * 150} y2={Math.sin(angle) * 150} stroke="var(--line)" />
                  <text x={x} y={y} textAnchor="middle" fill={selected === area.id ? 'var(--accent)' : 'var(--muted)'} fontSize="12" fontWeight="700">
                    {area.name} {scores[area.id] ?? 1}
                  </text>
                </g>
              )
            })}
            <polygon points={points} fill="url(#wheel-fill)" stroke="var(--blue)" strokeWidth="2.5" />
            {vertices.map((vertex) => (
              <circle key={vertex.area.id} cx={vertex.x} cy={vertex.y} r="4.5" fill="var(--accent)" stroke="var(--bg)" strokeWidth="1.5" />
            ))}
          </g>
        </svg>
      </div>
      <section className="card">
        <div className="card-h"><CardTitle icon={Radar}>Life wheel</CardTitle></div>
        {selectedArea && (
          <>
            <div className="spread">
              <strong>{selectedArea.name}</strong>
              <span className="wheel-score">{scores[selectedArea.id] ?? 1}</span>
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
          <Save size={15} /> Save check-in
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
