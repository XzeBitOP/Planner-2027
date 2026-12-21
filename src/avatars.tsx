export const AVATAR_IDS = ['lion', 'wolf', 'eagle', 'samurai', 'spartan', 'gentleman', 'panther', 'racer', 'peak', 'doctor'] as const
export type AvatarId = (typeof AVATAR_IDS)[number]

const LEGACY_AVATARS: Record<string, AvatarId> = {
  sun: 'lion',
  moon: 'doctor',
  leaf: 'wolf',
  wave: 'eagle',
  star: 'samurai',
  flame: 'spartan',
  mountain: 'peak',
  bird: 'eagle',
  bloom: 'gentleman',
  orbit: 'panther',
}

export const AVATAR_LABELS: Record<AvatarId, string> = {
  lion: 'Lion',
  wolf: 'Wolf',
  eagle: 'Eagle',
  samurai: 'Samurai',
  spartan: 'Spartan',
  gentleman: 'Gentleman',
  panther: 'Panther',
  racer: 'Racer',
  peak: 'Peak',
  doctor: 'Doctor',
}

export function normalizeAvatar(id: string | undefined): AvatarId {
  if (id && (AVATAR_IDS as readonly string[]).includes(id)) return id as AvatarId
  if (id && LEGACY_AVATARS[id]) return LEGACY_AVATARS[id]
  return 'lion'
}

export function AvatarArt({ id }: { id: string }) {
  const avatar = normalizeAvatar(id)
  return <img src={`/avatars/${avatar}.webp`} alt="" draggable={false} />
}

export function AvatarPicker({ value, onChange }: { value: string; onChange: (id: AvatarId) => void }) {
  const selected = normalizeAvatar(value)
  return (
    <div className="avatar-grid" role="listbox" aria-label="Avatar">
      {AVATAR_IDS.map((id) => (
        <button
          key={id}
          type="button"
          role="option"
          aria-selected={selected === id}
          aria-label={AVATAR_LABELS[id]}
          className={`avatar-choice ${selected === id ? 'on' : ''}`}
          onClick={() => onChange(id)}
        >
          <AvatarArt id={id} />
        </button>
      ))}
    </div>
  )
}
