import { mkdir, readFile, unlink, writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { del, get, put } from '@vercel/blob'

function envName() {
  return process.env.VERCEL_ENV || 'development'
}

function blobPath(name) {
  return `planner/${envName()}/${name}.json`
}

function localPath(name) {
  return join(process.cwd(), '.data', envName(), `${name}.json`)
}

function useBlob() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID)
}

export async function readJson(name) {
  if (!useBlob()) {
    try {
      return JSON.parse(await readFile(localPath(name), 'utf8'))
    } catch (error) {
      if (error && error.code === 'ENOENT') return null
      throw error
    }
  }

  const result = await get(blobPath(name), { access: 'private', useCache: false })
  if (!result || result.statusCode !== 200 || !result.stream) return null
  const text = await new Response(result.stream).text()
  return text ? JSON.parse(text) : null
}

export async function writeJson(name, value) {
  const body = JSON.stringify(value)
  if (!useBlob()) {
    const file = localPath(name)
    await mkdir(dirname(file), { recursive: true })
    await writeFile(file, body)
    return
  }

  await put(blobPath(name), body, {
    access: 'private',
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: 'application/json',
    cacheControlMaxAge: 60,
  })
}

export async function deleteJson(name) {
  if (!useBlob()) {
    try {
      await unlink(localPath(name))
    } catch (error) {
      if (!error || error.code !== 'ENOENT') throw error
    }
    return
  }
  await del(blobPath(name))
}
