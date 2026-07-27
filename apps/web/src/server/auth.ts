import { createServerFn } from '@tanstack/react-start'
import { api } from '@electo-couch/backend'

import { getAuthServer } from './auth-server'

/**
 * The two auth facts the app needs before it renders, as server functions.
 *
 * Only `createServerFn` exports live here. The TanStack Start plugin replaces
 * their handlers with RPC stubs in the client build, which is what lets the
 * `cloudflare:workers` import behind `getAuthServer` be tree-shaken away — a
 * plain exported function in this module would keep it alive and break the
 * client build. The proxy that does need to be a plain function is therefore in
 * `auth-server.ts`, imported only by the API route's server handlers.
 */

/**
 * The Better Auth token for the incoming request, handed to the Convex client
 * so that the *server* render is already authenticated.
 *
 * Without it the first paint is anonymous and the tree flips once the browser
 * client finishes its own handshake — the same class of flash spec §9 rules out
 * for direction.
 */
export const getAuthToken = createServerFn().handler(() =>
  getAuthServer()
    .getToken()
    // A visitor with no session is the common case, not an error.
    .then((token: string | undefined) => token ?? null),
)

/**
 * Who the request is coming from, resolved on the server (spec §3).
 *
 * The access tier is derived once, in Convex
 * (`packages/backend/convex/users.ts`), and read here — so a route gate can be
 * decided before anything renders rather than after a round trip the visitor
 * watches happen.
 */
export const getViewer = createServerFn().handler(() =>
  getAuthServer().fetchAuthQuery(api.users.viewer, {}),
)
