import { hashPin, isPin, issueSession, readAuth, writeAuth } from '../_lib/auth.js'
import { json, readBody, sessionCookie } from '../_lib/http.js'

export async function POST(request) {
  const existing = await readAuth()
  if (existing?.hash) return json({ error: 'PIN already set' }, 409)

  const body = await readBody(request)
  const pin = body?.pin
  const confirm = body?.confirm
  if (!isPin(pin) || pin !== confirm) return json({ error: 'Enter the same 4-digit PIN twice' }, 400)

  await writeAuth(await hashPin(pin))
  const session = issueSession()
  return json({ ok: true, signedIn: true }, 200, { 'set-cookie': sessionCookie(request, session.token, session.maxAge) })
}
