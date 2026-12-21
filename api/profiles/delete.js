import { clearSessionCookies, isPin, lockState, noteFailure, readRate, readSession, verifyPin } from '../_lib/auth.js'
import { json, readBody } from '../_lib/http.js'
import { deleteProfileData, loadProfiles, saveProfiles } from '../_lib/profiles.js'

export async function POST(request) {
  const body = await readBody(request)
  if (body?.confirm !== true) return json({ error: 'Confirm the delete' }, 400)

  const profiles = await loadProfiles()
  const profile = profiles.find((item) => item.id === body?.profileId)
  if (!profile) return json({ error: 'Profile not found' }, 404)

  const locked = lockState(await readRate(profile.id))
  if (locked.locked) return json({ error: 'Locked', ...locked }, 429)
  if (!isPin(body?.pin) || !(await verifyPin(body.pin, profile))) {
    const next = await noteFailure(profile.id)
    if (next.locked) return json({ error: 'Locked', ...next }, 429)
    return json({ error: 'Wrong PIN', ...next }, 401)
  }

  await saveProfiles(profiles.filter((item) => item.id !== profile.id))
  await deleteProfileData(profile.id)
  const cookies = readSession(request) === profile.id ? clearSessionCookies(request, false) : []
  return json({ ok: true }, 200, cookies)
}
