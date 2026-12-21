import { useMemo, useState } from 'react'
import { Radar, Save } from 'lucide-react'
import { usePlanner } from '../store'
import { toKey } from '../lib/dates'
import { uid } from '../lib/ids'
import { CardTitle } from '../ui'
import { wheelPercent } from '../lib/yearStats'

const PASTELS = ['#f0b7c4', '#f0d08a', '#9fd4c2', '#9eb8f0', '#c9b6f2', '#f0c2a0']

export function LifeWheelTab() {
  const { state, setState } = usePlanner()
  const [selected, setSelected] = useState(state.wheelAreas[0]?.id ?? '')
  const areas = state.wheelAreas
  const scores = state.wheelScores
  const selectedArea = areas.find((area) => area.id === selected) ?? areas[0]

  const percents = useMemo(
    () => Object.fromEntries(areas.map((area) => [area.id, wheelPercent(state, area)])),
    [areas, state],
  )
  const grid = useMemo(() => [0.25, 0.5, 0.75, 1].map((scale) => polygon(areas.length, 150 * scale, () => 1)), [areas.length])

  return (
    <div className="panel wheel-layout">
      <div className="wheel-wrap">
        <svg viewBox="0 0 420 420">
          <defs>
            <filter id="wheel-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>
          <g transform="translate(210 210)">
            {grid.map((ring, i) => (
              <polygon key={i} points={ring} fill="none" stroke="var(--line)" />
            ))}
            {areas.map((area, i) => {
              const start = angleFor(i, areas.length) - Math.PI / Math.max(areas.length, 1)
              const end = angleFor(i, areas.length) + Math.PI / Math.max(areas.length, 1)
              const radius = 18 + ((percents[area.id]?.percent ?? 0) / 100) * 132
              return (
                <path
                  key={`w-${area.id}`}
                  d={wedge(start, end, radius)}
                  fill={PASTELS[i % PASTELS.length]}
                  opacity={selected === area.id ? 0.92 : 0.72}
                  filter="url(#wheel-glow)"
                  onClick={() => setSelected(area.id)}
                  style={{ cursor: 'pointer' }}
                />
              )
            })}
            {areas.map((area, i) => {
              const angle = angleFor(i, areas.length)
              const x = Math.cos(angle) * 172
              const y = Math.sin(angle) * 172
              return (
                <g key={area.id} onClick={() => setSelected(area.id)} style={{ cursor: 'pointer' }}>
                  <text x={x} y={y} textAnchor="middle" fill={selected === area.id ? 'var(--accent)' : 'var(--muted)'} fontSize="12" fontWeight="700">
                    {area.name} {Math.round(percents[area.id]?.percent ?? 0)}%
                  </text>
                </g>
              )
            })}
          </g>
        </svg>
      </div>
      <section className="card">
        <div className="card-h"><CardTitle icon={Radar}>Life wheel</CardTitle></div>
        {selectedArea && (
          <>
            <div className="spread">
              <strong>{selectedArea.name}</strong>
              <span className="wheel-score">{Math.round(percents[selectedArea.id]?.percent ?? 0)}%</span>
            </div>
            <div className="muted" style={{ marginTop: 6 }}>
              {percents[selectedArea.id]?.source === 'goals' ? 'From yearly goals' : 'From the check-in score'}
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

function wedge(start: number, end: number, radius: number): string {
  const x1 = Math.cos(start) * radius
  const y1 = Math.sin(start) * radius
  const x2 = Math.cos(end) * radius
  const y2 = Math.sin(end) * radius
  return `M 0 0 L ${x1} ${y1} A ${radius} ${radius} 0 0 1 ${x2} ${y2} Z`
}

function polygon(count: number, radius: number, scaleAt: (index: number) => number): string {
  return Array.from({ length: Math.max(count, 3) }, (_, i) => {
    const angle = angleFor(i, count)
    const r = radius * scaleAt(i)
    return `${Math.cos(angle) * r},${Math.sin(angle) * r}`
  }).join(' ')
}
