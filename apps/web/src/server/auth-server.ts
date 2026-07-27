import { convexBetterAuthReactStart } from '@convex-dev/better-auth/react-start'
import { env } from 'cloudflare:workers'

import { convexSiteUrlFrom } from './convex-site-url'

/**
 * The Better Auth ↔ Convex bridge for the Worker, built once per isolate.
 *
 * Its own module, and a deliberately small one. Everything here is reachable
 * only from a `createServerFn` handler or from a route's `server.handlers` —
 * both of which the TanStack Start plugin strips out of the client build. Put
 * this in a module the browser also imports for some *other* reason and the
 * `cloudflare:workers` import below has nothing to be tree-shaken from, and the
 * client build fails outright.
 *
 * Server-only. Do not import from a component.
 */

type AuthServer = ReturnType<typeof convexBetterAuthReactStart>

let authServer: AuthServer | undefined

/**
 * Built on first use rather than at module scope.
 *
 * Both URLs come from the Worker's *runtime* environment (spec §7) — the same
 * reason `convex-url.ts` resolves its value at request time rather than baking
 * in a `VITE_` constant. Reading `env` while the module is still being
 * evaluated is exactly what that choice rules out.
 */
export function getAuthServer(): AuthServer {
  if (authServer) return authServer

  const convexUrl = env.CONVEX_URL

  if (!convexUrl) {
    throw new Error(
      'CONVEX_URL is not set. Locally: add it to apps/web/.dev.vars. ' +
        'Deployed: set it in apps/web/wrangler.jsonc `vars`.',
    )
  }

  authServer = convexBetterAuthReactStart({
    convexUrl,
    // Derived from `CONVEX_URL` so there is normally nothing to configure; the
    // override exists for local and self-hosted backends, which serve HTTP
    // actions on their own port. Declared but empty in `wrangler.jsonc`, so
    // "unset" arrives as `''` rather than `undefined`. See `convex-site-url.ts`.
    convexSiteUrl: env.CONVEX_SITE_URL || convexSiteUrlFrom(convexUrl),
  })

  return authServer
}

/**
 * Forwards one Better Auth request to the Convex deployment.
 *
 * The browser talks to `/api/auth/*` on the app's *own* origin and this hands
 * it on, rather than the browser calling `.convex.site` directly. That keeps
 * Better Auth's session cookie first-party: a third-party cookie on
 * `.convex.site` is blocked outright by Safari's tracking prevention and by
 * anyone with third-party cookies switched off, which for a consumer audience
 * is a large share of the people sign-in has to work for.
 */
export function proxyAuthRequest(request: Request): Promise<Response> {
  return getAuthServer().handler(request)
}
