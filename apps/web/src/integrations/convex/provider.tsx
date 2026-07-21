import { useState } from 'react'
import { ConvexProvider, ConvexReactClient } from 'convex/react'

import type { ReactNode } from 'react'

/**
 * Wraps the tree in a Convex client built from the runtime-resolved deployment
 * URL (see `src/server/convex-url.ts`).
 *
 * The client is created in `useState`'s initialiser rather than at module scope
 * so a server render never leaks one isolate's client across requests, and the
 * browser still gets exactly one long-lived connection per document.
 */
export function AppConvexProvider({
  convexUrl,
  children,
}: {
  convexUrl: string
  children: ReactNode
}) {
  const [client] = useState(() => new ConvexReactClient(convexUrl))

  return <ConvexProvider client={client}>{children}</ConvexProvider>
}
