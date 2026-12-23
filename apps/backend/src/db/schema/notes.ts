import { index, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const previewNotes = pgTable(
  'preview_notes',
  {
    id: text('id').primaryKey(),
    content: text('content').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index('preview_notes_created_at_idx').on(table.createdAt)],
)
