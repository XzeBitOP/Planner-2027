import { findProfile, lockState, readRate, readRemembered, readSession } from '../_lib/auth.js'
import { json } from '../_lib/http.js'
import { loadProfiles, publicProfile } from '../_lib/profiles.js'

export async function GET(request) {
  const profiles = await loadProfiles()
  const profileId = readSession(request)
  const profile = profileId ? await findProfile(profileId) : null
  const lock = profile ? lockState(await readRate(profile.id)) : lockState(null)
  return json({
    pinSet: profiles.length > 0,
    signedIn: Boolean(profile),
    profile: profile ? publicProfile(profile) : null,
    remembered: readRemembered(request).filter((id) => profiles.some((item) => item.id === id)),
    ...lock,
  })
}
