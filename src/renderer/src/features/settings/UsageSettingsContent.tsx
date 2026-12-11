import { useCallback, useEffect, useRef, useState } from 'react'
import { RefreshCw } from 'lucide-react'
import type { HostMetricsSample } from '../../../../shared/hostMetrics'
import { supabaseRequestMetrics, type TrafficRoute, type TrafficSource, type TrafficSummary } from '../../../../shared/supabaseTelemetry'

const hour = 60 * 60 * 1000
const refreshInterval = 30_000
const count = new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 })
const decimal = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 })
const tableClass = 'w-full text-left text-xs tabular-nums [&_td]:px-2 [&_td]:py-2 [&_th]:px-2 [&_th]:py-2'

const sourceLabels: Record<TrafficSource, string> = {
  app: 'Other app activity',
  auth: 'Sign-in and session',
  workspace: 'Workspace activity',
  'catch-up': 'Startup and recovery sync'
}

function rate(value: number | null, divisor = 1): string {
  if (value === null) return '—'
  const scaled = value / divisor
  return scaled > 0 && scaled < 0.01 ? `<${decimal.format(0.01)}` : decimal.format(scaled)
}

function localTime(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit'
  })
}

function rangeStart(endedAt: string): number {
  return Date.parse(endedAt) - hour
}

function diskKey(disk: HostMetricsSample['disks'][number]): string {
  return disk.volumes.length > 0 ? disk.volumes.join(' ') : disk.device
}

function workload(samples: HostMetricsSample[], checkedAt: number): {
  systemShare: number | null
  swapAtPeak: number | null
  peakAt: string | null
  minutes: number
} {
  let systemTotal = 0
  let volumeTotal = 0
  let seconds = 0
  let systemPeak = 0
  let peakAt: string | null = null
  let swapAtPeak: number | null = null
  for (const sample of samples) {
    const observed = Date.parse(sample.observedAt)
    const elapsed = sample.elapsedSeconds
    if (elapsed === null || elapsed <= 0 || observed - elapsed * 1000 < checkedAt - hour) continue
    const system = sample.disks.find(disk => disk.volumes.length === 1 && disk.volumes[0] === '/')
    const database = sample.disks.find(disk => disk.volumes.length === 1 && disk.volumes[0] === '/data')
    if (!system || !database || system.readIops === null || system.writeIops === null ||
      database.readIops === null || database.writeIops === null) continue
    const systemRate = system.readIops + system.writeIops
    systemTotal += systemRate * elapsed
    volumeTotal += (systemRate + database.readIops + database.writeIops) * elapsed
    seconds += elapsed
    if (systemRate > systemPeak) {
      systemPeak = systemRate
      peakAt = sample.observedAt
      swapAtPeak = sample.swapInPagesPerSecond === null || sample.swapOutPagesPerSecond === null
        ? null : sample.swapInPagesPerSecond + sample.swapOutPagesPerSecond
    }
  }
  return { systemShare: volumeTotal > 0 ? systemTotal / volumeTotal * 100 : null, swapAtPeak, peakAt, minutes: seconds / 60 }
}

