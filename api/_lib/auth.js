import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { readCookie } from './http.js'
import { readJson, writeJson } from './store.js'

const scrypt = promisify(scryptCb)
const YEAR_SECONDS = 60 * 60 * 24 * 365
const LOCK_MS = [15 * 60 * 1000, 60 * 60 * 1000, 24 * 60 * 60 * 1000]
const MAX_FAILURES = 2

function secret() {
  if (process.env.SESSION_SECRET) return process.env.SESSION_SECRET
  if (process.env.VERCEL) throw new Error('SESSION_SECRET is not set')
  return 'planner-local-dev-session'
}

export function isPin(value) {
  return typeof value === 'string' && /^\d{4}$/.test(value)
}

export async function hashPin(pin) {
  const salt = randomBytes(16)
  const hash = await scrypt(pin, salt, 32)
  return { salt: salt.toString('hex'), hash: Buffer.from(hash).toString('hex'), updatedAt: Date.now() }
}

export async function verifyPin(pin, record) {
  if (!record?.salt || !record?.hash) return false
  const hash = Buffer.from(await scrypt(pin, Buffer.from(record.salt, 'hex'), 32))
  const expected = Buffer.from(record.hash, 'hex')
  return hash.length === expected.length && timingSafeEqual(hash, expected)
}

export function issueSession() {
  const exp = Date.now() + YEAR_SECONDS * 1000
  const nonce = randomBytes(16).toString('hex')
  const payload = `${exp}.${nonce}`
  const sig = createHmac('sha256', secret()).update(payload).digest('hex')
  return { token: `${payload}.${sig}`, maxAge: YEAR_SECONDS }
}

export function sessionValid(request) {
  const token = readCookie(request, 'planner_session')
  const parts = token.split('.')
  if (parts.length !== 3) return false
  const [exp, nonce, sig] = parts
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now()) return false
  const expected = createHmac('sha256', secret()).update(`${exp}.${nonce}`).digest('hex')
  const left = Buffer.from(sig)
  const right = Buffer.from(expected)
  return left.length === right.length && timingSafeEqual(left, right)
}

export async function readAuth() {
  return readJson('auth')
}

export async function writeAuth(record) {
  await writeJson('auth', record)
}

export async function readRate() {
  return (await readJson('rate')) || { failures: 0, lockLevel: 0, lockedUntil: 0 }
}

export async function writeRate(rate) {
  await writeJson('rate', rate)
}

export function lockState(rate, now = Date.now()) {
  const lockedUntil = Number(rate?.lockedUntil) || 0
  const retryAfterMs = Math.max(0, lockedUntil - now)
  return {
    locked: retryAfterMs > 0,
    lockedUntil: retryAfterMs > 0 ? lockedUntil : 0,
    retryAfterMs,
    attemptsLeft: Math.max(0, MAX_FAILURES - (Number(rate?.failures) || 0)),
  }
}

export async function noteFailure() {
  const rate = await readRate()
  const now = Date.now()
  const current = lockState(rate, now)
  if (current.locked) return current

  const failures = (Number(rate.failures) || 0) + 1
  if (failures < MAX_FAILURES) {
    const next = { failures, lockLevel: Number(rate.lockLevel) || 0, lockedUntil: 0 }
    await writeRate(next)
    return lockState(next, now)
  }

  const lockLevel = Number(rate.lockLevel) || 0
  const duration = LOCK_MS[Math.min(lockLevel, LOCK_MS.length - 1)]
  const next = { failures: 0, lockLevel: lockLevel + 1, lockedUntil: now + duration }
  await writeRate(next)
  return lockState(next, now)
}

export async function clearFailures() {
  await writeRate({ failures: 0, lockLevel: 0, lockedUntil: 0 })
}

export async function requireSession(request) {
  if (!sessionValid(request)) return false
  const auth = await readAuth()
  return Boolean(auth?.hash)
}
