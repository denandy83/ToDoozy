// @vitest-environment jsdom
import { act, createElement } from 'react'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { ApiDocumentationContent } from './ApiDocumentationContent'

it('copies a Claude-ready guide and links the full specification without copying a credential', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(JSON.stringify({
    paths: { '/actions/project_changes': {}, '/actions/batch_update_tasks': {} }
  }))))
  const writeText = vi.fn().mockResolvedValue(undefined)
  const saved = Object.getOwnPropertyDescriptor(navigator, 'clipboard')
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  try {
    await act(async () => root.render(createElement(ApiDocumentationContent, { origin: 'https://test.invalid' })))
    expect(container.querySelector('a')?.href).toBe('https://test.invalid/functions/v1/todoozy-api/v1/openapi.json')
    expect(container.textContent).toContain('Both shared sync actions are live.')
    await act(async () => container.querySelector('button')!.click())
    expect(container.textContent).toContain('Copied for Claude')
    const copied = writeText.mock.calls[0][0]
    expect(copied).toContain('POST /actions/project_changes')
    expect(copied).toContain('POST /actions/batch_update_tasks')
    expect(copied).toContain('expected_version')
    expect(copied).toContain('has_more')
    expect(copied).not.toMatch(/tdz_api_[a-f0-9]{64}/)
    writeText.mockRejectedValueOnce(new Error('Unavailable'))
    await act(async () => container.querySelector('button')!.click())
    expect(container.querySelector('[role="status"]')?.textContent).toContain('Select and copy the guide')
    expect(container.querySelector('details:last-child')?.hasAttribute('open')).toBe(true)
  } finally {
    await act(async () => root.unmount())
    container.remove()
    if (saved) Object.defineProperty(navigator, 'clipboard', saved)
    else Reflect.deleteProperty(navigator, 'clipboard')
    vi.unstubAllGlobals()
  }
})