function HostUsage({ history }: { history: HostMetricsSample[] | null }): React.JSX.Element {
  const latest = history?.at(-1)
  const available = latest?.scrapeOk && !latest.stale
  const checkedAt = Date.now()
  const status = !history ? 'Could not read the local Supabase metrics history.'
    : !latest ? 'No host samples have been collected on this Mac.'
    : latest.stale ? 'The last sample is stale. Live disk usage is unavailable.'
    : !latest.scrapeOk ? 'The latest Supabase metrics collection failed.'
    : 'Updated by the Supabase collector every minute.'

  const recent = (history ?? []).filter(sample => {
    const observed = Date.parse(sample.observedAt)
    return sample.scrapeOk && observed >= checkedAt - hour && observed <= checkedAt
  })
  const peaks = new Map<string, { iops: number | null; bytes: number | null }>()
  for (const sample of recent) {
    for (const disk of sample.disks) {
      const key = diskKey(disk)
      const peak = peaks.get(key) ?? { iops: null, bytes: null }
      if (disk.readIops !== null && disk.writeIops !== null) {
        peak.iops = Math.max(peak.iops ?? 0, disk.readIops + disk.writeIops)
      }
      if (disk.readBytesPerSecond !== null && disk.writeBytesPerSecond !== null) {
        peak.bytes = Math.max(peak.bytes ?? 0, disk.readBytesPerSecond + disk.writeBytesPerSecond)
      }
      peaks.set(key, peak)
    }
  }
  const activity = workload(recent, checkedAt)

  return (
    <section aria-labelledby="usage-host" className="space-y-3">
      <div>
        <h3 id="usage-host" className="text-sm font-semibold">Supabase host disk I/O</h3>
        <p className="mt-1 text-xs text-muted">
          Project-wide disk activity from all clients and server processes.
        </p>
        <p className="mt-1 text-xs text-muted" role="status">
          {status}{latest && ` Last sample ${localTime(latest.observedAt)}.`}
        </p>
      </div>
      {available && (
        <>
          {latest.disks.length > 0 ? (
            <div className="overflow-x-auto rounded-lg border border-foreground/10">
              <table className={tableClass} aria-label="Supabase disk usage">
                <thead className="bg-foreground/[0.04] text-muted">
                  <tr>
                    <th scope="col">Volume</th>
                    <th scope="col">Read ops/s</th>
                    <th scope="col">Write ops/s</th>
                    <th scope="col">Read MB/s</th>
                    <th scope="col">Write MB/s</th>
                    <th scope="col" title="Highest sampled read plus write operations per second in the last hour">1h peak ops/s</th>
                    <th scope="col" title="Highest sampled combined read and write throughput in the last hour">1h peak MB/s</th>
                  </tr>
                </thead>
                <tbody>
                  {latest.disks.map(disk => (
                    <tr key={disk.device} className="border-t border-foreground/10">
                      <td>
                        <div className="font-medium">
                          {disk.volumes.includes('/') && 'System'}
                          {disk.volumes.length === 2 && ' + '}
                          {disk.volumes.includes('/data') && 'Database'}
                          {disk.volumes.length === 0 && disk.device}
                        </div>
                        {disk.volumes.length > 0 && <div className="text-muted">{disk.volumes.join(' · ')}</div>}
                      </td>
                      <td>{rate(disk.readIops)}</td>
                      <td>{rate(disk.writeIops)}</td>
                      <td>{rate(disk.readBytesPerSecond, 1_000_000)}</td>
                      <td>{rate(disk.writeBytesPerSecond, 1_000_000)}</td>
                      <td>{rate(peaks.get(diskKey(disk))?.iops ?? null)}</td>
                      <td>{rate(peaks.get(diskKey(disk))?.bytes ?? null, 1_000_000)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : <p className="text-xs text-muted">Supabase returned no disk counters in this sample.</p>}
          <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs tabular-nums">
            <div><dt className="text-muted">Swap used (MiB)</dt><dd>{rate(latest.swapUsedBytes, 1024 ** 2)}</dd></div>
            <div><dt className="text-muted">Swap in (pages/s)</dt><dd>{rate(latest.swapInPagesPerSecond)}</dd></div>
            <div><dt className="text-muted">Swap out (pages/s)</dt><dd>{rate(latest.swapOutPagesPerSecond)}</dd></div>
          </dl>
        </>
      )}
      {activity.systemShare !== null && (
        <div className="space-y-1 rounded-lg border border-foreground/10 p-3 text-xs">
          <p>
            The system volume accounted for <strong>{rate(activity.systemShare)}%</strong> of measured operations
            across the system and database volumes over {count.format(activity.minutes)} sampled minutes.
          </p>
          {activity.peakAt && <p className="text-muted">
            At the highest system rate in these samples ({localTime(activity.peakAt)}), swap activity was
            {activity.swapAtPeak === null ? ' unavailable.' : ` ${rate(activity.swapAtPeak)} pages/s.`}
          </p>}
        </div>
      )}
      <p className="text-xs text-muted">
        {available && latest.budgetBalancePercent !== null
          ? `Disk I/O burst balance ${decimal.format(latest.budgetBalancePercent)}%.`
          : 'Supabase shows the disk I/O burst balance in its dashboard.'}
      </p>
    </section>
  )
}

function TrafficUsage({ history, current }: { history: TrafficSummary[] | null; current: TrafficSummary }): React.JSX.Element {
  const cutoff = rangeStart(current.endedAt)
  const currentStart = Date.parse(current.startedAt)
  const samples = (history ?? []).filter(summary =>
    Date.parse(summary.startedAt) >= cutoff && Date.parse(summary.endedAt) <= currentStart
  )
  if (currentStart >= cutoff) samples.push(current)

  const totals = new Map<string, TrafficRoute>()
  for (const { routes } of samples) {
    for (const route of routes) {
      const key = `${route.source ?? 'unclassified'} ${route.method} ${route.route}`
      const previous = totals.get(key)
      totals.set(key, previous ? {
        ...previous,
        requests: previous.requests + route.requests,
        errors: previous.errors + route.errors,
        headersMs: previous.headersMs + route.headersMs,
        declaredResponseBytes: previous.declaredResponseBytes + route.declaredResponseBytes,
        unknownResponseSizes: previous.unknownResponseSizes + route.unknownResponseSizes
      } : route)
    }
  }
  const routes = [...totals.entries()].sort((a, b) => b[1].requests - a[1].requests || a[0].localeCompare(b[0]))
  const requests = samples.reduce((sum, sample) => sum + sample.requests, 0)
  const errors = samples.reduce((sum, sample) => sum + sample.errors, 0)
  const observedMinutes = Math.round(samples.reduce((sum, sample) => sum + sample.elapsedSeconds, 0) / 60)

  return (
    <section aria-labelledby="usage-traffic" className="space-y-3 border-t border-foreground/10 pt-5">
      <div>
        <h3 id="usage-traffic" className="text-sm font-semibold">This Mac’s Supabase requests</h3>
        <p className="mt-1 text-xs text-muted">
          Main window HTTP traffic in the last hour. Realtime messages use a separate connection.
        </p>
        {!history && <p className="mt-1 text-xs text-muted">Saved request history is unavailable.</p>}
      </div>
      {samples.length > 0 ? (
        <dl className="flex flex-wrap gap-x-6 gap-y-2 text-xs tabular-nums">
          <div><dt className="text-muted">Requests</dt><dd className="font-semibold">{count.format(requests)}</dd></div>
          <div><dt className="text-muted">Failed</dt><dd className="font-semibold">{count.format(errors)}</dd></div>
          <div><dt className="text-muted">Sample window (min)</dt><dd>{observedMinutes === 0 ? '<1' : count.format(observedMinutes)}</dd></div>
        </dl>
      ) : <p className="text-xs text-muted">No request samples for this hour yet.</p>}
      {routes.length > 0 && (
        <>
          <div className="overflow-x-auto rounded-lg border border-foreground/10">
            <table className={tableClass} aria-label="Mac requests by endpoint">
              <thead className="bg-foreground/[0.04] text-muted">
                <tr>
                  <th scope="col">Source</th>
                  <th scope="col">Endpoint</th>
                  <th scope="col">Requests</th>
                  <th scope="col">Failed</th>
                  <th scope="col">Reported response size</th>
                </tr>
              </thead>
              <tbody>
                {routes.map(([key, route]) => (
                  <tr key={key} className="border-t border-foreground/10">
                    <td>{route.source ? sourceLabels[route.source] : 'Earlier build'}</td>
                    <td className="font-mono">{route.method} {route.route}</td>
                    <td>{count.format(route.requests)}</td>
                    <td>{count.format(route.errors)}</td>
                    <td>
                      {route.requests === route.unknownResponseSizes ? '—' : `${rate(route.declaredResponseBytes, 1024)} KiB`}
                      {route.unknownResponseSizes > 0 && ` (${count.format(route.unknownResponseSizes)} unknown)`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-xs text-muted">Sizes come from response headers when Supabase supplies them.</p>
        </>
      )}
    </section>
  )
}

export function UsageSettingsContent(): React.JSX.Element {
  const [usage, setUsage] = useState<{
    host: HostMetricsSample[] | null
    traffic: TrafficSummary[] | null
    current: TrafficSummary
  } | null>(null)
  const requestId = useRef(0)
  const refresh = useCallback(async () => {
    const id = ++requestId.current
    const current = supabaseRequestMetrics.current()
    const [host, traffic] = await Promise.all([
      window.api.diagnostics.hostRecent().catch(() => null),
      window.api.diagnostics.recent().catch(() => null)
    ])
    if (id === requestId.current) setUsage({ host, traffic, current })
  }, [])

  useEffect(() => {
    void refresh()
    const timer = window.setInterval(() => { void refresh() }, refreshInterval)
    // Incrementing the counter at cleanup time invalidates in-flight refreshes on purpose.
    return () => { requestId.current++; window.clearInterval(timer) } // eslint-disable-line react-hooks/exhaustive-deps
  }, [refresh])

  return (
    <div className="select-text space-y-5">
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-3xl font-light uppercase tracking-[0.15em]">Usage</h2>
        <button type="button" onClick={() => { void refresh() }}
          className="flex items-center gap-1.5 rounded-lg border border-foreground/10 px-3 py-1.5 text-[11px] font-bold uppercase tracking-widest text-muted transition-colors hover:bg-foreground/6">
          <RefreshCw size={12} /> Refresh
        </button>
      </div>
      {usage ? (
        <>
          <HostUsage history={usage.host} />
          <TrafficUsage history={usage.traffic} current={usage.current} />
        </>
      ) : <p role="status" className="text-xs text-muted">Reading local metrics…</p>}
    </div>
  )
}
