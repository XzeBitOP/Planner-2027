export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      ...headers,
    },
  })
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

export function sessionCookie(request, value, maxAge) {
  const forwarded = request.headers.get('x-forwarded-proto')
  const proto = forwarded || new URL(request.url).protocol.replace(':', '')
  const secure = proto === 'https' ? '; Secure' : ''
  return `planner_session=${value}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${maxAge}${secure}`
}

export function clearSessionCookie(request) {
  return sessionCookie(request, '', 0)
}
