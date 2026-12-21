import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function CardTitle({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className="card-title">
      <span className="icon-well">
        <Icon size={15} strokeWidth={2.1} />
      </span>
      <span className="kicker">{children}</span>
    </div>
  )
}

export function Ring({
  value,
  max,
  size = 58,
  tone = 'blue',
}: {
  value: number
  max: number
  size?: number
  tone?: 'blue' | 'accent'
}) {
  const radius = 18
  const circumference = 2 * Math.PI * radius
  const ratio = max <= 0 ? 0 : Math.max(0, Math.min(1, value / max))
  return (
    <svg className={`ring ring-${tone}`} width={size} height={size} viewBox="0 0 44 44" aria-hidden="true">
      <circle className="ring-track" cx="22" cy="22" r={radius} />
      <circle
        className="ring-value"
        cx="22"
        cy="22"
        r={radius}
        strokeDasharray={circumference}
        strokeDashoffset={circumference * (1 - ratio)}
      />
    </svg>
  )
}
