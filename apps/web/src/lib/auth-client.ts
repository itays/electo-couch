import { convexClient } from '@convex-dev/better-auth/client/plugins'
import { createAuthClient } from 'better-auth/react'

/**
 * The browser's Better Auth client.
 *
 * No `baseURL`: it defaults to this origin's `/api/auth`, which is the proxy in
 * `src/routes/api/auth/$.ts` — see `src/server/auth.ts` for why sign-in goes
 * the long way round rather than straight to `.convex.site`.
 *
 * `convexClient()` is what makes a Better Auth session usable as a Convex
 * identity: it fetches the JWT the `convex` server plugin mints, which is the
 * token `ConvexBetterAuthProvider` hands to the Convex client.
 */
export const authClient = createAuthClient({
  plugins: [convexClient()],
})

/** The social providers V0 offers, in the order the sign-in screen lists them. */
export const SOCIAL_PROVIDERS = ['google', 'facebook', 'linkedin'] as const

export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number]
