import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

function resolveGitCommit(): string {
  const envCommit = process.env.VITE_GIT_COMMIT?.trim() || process.env.GIT_COMMIT?.trim()
  if (envCommit) {
    return envCommit
  }

  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: import.meta.dirname,
      encoding: 'utf8',
    }).trim()
  } catch {
    return 'unknown'
  }
}

function versionJsonPlugin(): Plugin {
  const commit = resolveGitCommit()
  const versionContent = `${JSON.stringify(
    {
      gitCommit: commit,
      version: commit === 'unknown' ? '' : `dev-${commit.slice(0, 7)}`,
      builtAt: new Date().toISOString(),
    },
    null,
    2,
  )}\n`

  return {
    name: 'version-json',

    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== '/version.json') return next()
        res.writeHead(200, {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'no-store',
          'Content-Length': Buffer.byteLength(versionContent).toString(),
        })
        res.end(versionContent)
      })
    },

    closeBundle() {
      try {
        const outFile = resolve(import.meta.dirname, 'dist', 'version.json')
        writeFileSync(outFile, versionContent)
      } catch {
        // dist/ may not exist in typecheck-only runs
      }
    },
  }
}

export default defineConfig({
  plugins: [versionJsonPlugin(), react()],
  server: {
    port: 3000,
    proxy: {
      '^/api/v1(?:/|[?]|$)': {
        target: 'http://localhost:8787',
        changeOrigin: true,
      },
    },
  },
})
