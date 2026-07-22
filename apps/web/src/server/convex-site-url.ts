/**
 * A Convex deployment answers on two hosts: `<name>.convex.cloud` serves the
 * client protocol, `<name>.convex.site` serves HTTP actions — which is where
 * Better Auth's endpoints live (`packages/backend/convex/http.ts`).
 *
 * Only the first is configured (`CONVEX_URL`, spec §7), so the second is
 * derived rather than made a second thing to keep in step.
 */

const CLOUD_SUFFIX = '.convex.cloud'
const SITE_SUFFIX = '.convex.site'

export function convexSiteUrlFrom(convexUrl: string): string {
  const url = new URL(convexUrl)

  // Deliberately no fallback for anything else. A local or self-hosted backend
  // serves HTTP actions on a different *port* (3211 next to 3210), not a
  // different host, so there is no rule to apply — and a wrong guess here fails
  // as a confusing sign-in error much later. `CONVEX_SITE_URL` is the way out.
  if (!url.hostname.endsWith(CLOUD_SUFFIX)) {
    throw new Error(
      `Cannot derive the Convex site URL from ${convexUrl}: it is not a ` +
        `${CLOUD_SUFFIX} host. Set CONVEX_SITE_URL explicitly — a self-hosted ` +
        'or local backend serves HTTP actions on its own port.',
    )
  }

  url.hostname = `${url.hostname.slice(0, -CLOUD_SUFFIX.length)}${SITE_SUFFIX}`

  // `URL` normalises a bare origin to a trailing slash, and callers concatenate
  // a request path onto this value — `${siteUrl}/api/auth/callback/google` —
  // so the slash has to go or every proxied request doubles it.
  return url.toString().replace(/\/$/, '')
}
