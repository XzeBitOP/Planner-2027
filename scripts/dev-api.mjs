import http from 'node:http'

const routes = {
  'GET /api/auth/status': () => import('../api/auth/status.js'),
  'POST /api/auth/setup': () => import('../api/auth/setup.js'),
  'POST /api/auth/login': () => import('../api/auth/login.js'),
  'POST /api/auth/resume': () => import('../api/auth/resume.js'),
  'POST /api/auth/logout': () => import('../api/auth/logout.js'),
  'POST /api/auth/change': () => import('../api/auth/change.js'),
  'GET /api/profiles': () => import('../api/profiles.js'),
  'POST /api/profiles': () => import('../api/profiles.js'),
  'POST /api/profiles/update': () => import('../api/profiles/update.js'),
  'POST /api/profiles/delete': () => import('../api/profiles/delete.js'),
  'GET /api/sync': () => import('../api/sync.js'),
  'PUT /api/sync': () => import('../api/sync.js'),
  'GET /api/assistant': () => import('../api/assistant.js'),
  'POST /api/assistant': () => import('../api/assistant.js'),
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url || '/', 'http://127.0.0.1')
    const load = routes[`${req.method} ${url.pathname}`]
    if (!load) {
      res.writeHead(404, { 'content-type': 'application/json' })
      res.end(JSON.stringify({ error: 'Not found' }))
      return
    }
    const mod = await load()
    const handler = mod[req.method]
    const chunks = []
    for await (const chunk of req) chunks.push(chunk)
    const body = Buffer.concat(chunks)
    const headers = new Headers()
    for (const [key, value] of Object.entries(req.headers)) {
      if (typeof value === 'string') headers.set(key, value)
    }
    const request = new Request(`http://127.0.0.1${url.pathname}`, {
      method: req.method,
      headers,
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : body,
    })
    const response = await handler(request)
    const outHeaders = {}
    response.headers.forEach((value, key) => {
      if (key !== 'set-cookie') outHeaders[key] = value
    })
    const cookies = typeof response.headers.getSetCookie === 'function' ? response.headers.getSetCookie() : []
    if (cookies.length) outHeaders['set-cookie'] = cookies
    res.writeHead(response.status, outHeaders)
    res.end(Buffer.from(await response.arrayBuffer()))
  } catch (error) {
    console.error(error)
    res.writeHead(500, { 'content-type': 'application/json' })
    res.end(JSON.stringify({ error: 'Server error' }))
  }
})

server.listen(8787, '127.0.0.1', () => {
  console.log('planner api on http://127.0.0.1:8787')
})
