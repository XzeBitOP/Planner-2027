import { authCookies, hashPin, isPin, lockState, readRate } from './_lib/auth.js'
import { json, readBody } from './_lib/http.js'
import {
  MAX_PROFILES,
  cleanName,
  loadProfiles,
  newProfileId,
  normalizeAvatar,
  publicProfile,
  saveProfiles,
  validAvatar,
} from './_lib/profiles.js'

export async function GET() {
  const profiles = await loadProfiles()
  const listed = []
  for (const profile of profiles) {
    listed.push({ ...publicProfile(profile), ...lockState(await readRate(profile.id)) })
  }
  return json({ profiles: listed, limit: MAX_PROFILES })
}

export async function POST(request) {
  const profiles = await loadProfiles()
  if (profiles.length >= MAX_PROFILES) return json({ error: 'Five profiles is the limit' }, 409)

  const body = await readBody(request)
  const name = cleanName(body?.name)
  const avatar = body?.avatar
  if (!name) return json({ error: 'Add a name' }, 400)
  if (!validAvatar(avatar)) return json({ error: 'Choose an avatar' }, 400)
  if (!isPin(body?.pin) || body.pin !== body?.confirm) return json({ error: 'Enter the same 4-digit PIN twice' }, 400)

  const hashed = await hashPin(body.pin)
  const profile = {
    id: newProfileId(),
    name,
    avatar: normalizeAvatar(avatar),
    salt: hashed.salt,
    hash: hashed.hash,
    legacy: false,
    createdAt: Date.now(),
  }
  await saveProfiles([...profiles, profile])
  return json({ profile: publicProfile(profile) }, 200, authCookies(request, profile.id))
}
