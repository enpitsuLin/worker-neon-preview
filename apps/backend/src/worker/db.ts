import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'

export function createNeonDatabase(connectionString: string) {
  const pool = new Pool({ connectionString, max: 1 })
  return drizzle({ client: pool, jit: false })
}
