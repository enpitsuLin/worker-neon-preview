import type { PgAsyncDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'

type RequestLog = {
  requestId: string
  method: string
  route: string
  status: number
  durationMs: number
  error?: string
  errorCode?: string
}

export type Runtime = {
  origin: string
  readonly db: PgAsyncDatabase<PgQueryResultHKT> | null
  log: (entry: RequestLog) => void
}

export type AppVariables = {
  requestId: string
  loggedError?: unknown
}

export type Env = {
  Bindings: Runtime
  Variables: AppVariables
}

const safeErrorCode = /^[A-Za-z0-9_]{2,32}$/

function readSafeCode(value: unknown): string | undefined {
  if (typeof value !== 'object' || value === null) return undefined
  const code = (value as { code?: unknown }).code
  if (typeof code === 'string' && safeErrorCode.test(code)) return code
  return undefined
}

export function extractSafeError(error: unknown): { error: string; errorCode?: string } {
  if (error instanceof Error) {
    const errorCode = readSafeCode(error) ?? readSafeCode(error.cause)
    return { error: error.name, ...(errorCode ? { errorCode } : {}) }
  }
  return { error: 'UnknownError' }
}
