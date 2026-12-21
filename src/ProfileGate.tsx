import { useEffect, useMemo, useState } from 'react'
import App from './App'
import { AvatarArt, AvatarPicker, type AvatarId } from './avatars'
import { adoptLegacyLocal, clearProfileLocal, localExistedAtBoot } from './lib/storage'
import {
  api,
  lastProfile,
  markSignedIn,
  wasSignedIn,
  type AuthStatus,
  type ProfileSummary,
} from './lib/syncClient'
import { PlannerProvider } from './store'
import { SyncProvider } from './SyncProvider'

type Screen = 'loading' | 'picker' | 'pin' | 'add' | 'edit' | 'confirm-delete' | 'delete' | 'ready'
type PinMode = 'unlock' | 'create' | 'confirm' | 'current'

export function ProfileGate() {
  const [screen, setScreen] = useState<Screen>('loading')
  const [profiles, setProfiles] = useState<ProfileSummary[]>([])
  const [remembered, setRemembered] = useState<string[]>([])
  const [active, setActive] = useState<ProfileSummary | null>(null)
  const [target, setTarget] = useState<ProfileSummary | null>(null)
  const [manage, setManage] = useState(false)
  const [message, setMessage] = useState('')
  const [busy, setBusy] = useState(false)
  const [hadLocal, setHadLocal] = useState(false)

  const refresh = async () => {
    const [listed, status] = await Promise.all([
      api<{ profiles: ProfileSummary[] }>('/api/profiles'),
      api<AuthStatus>('/api/auth/status'),
    ])
    setProfiles(listed.data.profiles || [])
    setRemembered(status.data.remembered || [])
    return status.data
  }

  const enter = (profile: ProfileSummary) => {
    adoptLegacyLocal(profile.id, Boolean(profile.legacy))
    setHadLocal(localExistedAtBoot(profile.id))
    markSignedIn(profile)
    setActive(profile)
    setTarget(null)
    setManage(false)
    setScreen('ready')
  }

  useEffect(() => {
    let cancelled = false
    refresh()
      .then((status) => {
        if (cancelled) return
        if (status.signedIn && status.profile) enter(status.profile)
        else setScreen('picker')
      })
      .catch(() => {
        if (cancelled) return
        const cached = lastProfile()
        if (wasSignedIn() && cached) enter(cached)
        else {
          setMessage('Connect once to open the planner.')
          setScreen('picker')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (screen === 'ready') return
    const root = document.documentElement
    root.dataset.theme = 'dark'
    root.style.setProperty('--accent', '#e4c15a')
  }, [screen])

  const openProfile = async (profile: ProfileSummary) => {
    setMessage('')
    if (manage) {
      setTarget(profile)
      setScreen('edit')
      return
    }
    if (remembered.includes(profile.id)) {
      setBusy(true)
      try {
        const result = await api<{ profile?: ProfileSummary; error?: string }>('/api/auth/resume', {
          method: 'POST',
          body: JSON.stringify({ profileId: profile.id }),
        })
        if (result.ok && result.data.profile) {
          enter(result.data.profile)
          return
        }
      } catch {
        // Fall through to the PIN pad.
      } finally {
        setBusy(false)
      }
    }
    setTarget(profile)
    setScreen('pin')
  }

  const switchProfile = async () => {
    try {
      await api('/api/auth/logout', { method: 'POST', body: JSON.stringify({ forget: false }) })
    } catch {
      // The picker still opens; the next unlock replaces the session.
    }
    markSignedIn(null)
    setActive(null)
    setScreen('picker')
    refresh().catch(() => undefined)
  }

  if (screen === 'ready' && active) {
    return (
      <PlannerProvider key={active.id} profileId={active.id}>
        <SyncProvider profileId={active.id} hadLocal={hadLocal}>
          <App profile={active} onSwitchProfile={switchProfile} />
        </SyncProvider>
      </PlannerProvider>
    )
  }

  return (
    <div className="app">
      <div className="aurora" aria-hidden="true">
        <span className="blob blob-a" />
        <span className="blob blob-b" />
        <span className="blob blob-c" />
      </div>
      {screen === 'loading' && (
        <div className="who-screen">
          <p className="kicker">2027 PLANNER</p>
          <h1>Opening</h1>
        </div>
      )}
      {screen === 'picker' && (
        <div className="who-screen">
          <p className="kicker">2027 PLANNER</p>
          <h1>Who&apos;s using the planner?</h1>
          {message && <p className="pin-message">{message}</p>}
          <div className="who-grid">
            {profiles.map((profile) => (
              <button
                key={profile.id}
                type="button"
                className={`profile-tile ${manage ? 'manage' : ''}`}
                disabled={busy}
                onClick={() => openProfile(profile)}
              >
                <span className="profile-avatar">
                  <AvatarArt id={profile.avatar} />
                </span>
                <span className="profile-name">{profile.name}</span>
                {manage && <span className="profile-edit">Edit</span>}
              </button>
            ))}
            {!manage && profiles.length < 5 && (
              <button type="button" className="profile-tile add" onClick={() => { setMessage(''); setScreen('add') }}>
                <span className="profile-avatar add-avatar">+</span>
                <span className="profile-name">Add profile</span>
              </button>
            )}
          </div>
          <button
            type="button"
            className="ghost who-manage"
            onClick={() => setManage((value) => !value)}
          >
            {manage ? 'Done' : 'Manage profiles'}
          </button>
        </div>
      )}
      {screen === 'pin' && target && (
        <PinPad
          title={target.name}
          subtitle="Enter this profile's PIN"
          avatar={target.avatar}
          lockedUntil={target.lockedUntil || 0}
          onBack={() => { setScreen('picker'); setTarget(null) }}
          onComplete={async (pin) => {
            const result = await api<AuthStatus & { error?: string; profile?: ProfileSummary }>('/api/auth/login', {
              method: 'POST',
              body: JSON.stringify({ profileId: target.id, pin }),
            })
            if (result.data.locked) {
              setTarget({ ...target, locked: true, lockedUntil: result.data.lockedUntil })
              return { ok: false, lockedUntil: result.data.lockedUntil, message: '' }
            }
            if (!result.ok || !result.data.profile) {
              const left = result.data.attemptsLeft
              return { ok: false, message: left === 1 ? 'Wrong PIN. One try left.' : result.data.error || 'Wrong PIN.' }
            }
            enter(result.data.profile)
            return { ok: true }
          }}
        />
      )}
      {screen === 'add' && (
        <ProfileForm
          mode="add"
          onCancel={() => setScreen('picker')}
          onSaved={async (profile) => {
            await refresh().catch(() => undefined)
            enter(profile)
          }}
        />
      )}
      {screen === 'edit' && target && (
        <ProfileForm
          mode="edit"
          profile={target}
          onCancel={() => { setScreen('picker'); setTarget(null) }}
          onSaved={async () => {
            await refresh().catch(() => undefined)
            setTarget(null)
            setScreen('picker')
          }}
          onDelete={() => setScreen('confirm-delete')}
        />
      )}
      {screen === 'confirm-delete' && target && (
        <div className="who-screen">
          <p className="kicker">DELETE PROFILE</p>
          <h1>Delete {target.name}?</h1>
          <p className="muted">This removes the profile and its planner data.</p>
          <div className="row" style={{ justifyContent: 'center', marginTop: 18 }}>
            <button className="solid" type="button" onClick={() => setScreen('delete')}>Continue</button>
            <button className="ghost" type="button" onClick={() => setScreen('edit')}>Cancel</button>
          </div>
        </div>
      )}
      {screen === 'delete' && target && (
        <PinPad
          title={`Delete ${target.name}?`}
          subtitle="Enter this profile's PIN to confirm"
          avatar={target.avatar}
          lockedUntil={target.lockedUntil || 0}
          onBack={() => setScreen('edit')}
          onComplete={async (pin) => {
            const result = await api<{ error?: string; lockedUntil?: number; attemptsLeft?: number }>('/api/profiles/delete', {
              method: 'POST',
              body: JSON.stringify({ profileId: target.id, pin, confirm: true }),
            })
            if (result.data.lockedUntil) {
              setTarget({ ...target, lockedUntil: result.data.lockedUntil })
              return { ok: false, lockedUntil: result.data.lockedUntil, message: '' }
            }
            if (!result.ok) {
              const left = result.data.attemptsLeft
              return { ok: false, message: left === 1 ? 'Wrong PIN. One try left.' : result.data.error || 'Wrong PIN.' }
            }
            clearProfileLocal(target.id)
            await refresh().catch(() => undefined)
            setTarget(null)
            setScreen('picker')
            return { ok: true }
          }}
        />
      )}
    </div>
  )
}

function ProfileForm({
  mode,
  profile,
  onCancel,
  onSaved,
  onDelete,
}: {
  mode: 'add' | 'edit'
  profile?: ProfileSummary
  onCancel: () => void
  onSaved: (profile: ProfileSummary) => void
  onDelete?: () => void
}) {
  const [name, setName] = useState(profile?.name || '')
  const [avatar, setAvatar] = useState<AvatarId>((profile?.avatar as AvatarId) || 'sun')
  const [step, setStep] = useState<'details' | 'pin'>('details')
  const [pinMode, setPinMode] = useState<PinMode>(mode === 'add' ? 'create' : 'current')
  const [currentPin, setCurrentPin] = useState('')
  const [firstPin, setFirstPin] = useState('')
  const [changePin, setChangePin] = useState(false)

  if (step === 'details') {
    return (
      <div className="who-screen">
        <p className="kicker">{mode === 'add' ? 'NEW PROFILE' : 'EDIT PROFILE'}</p>
        <h1>{mode === 'add' ? 'Add a profile' : 'Edit profile'}</h1>
        <form
          className="profile-form"
          onSubmit={(event) => {
            event.preventDefault()
            if (!name.trim()) return
            setStep('pin')
            setPinMode(mode === 'add' ? 'create' : 'current')
          }}
        >
          <label className="profile-label">
            Name
            <input className="field" value={name} maxLength={24} onChange={(event) => setName(event.target.value)} placeholder="Name" />
          </label>
          <p className="profile-label">Avatar</p>
          <AvatarPicker value={avatar} onChange={setAvatar} />
          {mode === 'edit' && (
            <label className="profile-check">
              <input type="checkbox" checked={changePin} onChange={(event) => setChangePin(event.target.checked)} />
              Change PIN
            </label>
          )}
          <div className="row" style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
            <button className="solid" type="submit" disabled={!name.trim()}>{mode === 'add' ? 'Set PIN' : 'Continue'}</button>
            <button className="ghost" type="button" onClick={onCancel}>Cancel</button>
            {mode === 'edit' && onDelete && <button className="ghost" type="button" onClick={onDelete}>Delete profile</button>}
          </div>
        </form>
      </div>
    )
  }

  const title = pinMode === 'current' ? 'Current PIN' : pinMode === 'confirm' ? 'Enter it again' : 'Create a PIN'
  const subtitle = pinMode === 'current' ? 'Editing needs this profile\'s PIN' : 'Four digits. You will type it twice.'

  return (
    <PinPad
      title={title}
      subtitle={subtitle}
      avatar={avatar}
      onBack={() => {
        if (pinMode === 'confirm') {
          setPinMode('create')
          setFirstPin('')
          return
        }
        setStep('details')
      }}
      onComplete={async (pin) => {
        if (pinMode === 'current') {
          setCurrentPin(pin)
          if (changePin) {
            setPinMode('create')
            return { ok: true, stay: true }
          }
          const result = await api<{ profile?: ProfileSummary; error?: string; lockedUntil?: number; attemptsLeft?: number }>('/api/profiles/update', {
            method: 'POST',
            body: JSON.stringify({ profileId: profile?.id, currentPin: pin, name, avatar }),
          })
          if (result.data.lockedUntil) return { ok: false, lockedUntil: result.data.lockedUntil, message: '' }
          if (!result.ok || !result.data.profile) {
            const left = result.data.attemptsLeft
            return { ok: false, message: left === 1 ? 'Wrong PIN. One try left.' : result.data.error || 'Could not save.' }
          }
          onSaved(result.data.profile)
          return { ok: true }
        }
        if (pinMode === 'create') {
          setFirstPin(pin)
          setPinMode('confirm')
          return { ok: true, stay: true }
        }
        if (pin !== firstPin) {
          setPinMode('create')
          setFirstPin('')
          return { ok: false, message: 'Those PINs did not match.' }
        }
        if (mode === 'add') {
          const result = await api<{ profile?: ProfileSummary; error?: string }>('/api/profiles', {
            method: 'POST',
            body: JSON.stringify({ name, avatar, pin, confirm: pin }),
          })
          if (!result.ok || !result.data.profile) return { ok: false, message: result.data.error || 'Could not add the profile.' }
          onSaved(result.data.profile)
          return { ok: true }
        }
        const result = await api<{ profile?: ProfileSummary; error?: string; lockedUntil?: number; attemptsLeft?: number }>('/api/profiles/update', {
          method: 'POST',
          body: JSON.stringify({ profileId: profile?.id, currentPin, name, avatar, pin, confirm: pin }),
        })
        if (result.data.lockedUntil) return { ok: false, lockedUntil: result.data.lockedUntil, message: '' }
        if (!result.ok || !result.data.profile) {
          const left = result.data.attemptsLeft
          return { ok: false, message: left === 1 ? 'Wrong PIN. One try left.' : result.data.error || 'Could not save.' }
        }
        onSaved(result.data.profile)
        return { ok: true }
      }}
    />
  )
}

function PinPad({
  title,
  subtitle,
  avatar,
  lockedUntil = 0,
  onBack,
  onComplete,
}: {
  title: string
  subtitle: string
  avatar?: string
  lockedUntil?: number
  onBack: () => void
  onComplete: (pin: string) => Promise<{ ok: boolean; stay?: boolean; message?: string; lockedUntil?: number }>
}) {
  const [pin, setPin] = useState('')
  const [message, setMessage] = useState('')
  const [lockAt, setLockAt] = useState(lockedUntil)
  const [now, setNow] = useState(Date.now())
  const [busy, setBusy] = useState(false)
  const dots = useMemo(() => [0, 1, 2, 3].map((index) => pin.length > index), [pin])
  const remaining = Math.max(0, lockAt - now)
  const locked = remaining > 0

  useEffect(() => {
    setLockAt(lockedUntil)
  }, [lockedUntil])

  useEffect(() => {
    if (!lockAt) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [lockAt])

  useEffect(() => {
    if (lockAt && remaining === 0) {
      setLockAt(0)
      setMessage('')
    }
  }, [lockAt, remaining])

  const submit = async (value: string) => {
    if (busy || locked) return
    setBusy(true)
    try {
      const result = await onComplete(value)
      if (result.lockedUntil) setLockAt(result.lockedUntil)
      if (!result.ok) setMessage(result.message || 'Wrong PIN.')
      else setMessage('')
      setPin('')
    } catch {
      setMessage('Could not reach the planner. Try again when you are online.')
      setPin('')
    } finally {
      setBusy(false)
    }
  }

  const press = (digit: string) => {
    if (locked || busy) return
    setPin((current) => {
      if (current.length >= 4) return current
      const next = current + digit
      if (next.length === 4) window.setTimeout(() => submit(next), 40)
      return next
    })
  }

  return (
    <div className="pin-screen">
      <div className="pin-card">
        {avatar && (
          <span className="pin-avatar">
            <AvatarArt id={avatar} />
          </span>
        )}
        <p className="kicker">2027 PLANNER</p>
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
        <div className="pin-dots" aria-hidden="true">
          {dots.map((on, index) => <span key={index} className={on ? 'on' : ''} />)}
        </div>
        {locked ? (
          <p className="pin-lock" role="status">Locked. Try again in {formatLock(remaining)}.</p>
        ) : (
          <p className="pin-message" role="status">{message}</p>
        )}
        <div className="pin-pad">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '←'].map((key) => (
            key === '' ? <span key="blank" /> : (
              <button
                key={key}
                type="button"
                className="pin-key"
                disabled={locked || busy}
                onClick={() => {
                  if (key === '⌫') setPin((current) => current.slice(0, -1))
                  else press(key)
                }}
              >
                {key}
              </button>
            )
          ))}
        </div>
        <button type="button" className="ghost pin-back" onClick={onBack}>Back</button>
      </div>
    </div>
  )
}

function formatLock(ms: number) {
  const total = Math.ceil(ms / 1000)
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const seconds = total % 60
  if (hours > 0) return `${hours}h ${String(minutes).padStart(2, '0')}m`
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}
