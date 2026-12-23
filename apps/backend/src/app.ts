import { Hono } from 'hono'
import { HTTPException } from 'hono/http-exception'
import { assignRequestId, sameOrigin } from './middleware'
import { health } from './modules/health/routes'
import { notes } from './modules/notes/routes'
import { type Env, extractSafeError } from './runtime'

export function createApp() {
  const root = new Hono<Env>()
  root.use(assignRequestId)
  root.use(async (c, next) => {
    const start = performance.now()
    await next()
    const errorSource = c.error ?? c.get('loggedError')
    const errorMeta = errorSource ? extractSafeError(errorSource) : {}
    c.env.log({
      requestId: c.var.requestId,
      method: c.req.method,
      route: c.req.routePath,
      status: c.res.status,
      durationMs: Math.round(performance.now() - start),
      ...errorMeta,
    })
  })
  root.use(sameOrigin)
  root.notFound((c) => c.json({ error: 'NOT_FOUND' }, 404))
  root.onError((error, c) => {
    if (error instanceof HTTPException && error.status >= 400 && error.status < 500) {
      return c.json({ error: 'CLIENT_ERROR' }, error.status)
    }
    return c.json({ error: 'INTERNAL_ERROR' }, 500)
  })

  const app = root.basePath('/api/v1')
  return app.route('/health', health).route('/notes', notes)
}
