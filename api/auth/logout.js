import { clearSessionCookie, json } from '../_lib/http.js'

export async function POST(request) {
  return json({ ok: true, signedIn: false }, 200, { 'set-cookie': clearSessionCookie(request) })
}
