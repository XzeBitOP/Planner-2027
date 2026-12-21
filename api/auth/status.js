import { lockState, readAuth, readRate, sessionValid } from '../_lib/auth.js'
import { json } from '../_lib/http.js'

export async function GET(request) {
  const auth = await readAuth()
  const rate = await readRate()
  const lock = lockState(rate)
  return json({
    pinSet: Boolean(auth?.hash),
    signedIn: Boolean(auth?.hash) && sessionValid(request),
    ...lock,
  })
}
