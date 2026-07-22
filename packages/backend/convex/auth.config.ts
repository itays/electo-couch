import { getAuthConfigProvider } from '@convex-dev/better-auth/auth-config'

import type { AuthConfig } from 'convex/server'

/**
 * Tells this Convex deployment to trust the JWTs Better Auth mints.
 *
 * The component runs Better Auth's `jwt` plugin inside our own HTTP routes, so
 * the issuer is this deployment's site URL and the JWKS is served from it —
 * `getAuthConfigProvider` assembles both from `CONVEX_SITE_URL`, which Convex
 * sets itself. Nothing to configure per environment.
 */
export default {
  providers: [getAuthConfigProvider()],
} satisfies AuthConfig
