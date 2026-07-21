import { render, screen } from '@testing-library/react'
import { useConvex } from 'convex/react'
import { expect, test } from 'vitest'

import { AppConvexProvider } from './provider'

function ShowClientUrl() {
  const convex = useConvex()

  return <span data-testid="url">{convex.url}</span>
}

test('points the Convex client at the URL resolved at runtime', () => {
  render(
    <AppConvexProvider convexUrl="https://example-deployment.convex.cloud">
      <ShowClientUrl />
    </AppConvexProvider>,
  )

  expect(screen.getByTestId('url').textContent).toBe(
    'https://example-deployment.convex.cloud',
  )
})

test('keeps one client across re-renders, rather than reconnecting each time', () => {
  const clients: Array<unknown> = []

  function CaptureClient() {
    clients.push(useConvex())

    return null
  }

  const { rerender } = render(
    <AppConvexProvider convexUrl="https://example-deployment.convex.cloud">
      <CaptureClient />
    </AppConvexProvider>,
  )
  rerender(
    <AppConvexProvider convexUrl="https://example-deployment.convex.cloud">
      <CaptureClient />
    </AppConvexProvider>,
  )

  expect(clients.length).toBeGreaterThan(1)
  expect(new Set(clients).size).toBe(1)
})
