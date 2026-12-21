import { json } from '../_lib/http.js'

export async function POST() {
  return json({ error: 'Create a profile instead' }, 410)
}
