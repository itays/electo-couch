import { useState } from 'react'
import { ConvexReactClient } from 'convex/react'
import { ConvexBetterAuthProvider } from '@convex-dev/better-auth/react'

import { authClient } from '#/lib/auth-client'

import type { AuthClient } from '@convex-dev/better-auth/react'
import type { ReactNode } from 'react'

/**
 * Wraps the tree in a Convex client built from the runtime-resolved deployment
 * URL (see `src/server/convex-url.ts`), authenticated with Better Auth.
 *
 * The client is created in `useState`'s initialiser rather than at module scope
 * so a server render never leaks one isolate's client across requests, and the
 * browser still gets exactly one long-lived connection per document.
 */
export function AppConvexProvider({
  convexUrl,
  initialToken,
  children,
}: {
  convexUrl: string
  /**
   * The session token as the server already resolved it (`src/server/auth.ts`).
   *
   * Handing it over is what lets the SSR pass render as the signed-in visitor.
   * Without it the first paint would be anonymous and flip once the browser's
   * own handshake landed — the same visible flip spec §9 rules out for
   * direction, for the same reason.
   */
  initialToken?: string | null
  children: ReactNode
}) {
  const [client] = useState(() => new ConvexReactClient(convexUrl))

  return (
    <ConvexBetterAuthProvider
      client={client}
      // `AuthClient` is declared as a union of two fully-instantiated plugin
      // shapes rather than something a concrete client structurally satisfies,
      // so no real `createAuthClient` result lands in it. The cast is to the
      // library's own exported type and is a typing quirk, not a shortcut —
      // the value is exactly what the provider expects at runtime.
      authClient={authClient as unknown as AuthClient}
      initialToken={initialToken}
    >
      {children}
    </ConvexBetterAuthProvider>
  )
}
