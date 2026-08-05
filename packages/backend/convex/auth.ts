import { createClient } from '@convex-dev/better-auth'
import { convex } from '@convex-dev/better-auth/plugins'
import { APIError, getSessionFromCtx } from 'better-auth/api'
import { betterAuth } from 'better-auth/minimal'
import { phoneNumber } from 'better-auth/plugins/phone-number'

import { components, internal } from './_generated/api'
import authConfig from './auth.config'
import {
  oauthCredentials,
  requireSiteUrl,
  requireTwilioConfig,
  siteUrl,
} from './lib/env'
import { FALLBACK_LANGUAGE } from './lib/language'
import { otpIsValid } from './lib/otp'
import { isE164 } from './lib/phone'
import { twilioVerify } from './lib/twilio'

import type { AuthFunctions, GenericCtx } from '@convex-dev/better-auth'
import type { DataModel } from './_generated/dataModel'

/**
 * Better Auth, wired into Convex (spec §5).
 *
 * Two halves meet here. Better Auth owns identity and the trust floor — the
 * `user`, `session` and `account` rows live inside the component, including the
 * `phoneNumber` / `phoneNumberVerified` columns its phone plugin writes. This
 * module owns everything the app needs that Better Auth has no opinion about,
 * and keeps the two in step through exactly two hooks:
 *
 * - a `user.onCreate` **trigger**, which mints the app-side User + Profile in
 *   the same transaction as the Better Auth row, so there is no window in which
 *   a session exists without a User; and
 * - a `session.create.before` **database hook**, which is where a `banned` User
 *   is turned away.
 *
 * ## Versions are load-bearing
 *
 * `better-auth` and `@convex-dev/better-auth` are pinned in `package.json` well
 * above the floor spec §5 sets (`>= 1.4.9` / `>= 0.10.9`). Below it, a Convex
 * adapter date-string bug (#216) wiped verification records outright. Treat a
 * downgrade as a data-loss change, not a version bump.
 */

const authFunctions: AuthFunctions = internal.auth

export const authComponent = createClient<DataModel>(components.betterAuth, {
  authFunctions,
  triggers: {
    user: {
      /**
       * First sign-in: the User and Profile of CONTEXT.md come into being here.
       *
       * This runs inside the component's own write transaction, which is the
       * reason it is a trigger rather than something the web app calls after
       * the redirect: a caller-driven "create my rows" step can be abandoned
       * halfway (a closed tab, a failed request) and leave a signed-in visitor
       * with no User at all.
       */
      onCreate: async (ctx, authUser) => {
        const userId = await ctx.db.insert('users', {
          authId: authUser._id,
          // Nobody arrives banned. A ban is an operator action (CONTEXT.md).
          status: 'active',
          // Spec §10: the global email toggle defaults on. The consent step
          // records the visitor's own answer over the top of this.
          emailNotificationsEnabled: true,
          // Likewise a placeholder: the consent step knows the locale the
          // visitor is actually reading in, and this hook does not.
          language: FALLBACK_LANGUAGE,
          // `consentedAt` is deliberately absent — consent has not happened
          // yet. Its absence is what holds the visitor on the consent screen.
        })

        await ctx.db.insert('profiles', {
          userId,
          // The identity provider's own name and picture, as the starting
          // point. Both are the visitor's to change later.
          displayName: authUser.name ?? '',
          photoUrl: authUser.image ?? undefined,
          bio: '',
        })
      },
    },
  },
})

export const { onCreate, onUpdate, onDelete } = authComponent.triggersApi()

/**
 * Is `ctx` a real request context, or the empty `{}` the component passes to
 * `createAuth({})` at route-registration time to read static options?
 *
 * The distinction decides how hard an unset `SITE_URL` should fail (see
 * `createAuth`): a real ctx carries the Convex runtime handles, the static one
 * is a bare object. `runQuery` is present on every query/mutation/action ctx
 * and absent from `{}`.
 */
const isServingRequest = (ctx: GenericCtx<DataModel>): boolean =>
  'runQuery' in ctx

