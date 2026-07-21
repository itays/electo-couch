import { v } from 'convex/values'

import { query } from './_generated/server'

/**
 * Liveness probe. The only function the walking skeleton needs: it lets any
 * caller — the web app, a test, curl — prove it reached this deployment.
 *
 * Returns the backend clock rather than a constant so a stale cache or a
 * mocked-out client is distinguishable from a real round trip.
 */
export const ping = query({
  args: {},
  returns: v.object({ ok: v.literal(true), serverTime: v.number() }),
  handler: () => ({ ok: true as const, serverTime: Date.now() }),
})
