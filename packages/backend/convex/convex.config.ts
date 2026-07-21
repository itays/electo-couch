import { defineApp } from 'convex/server'

/**
 * Convex component registry.
 *
 * V0 will register `@convex-dev/better-auth` (auth, ITA-*) and
 * `@convex-dev/resend` (transactional email, spec §10) here. Empty for now —
 * the file exists so those tickets add a line rather than a seam.
 */
const app = defineApp()

export default app
