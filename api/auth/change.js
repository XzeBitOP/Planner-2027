import {
  clearFailures,
  hashPin,
  isPin,
  lockState,
  noteFailure,
  readAuth,
  readRate,
  requireSession,
  verifyPin,
  writeAuth,
} from '../_lib/auth.js'
import { json, readBody } from '../_lib/http.js'

export async function POST(request) {
  if (!(await requireSession(request))) return json({ error: 'Sign in first' }, 401)

  const locked = lockState(await readRate())
  if (locked.locked) return json({ error: 'Locked', ...locked }, 429)

  const body = await readBody(request)
  const auth = await readAuth()
  if (!isPin(body?.currentPin) || !(await verifyPin(body.currentPin, auth))) {
    const next = await noteFailure()
    if (next.locked) return json({ error: 'Locked', ...next }, 429)
    return json({ error: 'Wrong PIN', ...next }, 401)
  }
  if (!isPin(body?.pin) || body.pin !== body?.confirm) return json({ error: 'Enter the same 4-digit PIN twice' }, 400)

  await writeAuth(await hashPin(body.pin))
  await clearFailures()
  return json({ ok: true })
}
