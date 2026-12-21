import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { api, markSignedIn, wasSignedIn, type AuthStatus } from './lib/syncClient'

type Mode = 'loading' | 'create' | 'confirm' | 'unlock' | 'ready'

export function PinGate({ children }: { children: ReactNode }) {
  const [mode, setMode] = useState<Mode>('loading')
  const [pin, setPin] = useState('')
  const [first, setFirst] = useState('')
  const [message, setMessage] = useState('')
  const [lockedUntil, setLockedUntil] = useState(0)
  const [now, setNow] = useState(Date.now())
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    api<AuthStatus>('/api/auth/status')
      .then((result) => {
        if (cancelled) return
        if (result.data.signedIn) {
          markSignedIn(true)
          setMode('ready')
          return
        }
        if (result.data.locked) setLockedUntil(result.data.lockedUntil)
        setMode(result.data.pinSet ? 'unlock' : 'create')
      })
      .catch(() => {
        if (cancelled) return
        if (wasSignedIn()) setMode('ready')
        else {
          setMessage('Connect once to unlock this planner.')
          setMode('unlock')
        }
      })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    if (!lockedUntil) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [lockedUntil])

  const remaining = Math.max(0, lockedUntil - now)
  const locked = remaining > 0

  useEffect(() => {
    if (lockedUntil && remaining === 0) {
      setLockedUntil(0)
      setMessage('')
    }
  }, [lockedUntil, remaining])

  const title = mode === 'create' ? 'Create a PIN' : mode === 'confirm' ? 'Enter it again' : 'Enter your PIN'
  const subtitle = mode === 'create' || mode === 'confirm'
    ? 'Four digits. You will type it twice.'
    : 'This device stays signed in.'

  const dots = useMemo(() => [0, 1, 2, 3].map((index) => pin.length > index), [pin])

  const submit = async (value: string) => {
    if (busy || locked) return
    if (mode === 'create') {
      setFirst(value)
      setPin('')
      setMode('confirm')
      setMessage('')
      return
    }
    setBusy(true)
    try {
      if (mode === 'confirm') {
        if (value !== first) {
          setMessage('Those PINs did not match.')
          setPin('')
          setFirst('')
          setMode('create')
          return
        }
        const result = await api<{ error?: string }>('/api/auth/setup', {
          method: 'POST',
          body: JSON.stringify({ pin: value, confirm: value }),
        })
        if (!result.ok) {
          setMessage(result.data.error || 'Could not save the PIN.')
          setPin('')
          return
        }
        markSignedIn(true)
        setMode('ready')
        return
      }

      const result = await api<AuthStatus & { error?: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ pin: value }),
      })
      if (result.data.locked) {
        setLockedUntil(result.data.lockedUntil)
        setMessage('')
        setPin('')
        return
      }
      if (!result.ok) {
        const left = result.data.attemptsLeft
        setMessage(left === 1 ? 'Wrong PIN. One try left.' : result.data.error || 'Wrong PIN.')
        setPin('')
        return
      }
      markSignedIn(true)
      setMode('ready')
    } catch {
      setMessage('Could not reach the planner. Try again when you are online.')
      setPin('')
    } finally {
      setBusy(false)
    }
  }

  const press = (digit: string) => {
    if (locked || busy || mode === 'loading' || mode === 'ready') return
    setPin((current) => {
      if (current.length >= 4) return current
      const next = current + digit
      if (next.length === 4) window.setTimeout(() => submit(next), 40)
      return next
    })
  }

  if (mode === 'ready') return children
  if (mode === 'loading') {
    return (
      <div className="app">
        <PinBackdrop />
        <div className="pin-screen">
          <div className="pin-card">
            <p className="kicker">2027 PLANNER</p>
            <h1>Opening</h1>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <PinBackdrop />
      <div className="pin-screen">
        <div className="pin-card">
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
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map((key) => (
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
      </div>
    </div>
    </div>
  )
}

function PinBackdrop() {
  return (
    <div className="aurora" aria-hidden="true">
      <span className="blob blob-a" />
      <span className="blob blob-b" />
      <span className="blob blob-c" />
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
