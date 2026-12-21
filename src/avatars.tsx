import { useId, type ReactNode } from 'react'

export const AVATAR_IDS = ['sun', 'moon', 'leaf', 'wave', 'star', 'flame', 'mountain', 'bird', 'bloom', 'orbit'] as const
export type AvatarId = (typeof AVATAR_IDS)[number]

const BACKGROUNDS: Record<AvatarId, [string, string]> = {
  sun: ['#f0c14d', '#c4842a'],
  moon: ['#8ea0d8', '#3d4a78'],
  leaf: ['#8fbf7a', '#2f6a45'],
  wave: ['#6eb7d6', '#245e78'],
  star: ['#e7c56a', '#8a6230'],
  flame: ['#f0a15a', '#a33d2c'],
  mountain: ['#c9b48a', '#5c4a62'],
  bird: ['#e7b7c8', '#7a4560'],
  bloom: ['#e7a0b4', '#8d3d62'],
  orbit: ['#b7a6ef', '#4a3d86'],
}

function Frame({ id, paint, children }: { id: AvatarId; paint: string; children: ReactNode }) {
  const [from, to] = BACKGROUNDS[id]
  return (
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <linearGradient id={paint} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={from} />
          <stop offset="1" stopColor={to} />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="28" fill={`url(#${paint})`} />
      {children}
    </svg>
  )
}

export function AvatarArt({ id }: { id: string }) {
  const avatar = (AVATAR_IDS as readonly string[]).includes(id) ? (id as AvatarId) : 'sun'
  const paint = `bg-${useId().replace(/:/g, '')}`
  const moonMask = `moon-${paint}`
  switch (avatar) {
    case 'sun':
      return (
        <Frame id="sun" paint={paint}>
          <circle cx="60" cy="60" r="18" fill="#fff4d2" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <rect key={deg} x="57" y="22" width="6" height="14" rx="3" fill="#fff4d2" transform={`rotate(${deg} 60 60)`} />
          ))}
        </Frame>
      )
    case 'moon':
      return (
        <Frame id="moon" paint={paint}>
          <defs>
            <mask id={moonMask}>
              <rect width="120" height="120" fill="black" />
              <circle cx="54" cy="60" r="26" fill="white" />
              <circle cx="70" cy="52" r="22" fill="black" />
            </mask>
          </defs>
          <circle cx="54" cy="60" r="26" fill="#f6f2ff" mask={`url(#${moonMask})`} />
          <circle cx="86" cy="36" r="2.5" fill="#f6f2ff" />
          <circle cx="96" cy="50" r="1.6" fill="#f6f2ff" opacity="0.8" />
        </Frame>
      )
    case 'leaf':
      return (
        <Frame id="leaf" paint={paint}>
          <path d="M60 92c-22-8-30-30-18-50 18 4 34 18 36 40-6 6-12 9-18 10z" fill="#e7f6dc" />
          <path d="M58 86c2-16 8-28 20-38" stroke="#2f6a45" strokeWidth="3" fill="none" strokeLinecap="round" />
        </Frame>
      )
    case 'wave':
      return (
        <Frame id="wave" paint={paint}>
          <path d="M18 70c10-12 20-12 30 0s20 12 30 0 20-12 30 0" stroke="#e8f7ff" strokeWidth="6" fill="none" strokeLinecap="round" />
          <path d="M18 86c10-12 20-12 30 0s20 12 30 0 20-12 30 0" stroke="#d5eef8" strokeWidth="6" fill="none" strokeLinecap="round" opacity="0.8" />
        </Frame>
      )
    case 'star':
      return (
        <Frame id="star" paint={paint}>
          <path d="M60 24l8.5 22.5H92L74 60.5 81.5 84 60 70.5 38.5 84 46 60.5 28 46.5h23.5z" fill="#fff6d8" />
        </Frame>
      )
    case 'flame':
      return (
        <Frame id="flame" paint={paint}>
          <path d="M60 96c-16 0-26-12-26-26 0-16 14-24 16-40 10 8 12 16 10 24 8-4 16-2 20 8 4 12-4 34-20 34z" fill="#ffe1b0" />
          <path d="M60 90c-8 0-13-6-13-14 0-8 7-12 8-20 6 5 7 10 6 14 5-2 9 0 10 6 2 7-3 14-11 14z" fill="#fff6e4" />
        </Frame>
      )
    case 'mountain':
      return (
        <Frame id="mountain" paint={paint}>
          <path d="M18 88l28-42 16 22 12-16 28 36z" fill="#f3ead8" />
          <path d="M46 46l8 12-10 4z" fill="#fff" />
        </Frame>
      )
    case 'bird':
      return (
        <Frame id="bird" paint={paint}>
          <path d="M22 66c18-6 28-22 32-36 10 16 22 24 44 26-16 6-28 2-36-6-4 14-16 24-32 26 10-10 12-16 10-24-8 4-12 8-18 14z" fill="#fff6f8" />
          <circle cx="52" cy="40" r="2.6" fill="#7a4560" />
        </Frame>
      )
    case 'bloom':
      return (
        <Frame id="bloom" paint={paint}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <ellipse key={deg} cx="60" cy="42" rx="10" ry="16" fill="#ffe4ee" transform={`rotate(${deg} 60 60)`} />
          ))}
          <circle cx="60" cy="60" r="8" fill="#f0c14d" />
        </Frame>
      )
    case 'orbit':
      return (
        <Frame id="orbit" paint={paint}>
          <circle cx="60" cy="60" r="10" fill="#fff4d2" />
          <ellipse cx="60" cy="60" rx="32" ry="14" fill="none" stroke="#f4efff" strokeWidth="3" transform="rotate(-24 60 60)" />
          <circle cx="86" cy="50" r="5" fill="#f4efff" />
        </Frame>
      )
  }
}

export function AvatarPicker({ value, onChange }: { value: string; onChange: (id: AvatarId) => void }) {
  return (
    <div className="avatar-grid" role="listbox" aria-label="Avatar">
      {AVATAR_IDS.map((id) => (
        <button
          key={id}
          type="button"
          role="option"
          aria-selected={value === id}
          aria-label={id}
          className={`avatar-choice ${value === id ? 'on' : ''}`}
          onClick={() => onChange(id)}
        >
          <AvatarArt id={id} />
        </button>
      ))}
    </div>
  )
}
