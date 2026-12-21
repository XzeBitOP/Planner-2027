import { authCookies, clearFailures, findProfile, isPin, lockState, noteFailure, readRate, verifyPin } from '../_lib/auth.js'
import { json, readBody } from '../_lib/http.js'
import { publicProfile } from '../_lib/profiles.js'

export async function POST(request) {
  const body = await readBody(request)
  const profile = await findProfile(body?.profileId)
  if (!profile) return json({ error: 'Profile not found' }, 404)

  const locked = lockState(await readRate(profile.id))
  if (locked.locked) return json({ error: 'Locked', ...locked }, 429)
  if (!isPin(body?.pin) || !(await verifyPin(body.pin, profile))) {
    const next = await noteFailure(profile.id)
    if (next.locked) return json({ error: 'Locked', ...next }, 429)
    return json({ error: 'Wrong PIN', ...next }, 401)
  }

  await clearFailures(profile.id)
  return json({ ok: true, profile: publicProfile(profile) }, 200, authCookies(request, profile.id))
}
