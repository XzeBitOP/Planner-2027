import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { readCookie, sessionCookie } from './http.js'
import { loadProfiles } from './profiles.js'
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

function sign(payload) {
  return createHmac('sha256', secret()).update(payload).digest('hex')
}

function safeEqual(left, right) {
  const a = Buffer.from(left)
  const b = Buffer.from(right)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function isPin(value) {
  return typeof value === 'string' && /^\d{4}$/.test(value)
}

export async function hashPin(pin) {
  const salt = randomBytes(16)
  const hash = await scrypt(pin, salt, 32)
  return { salt: salt.toString('hex'), hash: Buffer.from(hash).toString('hex') }
}

export async function verifyPin(pin, record) {
  if (!record?.salt || !record?.hash) return false
  const hash = Buffer.from(await scrypt(pin, Buffer.from(record.salt, 'hex'), 32))
  const expected = Buffer.from(record.hash, 'hex')
  return hash.length === expected.length && timingSafeEqual(hash, expected)
}

export function issueSession(profileId) {
  const exp = Date.now() + YEAR_SECONDS * 1000
  const nonce = randomBytes(16).toString('hex')
  const payload = `${exp}.${profileId}.${nonce}`
  return { token: `${payload}.${sign(payload)}`, maxAge: YEAR_SECONDS }
}

export function readSession(request) {
  const token = readCookie(request, 'planner_session')
  const parts = token.split('.')
  if (parts.length !== 4) return null
  const [exp, profileId, nonce, sig] = parts
  if (!/^\d+$/.test(exp) || Number(exp) < Date.now() || !profileId) return null
  if (!safeEqual(sig, sign(`${exp}.${profileId}.${nonce}`))) return null
  return profileId
}

export function readRemembered(request) {
  const token = readCookie(request, 'planner_remember')
  const split = token.lastIndexOf('.')
  if (split < 1) return []
  const payload = token.slice(0, split)
  const sig = token.slice(split + 1)
  if (!safeEqual(sig, sign(payload))) return []
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
    if (!parsed || Number(parsed.exp) < Date.now() || !Array.isArray(parsed.ids)) return []
    return parsed.ids.filter((id) => typeof id === 'string')
  } catch {
    return []
  }
}

export function rememberProfile(request, profileId) {
  const ids = [...new Set([...readRemembered(request), profileId])]
  const exp = Date.now() + YEAR_SECONDS * 1000
  const payload = Buffer.from(JSON.stringify({ ids, exp })).toString('base64url')
  return `${payload}.${sign(payload)}`
}

export function authCookies(request, profileId) {
  const session = issueSession(profileId)
  return [
    sessionCookie(request, 'planner_session', session.token, session.maxAge),
    sessionCookie(request, 'planner_remember', rememberProfile(request, profileId), session.maxAge),
  ]
}

export function clearSessionCookies(request, forget) {
  const cookies = [sessionCookie(request, 'planner_session', '', 0)]
  if (forget) cookies.push(sessionCookie(request, 'planner_remember', '', 0))
  return cookies
}

export async function findProfile(id) {
  const profiles = await loadProfiles()
  return profiles.find((profile) => profile.id === id) || null
}

export async function readRate(profileId) {
  return (await readJson(`p/${profileId}/rate`)) || { failures: 0, lockLevel: 0, lockedUntil: 0 }
}

export async function writeRate(profileId, rate) {
  await writeJson(`p/${profileId}/rate`, rate)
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

export async function noteFailure(profileId) {
  const rate = await readRate(profileId)
  const now = Date.now()
  const current = lockState(rate, now)
  if (current.locked) return current

  const failures = (Number(rate.failures) || 0) + 1
  if (failures < MAX_FAILURES) {
    const next = { failures, lockLevel: Number(rate.lockLevel) || 0, lockedUntil: 0 }
    await writeRate(profileId, next)
    return lockState(next, now)
  }

  const lockLevel = Number(rate.lockLevel) || 0
  const duration = LOCK_MS[Math.min(lockLevel, LOCK_MS.length - 1)]
  const next = { failures: 0, lockLevel: lockLevel + 1, lockedUntil: now + duration }
  await writeRate(profileId, next)
  return lockState(next, now)
}

export async function clearFailures(profileId) {
  await writeRate(profileId, { failures: 0, lockLevel: 0, lockedUntil: 0 })
}

export async function requireProfile(request) {
  const profileId = readSession(request)
  if (!profileId) return null
  return findProfile(profileId)
}
