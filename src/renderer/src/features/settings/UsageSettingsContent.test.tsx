// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { sanitizeHostMetrics } from '../../../../shared/hostMetrics'
import { supabaseRequestMetrics } from '../../../../shared/supabaseTelemetry'
import { UsageSettingsContent } from './UsageSettingsContent'

it('shows measured disk rates and Mac traffic, then removes live rates when the collector goes stale', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.useFakeTimers({ toFake: ['Date'] })
  const now = new Date('2026-12-11T12:00:00Z')
  vi.setSystemTime(now)
  supabaseRequestMetrics.snapshot(now.valueOf() - 15_000)

  const raw = {
    observed_at: now.toISOString(),
    elapsed_seconds: 60,
    scrape_ok: true,
    metrics: {
      disks: {
        system0: { mountpoints: ['/', '/private'], read_iops: 0, write_iops: 7, read_bytes_per_second: 2_500_000 },
        data0: { mountpoints: ['/data'], read_iops: 2, write_iops: 3 }
      }
    }
  }
  const earlier = sanitizeHostMetrics({
    ...raw,
    observed_at: new Date(now.valueOf() - 60_000).toISOString(),
    metrics: {
      disks: {
        system0: { mountpoints: ['/'], read_iops: 10, write_iops: 8, write_bytes_per_second: 2_000_000, read_bytes_per_second: 5_000_000 },
        data0: { mountpoints: ['/data'], read_iops: 0, write_iops: 4 }
      },
      swap_activity: { in_pages_per_second: 2, out_pages_per_second: 3 }
    }
  })
  const hostRecent = vi.fn().mockResolvedValue([earlier, sanitizeHostMetrics(raw)])
  const recent = vi.fn().mockResolvedValue([])
  vi.stubGlobal('api', { diagnostics: { hostRecent, recent } })
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)

  try {
    const fetch = supabaseRequestMetrics.wrap(async () => new Response('{ "error": true }', { status: 500 }), 'https://test.invalid', 'catch-up')
    await fetch('https://test.invalid/rest/v1/tasks?select=private')
    await act(async () => root.render(createElement(UsageSettingsContent)))

    const rows = [...container.querySelectorAll<HTMLTableRowElement>('table[aria-label="Supabase disk usage"] tbody tr')]
    expect([...rows[0].cells].map(cell => cell.textContent)).toEqual(['System/', '0', '7', new Intl.NumberFormat().format(2.5), '—', '18', '7'])
    expect([...rows[1].cells].map(cell => cell.textContent)).toEqual(['Database/data', '2', '3', '—', '—', '5', '—'])
    expect(container.querySelector('table[aria-label="Mac requests by endpoint"] tbody tr')?.textContent)
      .toBe('Startup and recovery syncGET rest/tasks11— (1 unknown)')
    const systemShare = new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(25 / 34 * 100)
    expect(container.textContent).toContain(`The system volume accounted for ${systemShare}% of measured operations`)
    expect(container.textContent).toContain('swap activity was 5 pages/s.')
    expect(container.textContent).not.toContain('private')
    expect(supabaseRequestMetrics.snapshot().requests).toBe(1)

    hostRecent.mockResolvedValueOnce([sanitizeHostMetrics(raw, now.valueOf() + 181_000)])
    await act(async () => container.querySelector('button')!.click())
    expect(container.querySelector('table[aria-label="Supabase disk usage"]')).toBeNull()
    expect(container.textContent).toContain('The last sample is stale.')
  } finally {
    await act(async () => root.unmount())
    container.remove()
    vi.useRealTimers()
    vi.unstubAllGlobals()
    supabaseRequestMetrics.snapshot()
  }
})
