import { randomBytes } from 'node:crypto'
import { deleteJson, readJson, writeJson } from './store.js'

export const MAX_PROFILES = 5
export const AVATARS = ['sun', 'moon', 'leaf', 'wave', 'star', 'flame', 'mountain', 'bird', 'bloom', 'orbit']

export function cleanName(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').slice(0, 24) : ''
}

export function validAvatar(value) {
  return AVATARS.includes(value)
}

export async function migrateLegacy() {
  const existing = await readJson('profiles')
  if (existing && Array.isArray(existing.profiles)) return existing

  const auth = await readJson('auth')
  if (!auth?.hash || !auth?.salt) {
    const empty = { profiles: [] }
    return empty
  }

  const id = 'kenil'
  const profile = {
    id,
    name: 'Kenil',
    avatar: 'sun',
    salt: auth.salt,
    hash: auth.hash,
    legacy: true,
    createdAt: Date.now(),
  }
  const state = await readJson('state')
  const rate = await readJson('rate')
  if (state) await writeJson(`p/${id}/state`, state)
  if (rate) await writeJson(`p/${id}/rate`, rate)
  const saved = { profiles: [profile], migratedAt: Date.now() }
  await writeJson('profiles', saved)
  return saved
}

export async function loadProfiles() {
  const saved = await migrateLegacy()
  return Array.isArray(saved.profiles) ? saved.profiles : []
}

export async function saveProfiles(profiles) {
  await writeJson('profiles', { profiles, updatedAt: Date.now() })
}

export function publicProfile(profile) {
  return {
    id: profile.id,
    name: profile.name,
    avatar: profile.avatar,
    legacy: Boolean(profile.legacy),
  }
}

export function newProfileId() {
  return randomBytes(6).toString('hex')
}

export async function deleteProfileData(id) {
  await deleteJson(`p/${id}/state`)
  await deleteJson(`p/${id}/rate`)
}
