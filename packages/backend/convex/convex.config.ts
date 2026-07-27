import betterAuth from '@convex-dev/better-auth/convex.config'
import { defineApp } from 'convex/server'

/**
 * Convex component registry.
 *
 * `@convex-dev/resend` (transactional email, spec §10) joins Better Auth here
 * when the notification ticket lands.
 */
const app = defineApp()

app.use(betterAuth)

export default app
