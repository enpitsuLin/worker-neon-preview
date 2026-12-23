import { createApp } from '../app'
import { runtimeConfig } from '../config'
import { extractSafeError } from '../runtime'
import { createNeonDatabase } from './db'

const app = createApp()

export default {
  async fetch(request, env, ctx) {
    const config = runtimeConfig.safeParse(env)
    // WebSocket connections cannot be shared between Worker requests.
    let db: ReturnType<typeof createNeonDatabase> | undefined
    try {
      return await app.fetch(request, {
        origin: new URL(request.url).origin,
        get db() {
          if (!config.success) return null
          db ??= createNeonDatabase(config.data.DATABASE_URL)
          return db
        },
        log(entry) {
          if (entry.status >= 500) console.error(entry)
          else console.info(entry)
        },
      })
    } finally {
      if (db) {
        const client = db.$client
        ctx.waitUntil(
          client.end().catch((error) => {
            console.error({
              ...extractSafeError(error),
              message: 'Failed to close Neon pool',
            })
          }),
        )
      }
    }
  },
} satisfies ExportedHandler<Cloudflare.Env>
