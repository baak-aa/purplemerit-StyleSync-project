import { useEffect, useState } from 'react'

const DEFAULT_TOKENS = {
  colors: {
    primary: '#2563eb',
    secondary: '#1e293b',
  },
  typography: {
    fontFamily: 'Inter, sans-serif',
    baseSize: '16px',
  },
  spacing: {
    base: 8,
  },
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || ''

const isValidHttpUrl = (value) => {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

function SnapshotCard({ snapshot }) {
  const styles = {
    '--color-primary': snapshot.tokens.colors.primary,
    '--color-secondary': snapshot.tokens.colors.secondary,
    '--font-family': snapshot.tokens.typography.fontFamily,
    '--font-base': snapshot.tokens.typography.baseSize,
    '--spacing-md': `${snapshot.tokens.spacing.base}px`,
  }

  return (
    <article style={styles} className="rounded-xl border border-slate-200 bg-white p-4 shadow-md">
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-slate-900">{snapshot.label}</p>
        <p className="text-xs text-slate-500">{snapshot.savedAt}</p>
      </div>
      <div className="mt-3 flex gap-2">
        <span className="h-7 w-7 rounded-md border border-slate-200" style={{ backgroundColor: 'var(--color-primary)' }} />
        <span className="h-7 w-7 rounded-md border border-slate-200" style={{ backgroundColor: 'var(--color-secondary)' }} />
      </div>
      <div className="mt-3 text-xs text-slate-600" style={{ fontFamily: 'var(--font-family)', fontSize: 'var(--font-base)' }}>
        <p>Font: {snapshot.tokens.typography.fontFamily}</p>
        <p>Base size: {snapshot.tokens.typography.baseSize}</p>
        <p>Spacing: {snapshot.tokens.spacing.base}px</p>
      </div>
      <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 p-3" style={{ fontFamily: 'var(--font-family)' }}>
        <button className="mini-btn-primary">Button</button>
        <div className="mini-card mt-3">
          <p className="mini-h2">Card</p>
          <p className="mini-caption">Mini preview</p>
        </div>
      </div>
    </article>
  )
}

function App() {
  const [url, setUrl] = useState('https://example.com')
  const [isLoading, setIsLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [warningMessage, setWarningMessage] = useState('')
  const [isLocked, setIsLocked] = useState(false)
  const [previewInput, setPreviewInput] = useState('Sample text')
  const [hasAnalyzed, setHasAnalyzed] = useState(false)
  const [snapshots, setSnapshots] = useState([])
  const [extractedTokens, setExtractedTokens] = useState(DEFAULT_TOKENS)
  const [editedTokens, setEditedTokens] = useState(DEFAULT_TOKENS)

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--color-primary', editedTokens.colors.primary)
    root.style.setProperty('--color-secondary', editedTokens.colors.secondary)
    root.style.setProperty('--font-family', editedTokens.typography.fontFamily)
    root.style.setProperty('--font-base', editedTokens.typography.baseSize)
    root.style.setProperty('--spacing-md', `${editedTokens.spacing.base}px`)
  }, [editedTokens])

  const updateToken = (path, value) => {
    if (isLocked) return

    const [section, key] = path
    setEditedTokens((current) => ({
      ...current,
      [section]: {
        ...current[section],
        [key]: value,
      },
    }))
  }

  const analyzeSite = async () => {
    if (!isValidHttpUrl(url)) {
      setErrorMessage('Invalid URL. Please enter a valid website.')
      setWarningMessage('')
      return
    }

    setIsLoading(true)
    setErrorMessage('')
    setWarningMessage('')

    try {
      const response = await fetch(`${API_BASE}/analyze`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.error || 'Extraction failed')
      }

      setExtractedTokens(data)
      setEditedTokens(data)
      setHasAnalyzed(true)

      if (data.fallback) {
        setWarningMessage('This site blocked extraction. Showing fallback tokens.')
      }
    } catch {
      setWarningMessage('This site blocked extraction. Showing fallback tokens.')
      setEditedTokens(DEFAULT_TOKENS)
      setExtractedTokens(DEFAULT_TOKENS)
      setHasAnalyzed(true)
    } finally {
      setIsLoading(false)
    }
  }

  const saveSnapshot = () => {
    if (!hasAnalyzed) {
      setErrorMessage('Run Analyze first, then save a snapshot.')
      return
    }

    const next = {
      id: crypto.randomUUID(),
      label: new URL(url).hostname,
      savedAt: new Date().toLocaleString(),
      previewInput,
      tokens: JSON.parse(JSON.stringify(editedTokens)),
    }

    setSnapshots((current) => [next, ...current].slice(0, 6))
    setErrorMessage('')
  }

  const exportAsJson = () => {
    const blob = new Blob([JSON.stringify(editedTokens, null, 2)], {
      type: 'application/json',
    })

    const downloadUrl = window.URL.createObjectURL(blob)
    const anchor = document.createElement('a')
    anchor.href = downloadUrl
    anchor.download = 'stylesync-tokens.json'
    anchor.click()
    window.URL.revokeObjectURL(downloadUrl)
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 text-slate-900">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-4">
        <header className="rounded-xl bg-white p-4 shadow-md">
          <h1 className="text-3xl font-semibold tracking-tight text-slate-900">StyleSync</h1>
          <p className="mt-1 text-sm text-slate-600">Extract style tokens and preview edits in real time with CSS variables.</p>
          <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto_auto]">
            <input
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              className="h-11 rounded-xl border border-slate-300 px-4 text-sm outline-none transition-all duration-200 focus:border-sky-500 focus:ring-4 focus:ring-sky-100"
              placeholder="https://example.com"
            />
            <button
              onClick={analyzeSite}
              disabled={isLoading}
              className="h-11 rounded-xl bg-sky-600 px-5 text-sm font-medium text-white transition-all duration-200 hover:scale-105 hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isLoading ? 'Analyzing...' : 'Analyze'}
            </button>
            <button
              onClick={saveSnapshot}
              className="h-11 rounded-xl border border-slate-300 bg-white px-5 text-sm font-medium text-slate-800 transition-all duration-200 hover:scale-105 hover:bg-slate-50"
            >
              Save Snapshot
            </button>
          </div>
        </header>

        {errorMessage ? (
          <section className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800 shadow-md">
            <p className="text-sm font-medium">⚠️ {errorMessage}</p>
          </section>
        ) : null}

        {warningMessage ? (
          <section className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-rose-800 shadow-md">
            <p className="text-sm font-medium">⚠️ {warningMessage}</p>
          </section>
        ) : null}

        <section className="grid gap-4 lg:grid-cols-[360px_1fr]">
          <aside className="rounded-xl bg-white p-4 shadow-md">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Token Editor</h2>
              <button
                onClick={() => setIsLocked((v) => !v)}
                className={`flex items-center gap-2 rounded-full px-2 py-1 text-xs transition-all duration-200 ${isLocked ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'}`}
              >
                <span className={`h-4 w-8 rounded-full p-0.5 transition-all duration-200 ${isLocked ? 'bg-slate-600' : 'bg-slate-300'}`}>
                  <span className={`block h-3 w-3 rounded-full bg-white transition-all duration-200 ${isLocked ? 'translate-x-4' : 'translate-x-0'}`} />
                </span>
                {isLocked ? 'Locked' : 'Unlocked'}
              </button>
            </div>

            {isLoading ? (
              <div className="space-y-3">
                <div className="h-10 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-10 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-10 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-10 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-10 animate-pulse rounded-lg bg-slate-200" />
              </div>
            ) : (
              <div className="space-y-4">
                <label className="token-field">
                  <span>Primary color</span>
                  <input
                    type="color"
                    value={editedTokens.colors.primary}
                    onChange={(event) => updateToken(['colors', 'primary'], event.target.value)}
                    disabled={isLocked}
                  />
                </label>
                <label className="token-field">
                  <span>Secondary color</span>
                  <input
                    type="color"
                    value={editedTokens.colors.secondary}
                    onChange={(event) => updateToken(['colors', 'secondary'], event.target.value)}
                    disabled={isLocked}
                  />
                </label>
                <label className="token-field">
                  <span>Font family</span>
                  <input
                    type="text"
                    value={editedTokens.typography.fontFamily}
                    onChange={(event) => updateToken(['typography', 'fontFamily'], event.target.value)}
                    disabled={isLocked}
                  />
                </label>
                <label className="token-field">
                  <span>Font size</span>
                  <input
                    type="text"
                    value={editedTokens.typography.baseSize}
                    onChange={(event) => updateToken(['typography', 'baseSize'], event.target.value)}
                    disabled={isLocked}
                  />
                </label>
                <label className="token-field">
                  <span>Spacing ({editedTokens.spacing.base}px)</span>
                  <input
                    type="range"
                    min="4"
                    max="40"
                    step="1"
                    value={editedTokens.spacing.base}
                    onChange={(event) => updateToken(['spacing', 'base'], Number(event.target.value))}
                    disabled={isLocked}
                  />
                </label>
                <button
                  onClick={exportAsJson}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm text-slate-700 transition-all duration-200 hover:scale-105 hover:bg-slate-50"
                >
                  Export Tokens JSON
                </button>
              </div>
            )}
          </aside>

          <section className="rounded-xl bg-white p-4 shadow-md">
            {isLoading ? (
              <div className="space-y-3">
                <div className="h-9 w-1/3 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-5 w-3/4 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-11 animate-pulse rounded-lg bg-slate-200" />
                <div className="h-24 animate-pulse rounded-lg bg-slate-200" />
              </div>
            ) : (
              <div className="preview-stack">
                <h2 className="preview-h1">Live Preview</h2>
                <h3 className="preview-h2">Component set</h3>
                <p className="preview-body">All components below consume CSS variables and update instantly.</p>

                <div className="preview-actions">
                  <button className="preview-button-primary">Primary</button>
                  <button className="preview-button-secondary">Secondary</button>
                  <button className="preview-button-ghost">Ghost</button>
                </div>

                <div className="preview-grid md:grid-cols-2">
                  <div>
                    <label className="preview-label">Input Field</label>
                    <input
                      className="preview-input"
                      value={previewInput}
                      onChange={(event) => setPreviewInput(event.target.value)}
                      placeholder="Type for preview"
                    />
                    <p className="preview-caption">Caption: Focus ring and spacing come from tokens.</p>
                  </div>
                  <article className="preview-card">
                    <h4 className="preview-h2">Card Title</h4>
                    <p className="preview-body">Rounded corners, shadow, and padding are token-driven.</p>
                    <p className="preview-caption">Caption text style</p>
                  </article>
                </div>
              </div>
            )}
          </section>
        </section>

        <section className="rounded-xl bg-white p-4 shadow-md">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-lg font-semibold">Saved Snapshots</h2>
            <p className="text-xs text-slate-500">Store and compare up to 6 snapshots (minimum 3 supported)</p>
          </div>
          {snapshots.length === 0 ? (
            <p className="text-sm text-slate-500">No snapshots yet. Analyze a URL and click Save Snapshot.</p>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {snapshots.map((snapshot) => (
                <SnapshotCard key={snapshot.id} snapshot={snapshot} />
              ))}
            </div>
          )}
        </section>

        <section className="rounded-xl bg-white p-4 shadow-md">
          <h2 className="text-sm font-semibold text-slate-800">Current Extracted Tokens</h2>
          <pre className="mt-2 overflow-auto rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
            {JSON.stringify(extractedTokens, null, 2)}
          </pre>
        </section>
      </div>
    </main>
  )
}

export default App
