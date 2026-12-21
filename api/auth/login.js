import { clearFailures, isPin, issueSession, lockState, noteFailure, readAuth, readRate, verifyPin } from '../_lib/auth.js'
import { json, readBody, sessionCookie } from '../_lib/http.js'

export async function POST(request) {
  const auth = await readAuth()
  if (!auth?.hash) return json({ error: 'No PIN set', pinSet: false }, 409)

  const locked = lockState(await readRate())
  if (locked.locked) return json({ error: 'Locked', ...locked }, 429)

  const body = await readBody(request)
  if (!isPin(body?.pin) || !(await verifyPin(body.pin, auth))) {
    const next = await noteFailure()
    if (next.locked) return json({ error: 'Locked', ...next }, 429)
    return json({ error: 'Wrong PIN', ...next }, 401)
  }

  await clearFailures()
  const session = issueSession()
  return json({ ok: true, signedIn: true }, 200, { 'set-cookie': sessionCookie(request, session.token, session.maxAge) })
}
