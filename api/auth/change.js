import {
  clearFailures,
  hashPin,
  isPin,
  lockState,
  noteFailure,
  readRate,
  requireProfile,
  verifyPin,
} from '../_lib/auth.js'
import { json, readBody } from '../_lib/http.js'
import { loadProfiles, saveProfiles } from '../_lib/profiles.js'

export async function POST(request) {
  const current = await requireProfile(request)
  if (!current) return json({ error: 'Sign in first' }, 401)

  const locked = lockState(await readRate(current.id))
  if (locked.locked) return json({ error: 'Locked', ...locked }, 429)

  const body = await readBody(request)
  if (!isPin(body?.currentPin) || !(await verifyPin(body.currentPin, current))) {
    const next = await noteFailure(current.id)
    if (next.locked) return json({ error: 'Locked', ...next }, 429)
    return json({ error: 'Wrong PIN', ...next }, 401)
  }
  if (!isPin(body?.pin) || body.pin !== body?.confirm) return json({ error: 'Enter the same 4-digit PIN twice' }, 400)

  const hashed = await hashPin(body.pin)
  const profiles = await loadProfiles()
  await saveProfiles(profiles.map((profile) => (
    profile.id === current.id ? { ...profile, salt: hashed.salt, hash: hashed.hash } : profile
  )))
  await clearFailures(current.id)
  return json({ ok: true })
}
