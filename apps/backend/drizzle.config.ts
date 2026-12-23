import { existsSync } from 'node:fs'
import { defineConfig } from 'drizzle-kit'
import { databaseUrl } from './src/config'

if (existsSync('.env')) process.loadEnvFile()

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema/index.ts',
  out: './drizzle',
  ...(process.env.MIGRATION_DATABASE_URL && {
    dbCredentials: { url: databaseUrl.parse(process.env.MIGRATION_DATABASE_URL) },
  }),
})
