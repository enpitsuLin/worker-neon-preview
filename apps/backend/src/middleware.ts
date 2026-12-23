import { createMiddleware } from 'hono/factory'
import type { Env } from './runtime'

export const assignRequestId = createMiddleware<Env>(async (c, next) => {
  const id = crypto.randomUUID()
  c.set('requestId', id)
  c.header('X-Request-Id', id)
  await next()
})

export const sameOrigin = createMiddleware<Env>(async (c, next) => {
  if (c.req.method !== 'GET' && c.req.method !== 'HEAD') {
    const fetchSite = c.req.header('Sec-Fetch-Site')
    if (
      c.req.header('Origin') !== c.env.origin ||
      (fetchSite !== undefined && fetchSite !== 'same-origin')
    ) {
      return c.json({ error: 'INVALID_ORIGIN' }, 403)
    }
  }
  await next()
})
