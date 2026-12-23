import { z } from 'zod'

export const databaseUrl = z.url({ protocol: /^postgres(ql)?$/ })

export const runtimeConfig = z.object({ DATABASE_URL: databaseUrl })
