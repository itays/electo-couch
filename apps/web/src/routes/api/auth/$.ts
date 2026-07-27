import { createFileRoute } from '@tanstack/react-router'

import { proxyAuthRequest } from '#/server/auth-server'

/**
 * Every Better Auth endpoint, served from the app's own origin.
 *
 * A splat because Better Auth owns the whole subtree — `/sign-in/social`,
 * `/callback/:provider`, `/get-session`, `/sign-out`, and whatever the phone
 * plugin adds in ITA-23. There is no React component: this route only ever
 * answers as a server route, which is why it may import a server-only module
 * directly.
 */
export const Route = createFileRoute('/api/auth/$')({
  server: {
    handlers: {
      GET: ({ request }) => proxyAuthRequest(request),
      POST: ({ request }) => proxyAuthRequest(request),
    },
  },
})
