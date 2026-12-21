import { authCookies, findProfile, readRemembered } from '../_lib/auth.js'
import { json, readBody } from '../_lib/http.js'
import { publicProfile } from '../_lib/profiles.js'

export async function POST(request) {
  const body = await readBody(request)
  const profile = await findProfile(body?.profileId)
  if (!profile) return json({ error: 'Profile not found' }, 404)
  if (!readRemembered(request).includes(profile.id)) return json({ error: 'PIN required' }, 401)
  return json({ ok: true, profile: publicProfile(profile) }, 200, authCookies(request, profile.id))
}
