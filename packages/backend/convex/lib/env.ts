/**
 * Every environment variable this deployment reads, in one place.
 *
 * All of them are set in the Convex dashboard (spec §7: auth-provider keys are
 * deployment secrets, never build-time constants), so the only way to know what
 * a fresh deployment needs is a list — this is it:
 *
 * | Variable                  | What it is                                       |
 * | ------------------------- | ------------------------------------------------ |
 * | `SITE_URL`                | The **web app's** origin, e.g. `https://…workers.dev`. Better Auth builds OAuth redirect URIs against it and treats it as a trusted origin. Not this deployment's URL — sign-in reaches us through the app's `/api/auth/$` proxy. |
 * | `GOOGLE_CLIENT_ID` / `_SECRET`   | Google OAuth app credentials.             |
 * | `FACEBOOK_CLIENT_ID` / `_SECRET` | Facebook OAuth app credentials.           |
 * | `LINKEDIN_CLIENT_ID` / `_SECRET` | LinkedIn OAuth app credentials.           |
 *
 * Each provider's OAuth app needs `${SITE_URL}/api/auth/callback/${provider}`
 * registered as an authorised redirect URI.
 */

// Convex functions run on a V8 isolate with `process.env` but nothing else from
// Node, so this is declared narrowly here rather than by pulling `@types/node`
// into the whole functions tsconfig — which would wrongly promise `fs`, `path`
// and the rest are available too.
declare const process: { env: Record<string, string | undefined> }

export type SocialProvider = 'GOOGLE' | 'FACEBOOK' | 'LINKEDIN'

/** The app's own origin. `undefined` lets Better Auth fall back to the request. */
export function siteUrl(): string | undefined {
  return process.env.SITE_URL
}

/**
 * One provider's OAuth credentials.
 *
 * A missing value becomes an empty string rather than throwing. This is read
 * while Convex analyses the module at push time, so a deployment whose secrets
 * have not been set yet still has to be pushable — otherwise the very first
 * deploy, which is when the secrets do not exist, could never succeed.
 *
 * The cost is that the gap surfaces at the first sign-in attempt rather than at
 * deploy time, and not identically per provider: Facebook refuses outright with
 * `CLIENT_ID_AND_SECRET_REQUIRED`, while Google and LinkedIn cheerfully build an
 * authorize URL with an empty `client_id` and let the provider reject it. **A
 * provider button that fails immediately is this, until proven otherwise.**
 */
export function oauthCredentials(provider: SocialProvider): {
  clientId: string
  clientSecret: string
} {
  return {
    clientId: process.env[`${provider}_CLIENT_ID`] ?? '',
    clientSecret: process.env[`${provider}_CLIENT_SECRET`] ?? '',
  }
}
