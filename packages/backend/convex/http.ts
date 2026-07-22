import { httpRouter } from 'convex/server'

import { authComponent, createAuth } from './auth'

/**
 * Better Auth's own endpoints — OAuth start, OAuth callback, session, sign-out
 * — mounted on this deployment under `/api/auth/`.
 *
 * The browser never calls these directly. It talks to the web app's
 * same-origin `/api/auth/$` route, which forwards here, so that Better Auth's
 * session cookie is a first-party cookie on the app's own domain rather than a
 * third-party one on `.convex.site`. See `apps/web/src/server/auth.ts`.
 */
const http = httpRouter()

authComponent.registerRoutes(http, createAuth)

export default http
