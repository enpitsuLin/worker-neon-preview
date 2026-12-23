import { type FormEvent, useCallback, useEffect, useState } from 'react'

type VersionInfo = {
  gitCommit: string
  version: string
  builtAt: string
}

type Note = {
  id: string
  content: string
  createdAt: string
}

export function App() {
  const [version, setVersion] = useState<VersionInfo | null>(null)
  const [readyStatus, setReadyStatus] = useState<string>('loading')
  const [notes, setNotes] = useState<Note[]>([])
  const [content, setContent] = useState('')
  const [error, setError] = useState<string | null>(null)

  const loadNotes = useCallback(async () => {
    const res = await fetch('/api/v1/notes')
    if (!res.ok) {
      setError(`GET /api/v1/notes failed (${res.status})`)
      return
    }
    const data = (await res.json()) as { notes: Note[] }
    setNotes(data.notes)
  }, [])

  useEffect(() => {
    void fetch('/version.json')
      .then((res) => (res.ok ? (res.json() as Promise<VersionInfo>) : null))
      .then((data) => setVersion(data))
      .catch(() => setVersion(null))

    void fetch('/api/v1/health/ready')
      .then((res) => setReadyStatus(res.ok ? 'ok' : `error (${res.status})`))
      .catch(() => setReadyStatus('unreachable'))

    void loadNotes()
  }, [loadNotes])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!content.trim()) return
    setError(null)
    const res = await fetch('/api/v1/notes', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content }),
    })
    if (!res.ok) {
      setError(`POST /api/v1/notes failed (${res.status})`)
      return
    }
    setContent('')
    await loadNotes()
  }

  return (
    <main
      style={{
        fontFamily: 'system-ui, sans-serif',
        maxWidth: 640,
        margin: '40px auto',
        padding: '0 16px',
      }}
    >
      <h1>Workers + Neon PR Preview (PR #2 isolation test)</h1>
      <section>
        <h2>Status</h2>
        <ul>
          <li>
            Git Commit: <code>{version?.gitCommit ?? 'unknown'}</code>
          </li>
          <li>
            Built At: <code>{version?.builtAt ?? 'unknown'}</code>
          </li>
          <li>
            DB Ready: <code>{readyStatus}</code>
          </li>
        </ul>
      </section>
      <section>
        <h2>Branch Isolation Test (preview_notes)</h2>
        <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 8 }}>
          <input
            value={content}
            onChange={(event) => setContent(event.target.value)}
            placeholder="Write a marker note to this PR branch..."
            style={{ flex: 1, padding: 8 }}
          />
          <button type="submit">Add</button>
        </form>
        {error && <p style={{ color: 'crimson' }}>{error}</p>}
        <ul>
          {notes.map((note) => (
            <li key={note.id}>
              {note.content} <small>({note.createdAt})</small>
            </li>
          ))}
        </ul>
      </section>
    </main>
  )
}
