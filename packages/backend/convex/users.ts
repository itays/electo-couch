import { ConvexError, v } from 'convex/values'

import { authComponent } from './auth'
import { internalQuery, mutation, query } from './_generated/server'
import { accessTierOf } from './lib/access'
import { CONSENT_POLICY_VERSION, consentIsComplete } from './lib/consent'
import { languageValidator } from './lib/language'

import type { Doc } from './_generated/dataModel'
import type { QueryCtx } from './_generated/server'

/**
 * Everything the app knows about *the person currently asking*.
 *
 * The one public entry point into a User, and deliberately narrow: it answers
 * "who am I and what may I do", never "tell me about user X".
 */

/**
 * The viewer as the web app sees them.
 *
 * Note what is *not* here. No `phoneNumber` — spec §11 keeps it off every
 * public query, and the tier below is the only thing anyone needed it for. No
 * raw user document either: the shape is hand-picked and pinned by a return
 * validator, so a field added to `users` later cannot silently start shipping
 * to the browser.
 */
const viewerValidator = v.union(
  v.object({ tier: v.literal('anonymous') }),
  v.object({
    tier: v.union(v.literal('authenticated'), v.literal('verified')),
    /**
     * Whether the un-bundled consent step is done (spec §11). Separate from the
     * tier because it gates a *screen*, not a capability: a User who has not
     * consented is still Authenticated, they simply cannot get past `/consent`.
     */
    hasConsented: v.boolean(),
    displayName: v.string(),
    photoUrl: v.optional(v.string()),
    emailNotificationsEnabled: v.boolean(),
    language: languageValidator,
  }),
)

const ANONYMOUS = { tier: 'anonymous' } as const

export const viewer = query({
  args: {},
  returns: viewerValidator,
  handler: async (ctx) => {
    const authUser = await authComponent.safeGetAuthUser(ctx)

    if (!authUser) return ANONYMOUS

    const user = await requireUserByAuthId(ctx, authUser._id)
    const tier = accessTierOf(authUser, user)

    if (tier === 'anonymous') return ANONYMOUS

    const profile = await profileByUserId(ctx, user._id)

    return {
      tier,
      hasConsented: user.consentedAt !== undefined,
      displayName: profile?.displayName ?? '',
      photoUrl: profile?.photoUrl,
      emailNotificationsEnabled: user.emailNotificationsEnabled,
      language: user.language,
    }
  },
})

/**
 * Records the un-bundled consent (spec §11) and finishes onboarding.
 *
 * The three answers arrive separately because they *are* separate — see
 * `lib/consent.ts`. The server re-checks the two required ones rather than
 * trusting the form: a disabled submit button is a courtesy to the visitor, not
 * a control.
 */
export const recordConsent = mutation({
  args: {
    acceptedTerms: v.boolean(),
    acceptedPrivacy: v.boolean(),
    emailNotificationsEnabled: v.boolean(),
    /** The locale the visitor is reading in — see `lib/language.ts`. */
    language: languageValidator,
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const authUser = await authComponent.getAuthUser(ctx)
    const user = await requireUserByAuthId(ctx, authUser._id)

    if (user.status === 'banned') {
      throw new ConvexError('This account has been removed from the platform.')
    }

    if (!consentIsComplete(args)) {
      throw new ConvexError('Terms and Privacy must both be accepted.')
    }

    await ctx.db.patch(user._id, {
      // Consent is recorded once and never re-stamped. This is the legal
      // artifact: the moment and the policy text the visitor actually saw. A
      // second call — a stale tab, a replayed request, a hand-rolled one —
      // must not be able to quietly move that date forward onto a policy
      // version they were never shown.
      ...(user.consentedAt === undefined
        ? {
            consentedAt: Date.now(),
            consentPolicyVersion: CONSENT_POLICY_VERSION,
          }
        : {}),
      // Preferences, unlike the consent record, are always the latest answer.
      emailNotificationsEnabled: args.emailNotificationsEnabled,
      language: args.language,
    })

    return null
  },
})

/**
 * Server-only ban check, called from Better Auth's `session.create.before`
 * hook (see `auth.ts`).
 *
 * `internalQuery` rather than `query` because nothing outside this deployment
 * has any business asking whether an arbitrary account is banned.
 */
export const isBanned = internalQuery({
  args: { authId: v.string() },
  returns: v.boolean(),
  handler: async (ctx, { authId }) => {
    const user = await userByAuthId(ctx, authId)

    // An unknown `authId` is the first sign-in of a brand-new account: the
    // trigger has not written our row yet. Nobody arrives banned.
    return user?.status === 'banned'
  },
})

function userByAuthId(
  ctx: QueryCtx,
  authId: string,
): Promise<Doc<'users'> | null> {
  return ctx.db
    .query('users')
    .withIndex('by_auth_id', (q) => q.eq('authId', authId))
    .unique()
}

/**
 * The User behind a live session.
 *
 * The `user.onCreate` trigger writes this row in the same transaction as the
 * Better Auth row, so a session without one should be impossible. If it ever
 * happens, refusing to guess is safer than inventing a tier or a consent state.
 */
async function requireUserByAuthId(
  ctx: QueryCtx,
  authId: string,
): Promise<Doc<'users'>> {
  const user = await userByAuthId(ctx, authId)

  if (!user) {
    throw new ConvexError('Signed in, but no User row exists for the session.')
  }

  return user
}

function profileByUserId(
  ctx: QueryCtx,
  userId: Doc<'users'>['_id'],
): Promise<Doc<'profiles'> | null> {
  return ctx.db
    .query('profiles')
    .withIndex('by_user_id', (q) => q.eq('userId', userId))
    .unique()
}
