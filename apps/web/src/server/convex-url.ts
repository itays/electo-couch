import { createServerFn } from '@tanstack/react-start'
import { env } from 'cloudflare:workers'

/**
 * Resolves the Convex deployment URL from the Worker's runtime environment.
 *
 * Deliberately *not* a `VITE_`-prefixed build-time constant: the URL is a plain
 * Worker var (spec §7), so the same build can be pointed at a different Convex
 * deployment without rebuilding. The root route hands the resolved value to the
 * client, which needs it to open its own connection.
 *
 * Server-only — `cloudflare:workers` does not exist in the browser bundle, and
 * `createServerFn` is what keeps this module off the client.
 */
export const getConvexUrl = createServerFn().handler(() => {
  const url = env.CONVEX_URL

  if (!url) {
    throw new Error(
      'CONVEX_URL is not set. Locally: add it to apps/web/.dev.vars. ' +
        'Deployed: set it in apps/web/wrangler.jsonc `vars` or via ' +
        '`wrangler deploy --var CONVEX_URL:<url>`.',
    )
  }

  return url
})
