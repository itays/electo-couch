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
 * | `TWILIO_ACCOUNT_SID`      | Twilio account SID (`AC…`) — the Basic-auth user for every Verify call. |
 * | `TWILIO_AUTH_TOKEN`       | Its auth token. Rotatable in the Twilio console; rotate here in the same minute. |
 * | `TWILIO_VERIFY_SERVICE_SID` | The Verify service (`VA…`) the OTPs are sent through. One per environment, so a dev deployment cannot consume production's quota. |
 *
 * Each provider's OAuth app needs `${SITE_URL}/api/auth/callback/${provider}`
 * registered as an authorised redirect URI. Setting the three Twilio values up
 * from scratch is `docs/runbooks/twilio-phone-otp.md`.
 */

import type { TwilioConfig } from './twilio'

// Convex functions run on a V8 isolate with `process.env` but nothing else from
// Node, so this is declared narrowly here rather than by pulling `@types/node`
// into the whole functions tsconfig — which would wrongly promise `fs`, `path`
// and the rest are available too.
declare const process: { env: Record<string, string | undefined> }

export type SocialProvider = 'GOOGLE' | 'FACEBOOK' | 'LINKEDIN'

/**
 * The app's own origin, or `undefined` when `SITE_URL` is unset.
 *
 * The `undefined` is only safe at push time, where the component builds a
 * *static* Better Auth instance (`createAuth({})`) to read route paths and a
 * fresh deployment has not had its secrets set yet — the same reason
 * `oauthCredentials` tolerates a gap. When a request is actually being served,
 * call {@link requireSiteUrl} instead: an unset value there does not stay
 * `undefined` harmlessly, it makes Better Auth fall back to the request host —
 * `.convex.site`, the third-party origin the `/api/auth` proxy exists to keep
 * off. See `auth.ts`.
 */
export function siteUrl(): string | undefined {
  return process.env.SITE_URL
}

/**
 * The app's own origin, or a loud error if `SITE_URL` is unset.
 *
 * The counterpart to {@link siteUrl} for the request path. Left to fall back,
 * an unset `SITE_URL` builds OAuth redirect URIs and the session cookie against
 * this deployment's `.convex.site` host: the redirect URIs then no longer match
 * the `${SITE_URL}/api/auth/callback/${provider}` ones registered with each
 * provider, and the cookie becomes third-party — Safari and anyone with
 * third-party cookies off drop it. Both fail *silently* at the layers we own
 * and only surface as an opaque provider rejection. Fail here instead, the way
 * `CONVEX_URL` already does in `apps/web/src/server/auth-server.ts`.
 */
export function requireSiteUrl(): string {
  const value = process.env.SITE_URL
  if (!value) {
    throw new Error(
      'SITE_URL is not set. It is the web app origin OAuth redirect URIs are ' +
        'built against (e.g. https://electo-couch-web.workers.dev). Set it ' +
        'with `bunx convex env set SITE_URL <origin>`.',
    )
  }
  return value
}

/**
 * The Twilio Verify credentials, or a loud error naming the one that is missing.
 *
 * Strict, where {@link oauthCredentials} is forgiving, because of *when* it is
 * read: this is called from inside Better Auth's `sendOTP` / `verifyOTP` hooks
 * (see `auth.ts`), which only run when somebody is actually verifying a phone.
 * Convex never reaches it while analysing the module at push time, so there is
 * no fresh-deployment gap to keep pushable — and an empty credential here does
 * not degrade, it silently texts nobody.
 */
export function requireTwilioConfig(): TwilioConfig {
  return {
    accountSid: requireEnv('TWILIO_ACCOUNT_SID'),
    authToken: requireEnv('TWILIO_AUTH_TOKEN'),
    verifyServiceSid: requireEnv('TWILIO_VERIFY_SERVICE_SID'),
  }
}

function requireEnv(name: string): string {
  const value = process.env[name]

  if (!value) {
    throw new Error(
      `${name} is not set. Phone verification needs all of ` +
        'TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN and TWILIO_VERIFY_SERVICE_SID; ' +
        'set them with `bunx convex env set <NAME> <value>`. Where each value ' +
        'comes from: docs/runbooks/twilio-phone-otp.md.',
    )
  }

  return value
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
