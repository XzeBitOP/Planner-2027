import { clearSessionCookies } from '../_lib/auth.js'
import { json, readBody } from '../_lib/http.js'

export async function POST(request) {
  const body = await readBody(request)
  return json({ ok: true }, 200, clearSessionCookies(request, body?.forget === true))
}
