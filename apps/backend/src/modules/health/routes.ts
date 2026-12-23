import { zValidator } from '@hono/zod-validator'
import { Hono } from 'hono'
import { z } from 'zod'
import type { Env } from '../../runtime'

const probeParams = z.object({ probe: z.enum(['live', 'ready']) })

export const health = new Hono<Env>().get(
  '/:probe',
  zValidator('param', probeParams, (result, c) => {
    if (!result.success) return c.json({ error: 'UNKNOWN_PROBE' }, 404)
  }),
  async (c) => {
    if (c.req.valid('param').probe === 'ready') {
      const db = c.env.db
      if (!db) return c.json({ error: 'NOT_READY' }, 503)
      try {
        await db.execute('select 1')
      } catch (error) {
        c.set('loggedError', error)
        return c.json({ error: 'DATABASE_UNAVAILABLE' }, 503)
      }
    }
    return c.json({ status: 'ok' }, 200)
  },
)