export const createAuth = (ctx: GenericCtx<DataModel>) =>
  betterAuth({
    // The *web app's* origin, not this deployment's: sign-in traffic reaches
    // Better Auth through the app's `/api/auth/$` proxy, so that is the origin
    // OAuth redirect URIs are built against. Required once we are actually
    // serving a request — an unset value there silently builds redirects and
    // the session cookie against `.convex.site`. At registration time (`{}`)
    // it may still be absent, so a fresh deployment stays pushable. See
    // `lib/env.ts`.
    baseURL: isServingRequest(ctx) ? requireSiteUrl() : siteUrl(),
    database: authComponent.adapter(ctx),

    /**
     * Social login only (spec §1, §5) — Facebook, Google, LinkedIn.
     *
     * No email/password, and that is a trust-floor decision rather than a
     * scope cut: an email address anybody can mint is exactly the sybil surface
     * the phone-verification tier exists to close.
     */
    emailAndPassword: { enabled: false },
    socialProviders: {
      google: oauthCredentials('GOOGLE'),
      facebook: oauthCredentials('FACEBOOK'),
      linkedin: oauthCredentials('LINKEDIN'),
    },

    databaseHooks: {
      session: {
        create: {
          /**
           * The ban gate (spec §12): a `banned` User is rejected at sign-in.
           *
           * Sitting on session creation rather than on the OAuth callback
           * covers every provider at once, because they all end here. Phone
           * verification does not: it attaches a number to a session that
           * already exists and mints no new one, so a User banned mid-session
           * is caught by `accessTierOf` instead (see `lib/access.ts`).
           *
           * Throwing an `APIError` rather than returning `false` is what makes
           * the refusal legible: Better Auth's OAuth callback catches it and
           * redirects to the error URL carrying `error=BANNED`, where returning
           * `false` would only produce a generic failure.
           */
          before: async (session) => {
            const banned = await ctx.runQuery(internal.users.isBanned, {
              authId: session.userId,
            })

            if (banned) {
              throw new APIError('FORBIDDEN', {
                code: 'BANNED',
                message: 'This account has been removed from the platform.',
              })
            }
          },
        },
      },
    },

    plugins: [
      /**
       * Phone verification — the Authenticated → Verified step (spec §3, §5).
       *
       * Nothing here signs anybody in. The app's only route into this plugin is
       * `/phone-number/verify` with `updatePhoneNumber: true`, which attaches a
       * verified number to *the session the caller already has* (ITA-17): the
       * handler resolves that session by `userId` alone, so it works the same
       * whichever provider signed them in, and writes `phoneNumber` /
       * `phoneNumberVerified` onto the existing Better Auth `user` row. No
       * second account, no merge. `accessTierOf` in `lib/access.ts` then reads
       * that column and the tier moves — which is why nothing here writes to
       * our own `users` table: a copy would be a second source of truth for the
       * gate.
       *
       * `signUpOnVerification` is deliberately absent, so that the plugin's
       * other branch — the one that mints an account from a phone number — can
       * never fire. Social login is the only way in (spec §5).
       */
      phoneNumber({
        /**
         * Send the code Twilio generated, not the one Better Auth did.
         *
         * `code` is ignored on purpose: with `verifyOTP` below supplied, Twilio
         * Verify owns generating, texting and checking the OTP, and Better
         * Auth's own code is written to a verification row nobody reads. See
         * `lib/twilio.ts` for why Verify rather than a plain SMS.
         */
        sendOTP: async ({ phoneNumber: to }, otpCtx) => {
          // `/phone-number/send-otp` is unauthenticated in Better Auth — it has
          // to be, for the sign-up-by-phone flow we do not use. Left that way
          // it is an open button that spends money: anyone can pump it to text
          // arbitrary numbers, and Twilio Fraud Guard is a backstop, not a
          // door. Every legitimate call comes from an Authenticated visitor who
          // pressed Post, so demand exactly that. The verify half already keys
          // on the same session (`updatePhoneNumber`), so this only refuses
          // requests that could never have finished anyway.
          if (!otpCtx || !(await getSessionFromCtx(otpCtx))) {
            throw new APIError('UNAUTHORIZED', {
              code: 'SESSION_REQUIRED',
              message: 'Sign in before verifying a phone number.',
            })
          }

          await twilioVerify(requireTwilioConfig()).start(to)
        },

        // Guards the endpoint that *writes* the number, which Better Auth does
        // not run `phoneNumberValidator` on — the reason that matters is in
        // `lib/otp.ts`, along with the check itself.
        verifyOTP: ({ phoneNumber: to, code }) =>
          otpIsValid(
            { phoneNumber: to, code },
            twilioVerify(requireTwilioConfig()),
          ),

        /**
         * Rejects a badly-spelled number before it costs an SMS. Better Auth
         * runs this on `/phone-number/send-otp`; the write path is guarded
         * separately, above.
         */
        phoneNumberValidator: isE164,
      }),

      convex({ authConfig }),
    ],
  })
