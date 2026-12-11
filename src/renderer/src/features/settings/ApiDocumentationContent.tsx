import { useEffect, useState } from 'react'
import { Check, Copy, ExternalLink } from 'lucide-react'
import { todoozyApiGuide } from '../../../../shared/todoozyApiGuide'

export function ApiDocumentationContent({ origin }: { origin: string }): React.JSX.Element {
  const guide = todoozyApiGuide(origin)
  const [copyState, setCopyState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const [availability, setAvailability] = useState<'checking' | 'live' | 'earlier' | 'unavailable'>('checking')

  useEffect(() => {
    let active = true
    const request = new AbortController()
    const timeout = setTimeout(() => request.abort(), 6_000)
    void fetch(guide.specification, { signal: request.signal }).then(async response => {
      if (!response.ok) throw new Error('Specification unavailable')
      const { paths } = await response.json() as { paths: Record<string, unknown> }
      if (active) setAvailability(paths && Object.hasOwn(paths, '/actions/project_changes') &&
        Object.hasOwn(paths, '/actions/batch_update_tasks') ? 'live' : 'earlier')
    }).catch(() => {
      if (active) setAvailability('unavailable')
    }).finally(() => clearTimeout(timeout))
    return () => {
      active = false
      clearTimeout(timeout)
      request.abort()
    }
  }, [guide.specification])

  async function copyGuide(): Promise<void> {
    try {
      await navigator.clipboard.writeText(guide.text)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  return (
    <section aria-labelledby="todoozy-api-docs" className="space-y-4 select-text">
      <div>
        <h3 id="todoozy-api-docs" className="text-sm font-semibold">ToDoozy API</h3>
        <p className="mt-1 text-xs text-muted">
          Copy the guide for Claude and configure a scoped integration token in your integration’s credential settings.
        </p>
        <code className="mt-2 block break-all text-[11px] text-muted">{guide.baseUrl}</code>
        <p aria-live="polite" className="mt-1 text-[11px] text-muted">
          {availability === 'checking' && 'Checking the live API…'}
          {availability === 'live' && 'Both shared sync actions are live.'}
          {availability === 'earlier' && 'The live API is on an earlier version.'}
          {availability === 'unavailable' && 'Live API availability could not be verified.'}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => { void copyGuide() }}
          className="inline-flex items-center gap-2 rounded-lg border border-accent/30 px-3 py-1.5 text-xs font-medium text-accent hover:bg-accent/10">
          {copyState === 'copied' ? <Check size={14} /> : <Copy size={14} />}
          {copyState === 'copied' ? 'Copied for Claude' : 'Copy for Claude'}
        </button>
        <a href={guide.specification} target="_blank" rel="noreferrer"
          className="inline-flex items-center gap-2 rounded-lg border border-border px-3 py-1.5 text-xs text-muted hover:bg-foreground/6">
          Full OpenAPI specification <ExternalLink size={13} />
        </a>
      </div>
      {copyState === 'failed' && <p role="status" className="text-xs text-danger">Clipboard unavailable. Select and copy the guide below.</p>}
      <details className="rounded-lg border border-border p-3" open>
        <summary className="cursor-pointer text-xs font-medium">Project changes</summary>
        <code className="mt-3 block text-[11px] text-accent">POST /actions/project_changes</code>
        <p className="mt-1 text-xs text-muted">Read a project snapshot, then reuse the returned cursor to read changes and removals.</p>
        <pre className="mt-2 overflow-auto text-[11px]">{guide.snapshot}</pre>
      </details>
      <details className="rounded-lg border border-border p-3" open>
        <summary className="cursor-pointer text-xs font-medium">Batch task updates</summary>
        <code className="mt-3 block text-[11px] text-accent">POST /actions/batch_update_tasks</code>
        <p className="mt-1 text-xs text-muted">Update up to 50 tasks in one project. Use each task’s version from the changes feed.</p>
        <pre className="mt-2 overflow-auto text-[11px]">{guide.batch}</pre>
      </details>
      <details className="rounded-lg border border-border p-3" open={copyState === 'failed' || undefined}>
        <summary className="cursor-pointer text-xs font-medium">Full Claude guide</summary>
        <pre className="mt-3 whitespace-pre-wrap break-words text-[11px] text-muted">{guide.text}</pre>
      </details>
    </section>
  )
}
