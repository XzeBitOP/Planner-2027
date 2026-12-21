export function json(data, status = 200, cookies = []) {
  const headers = new Headers({
    'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store',
  })
  for (const cookie of cookies) headers.append('set-cookie', cookie)
  return new Response(JSON.stringify(data), { status, headers })
}

export async function readBody(request) {
  try {
    return await request.json()
  } catch {
    return null
  }
}

export function readCookie(request, name) {
  const raw = request.headers.get('cookie') || ''
  for (const part of raw.split(';')) {
    const [key, ...rest] = part.trim().split('=')
    if (key === name) return decodeURIComponent(rest.join('='))
  }
  return ''
}

export function sessionCookie(request, name, value, maxAge) {
  const forwarded = request.headers.get('x-forwarded-proto')
  const proto = forwarded || new URL(request.url).protocol.replace(':', '')
  const secure = proto === 'https' ? '; Secure' : ''
  return `${name}=${encodeURIComponent(value)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`
}
