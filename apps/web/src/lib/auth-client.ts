import { convexClient } from '@convex-dev/better-auth/client/plugins'
import { phoneNumberClient } from 'better-auth/client/plugins'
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
 *
 * `phoneNumberClient()` is the client half of the server plugin in
 * `packages/backend/convex/auth.ts` — it contributes the `sendOtp` / `verify`
 * calls the verify sheet makes, and nothing else. It must stay paired with that
 * plugin: the two share an endpoint contract, not just a name.
 */
export const authClient = createAuthClient({
  plugins: [convexClient(), phoneNumberClient()],
})

/** The social providers V0 offers, in the order the sign-in screen lists them. */
export const SOCIAL_PROVIDERS = ['google', 'facebook', 'linkedin'] as const

export type SocialProvider = (typeof SOCIAL_PROVIDERS)[number]
