declare namespace Cloudflare {
  interface GlobalProps {
    mainModule: typeof import('./index')
  }

  interface Env {
    DATABASE_URL?: string
  }
}
