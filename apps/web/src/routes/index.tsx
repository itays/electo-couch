import { createFileRoute } from '@tanstack/react-router'
import { useQuery } from 'convex/react'
import { api } from '@electo-couch/backend'

export const Route = createFileRoute('/')({ component: Placeholder })

/**
 * Placeholder route. ITA-20 replaces this with the anonymous landing page.
 *
 * It calls `health.ping` purely to prove the skeleton walks: SSR renders, the
 * client hydrates, opens its Convex connection, and a real query round-trips
 * from the edge.
 */
function Placeholder() {
  const health = useQuery(api.health.ping)

  return (
    <main className="p-8">
      <h1 className="text-4xl font-bold">electo-couch</h1>
      <p className="mt-4 text-lg">Walking skeleton.</p>
      <p className="mt-2 text-sm" data-testid="convex-status">
        {health
          ? `Convex reachable — backend clock ${new Date(health.serverTime).toISOString()}`
          : 'Connecting to Convex…'}
      </p>
    </main>
  )
}
