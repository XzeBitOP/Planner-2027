import { requireProfile } from './_lib/auth.js'
import { json, readBody } from './_lib/http.js'
import { readJson, writeJson } from './_lib/store.js'

export async function GET(request) {
  const profile = await requireProfile(request)
  if (!profile) return json({ error: 'Sign in first' }, 401)
  const saved = await readJson(`p/${profile.id}/state`)
  if (!saved?.state) return json({ empty: true, updatedAt: 0, state: null })
  return json({ empty: false, updatedAt: saved.updatedAt || 0, state: saved.state })
}

export async function PUT(request) {
  const profile = await requireProfile(request)
  if (!profile) return json({ error: 'Sign in first' }, 401)
  const body = await readBody(request)
  const updatedAt = Number(body?.updatedAt)
  if (!body?.state || typeof body.state !== 'object' || !Number.isFinite(updatedAt)) {
    return json({ error: 'Missing planner state' }, 400)
  }

  const path = `p/${profile.id}/state`
  const saved = await readJson(path)
  if (saved?.state && Number(saved.updatedAt) > updatedAt) {
    return json({ empty: false, updatedAt: saved.updatedAt, state: saved.state, stale: true }, 409)
  }

  await writeJson(path, { state: body.state, updatedAt })
  return json({ empty: false, updatedAt, state: body.state })
}
