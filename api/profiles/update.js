import {
  clearFailures,
  hashPin,
  isPin,
  lockState,
  noteFailure,
  readRate,
  verifyPin,
} from '../_lib/auth.js'
import { json, readBody } from '../_lib/http.js'
import { cleanName, loadProfiles, normalizeAvatar, publicProfile, saveProfiles, validAvatar } from '../_lib/profiles.js'

export async function POST(request) {
  const body = await readBody(request)
  const profiles = await loadProfiles()
  const profile = profiles.find((item) => item.id === body?.profileId)
  if (!profile) return json({ error: 'Profile not found' }, 404)

  const locked = lockState(await readRate(profile.id))
  if (locked.locked) return json({ error: 'Locked', ...locked }, 429)
  if (!isPin(body?.currentPin) || !(await verifyPin(body.currentPin, profile))) {
    const next = await noteFailure(profile.id)
    if (next.locked) return json({ error: 'Locked', ...next }, 429)
    return json({ error: 'Wrong PIN', ...next }, 401)
  }

  const name = body?.name == null ? profile.name : cleanName(body.name)
  const avatar = body?.avatar == null ? normalizeAvatar(profile.avatar) : body.avatar
  if (!name) return json({ error: 'Add a name' }, 400)
  if (!validAvatar(avatar)) return json({ error: 'Choose an avatar' }, 400)

  let salt = profile.salt
  let hash = profile.hash
  if (body?.pin || body?.confirm) {
    if (!isPin(body.pin) || body.pin !== body.confirm) return json({ error: 'Enter the same 4-digit PIN twice' }, 400)
    const hashed = await hashPin(body.pin)
    salt = hashed.salt
    hash = hashed.hash
  }

  const next = { ...profile, name, avatar: normalizeAvatar(avatar), salt, hash }
  await saveProfiles(profiles.map((item) => (item.id === profile.id ? next : item)))
  await clearFailures(profile.id)
  return json({ profile: publicProfile(next) })
}
