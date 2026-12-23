import { zValidator } from '@hono/zod-validator'
import { desc } from 'drizzle-orm'
import { Hono } from 'hono'
import { z } from 'zod'
import { previewNotes } from '../../db/schema'
import type { Env } from '../../runtime'

const createNoteBody = z.object({
  content: z.string().trim().min(1).max(280),
})

export const notes = new Hono<Env>()
  .get('/', async (c) => {
    const db = c.env.db
    if (!db) return c.json({ error: 'NOT_READY' }, 503)
    const rows = await db
      .select()
      .from(previewNotes)
      .orderBy(desc(previewNotes.createdAt))
      .limit(20)
    return c.json({ notes: rows }, 200)
  })
  .post(
    '/',
    zValidator('json', createNoteBody, (result, c) => {
      if (!result.success) return c.json({ error: 'BAD_REQUEST' }, 400)
    }),
    async (c) => {
      const db = c.env.db
      if (!db) return c.json({ error: 'NOT_READY' }, 503)
      const { content } = c.req.valid('json')
      const id = crypto.randomUUID()
      const [created] = await db.insert(previewNotes).values({ id, content }).returning()
      return c.json({ note: created }, 201)
    },
  )
