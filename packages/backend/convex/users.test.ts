import betterAuthTest from '@convex-dev/better-auth/test'
import { convexTest } from 'convex-test'
import { createFunctionHandle } from 'convex/server'
import { beforeEach, describe, expect, test, vi } from 'vitest'

import { api, components, internal } from './_generated/api'
import { CONSENT_POLICY_VERSION } from './lib/consent'
import schema from './schema'
import { modules } from './test.setup'

/**
 * These exercise the real Better Auth component rather than a stand-in for it:
 * the component is registered into the test backend, the sign-in helper below
 * writes through the component's own adapter, and the User + Profile rows are
 * created by the same `user.onCreate` trigger production uses. What is faked is
 * only the OAuth round trip, which is the one part that needs Google.
 */

function setup() {
  const t = convexTest(schema, modules)
  betterAuthTest.register(t)
  return t
}

type Backend = ReturnType<typeof setup>

/**
 * Puts a signed-in visitor in front of the app, as Better Auth would after an
 * OAuth callback: a `user` row, a live `session` row, and an identity carrying
 * both — plus, through `onCreateHandle`, the trigger that mints our own rows.
 */
async function signIn(
  t: Backend,
  overrides: {
    name?: string
    email?: string
    image?: string | null
    phoneNumberVerified?: boolean
  } = {},
) {
  const now = Date.now()
  const {
    name = 'רות לוי',
    email = 'ruth@example.com',
    image = 'https://example.com/ruth.jpg',
    phoneNumberVerified,
  } = overrides

  const authUser = await t.run(async (ctx) =>
    ctx.runMutation(components.betterAuth.adapter.create, {
      input: {
        model: 'user',
        data: {
          name,
          email,
          emailVerified: true,
          image,
          createdAt: now,
          updatedAt: now,
          ...(phoneNumberVerified === undefined ? {} : { phoneNumberVerified }),
        },
      },
      onCreateHandle: await createFunctionHandle(internal.auth.onCreate),
    }),
  )

  const session = await t.run(async (ctx) =>
    ctx.runMutation(components.betterAuth.adapter.create, {
      input: {
        model: 'session',
        data: {
          userId: authUser._id,
          token: `token-${authUser._id}`,
          expiresAt: now + 60 * 60 * 1000,
          createdAt: now,
          updatedAt: now,
        },
      },
    }),
  )

  return {
    authId: authUser._id as string,
    asViewer: t.withIdentity({
      subject: authUser._id as string,
      sessionId: session._id as string,
    }),
  }
}

/** Puts an existing User beyond the consent step, the way onboarding would. */
function consent(
  asViewer: ReturnType<Backend['withIdentity']>,
  overrides: Partial<{
    acceptedTerms: boolean
    acceptedPrivacy: boolean
    emailNotificationsEnabled: boolean
    language: 'en' | 'he'
  }> = {},
) {
  return asViewer.mutation(api.users.recordConsent, {
    acceptedTerms: true,
    acceptedPrivacy: true,
    emailNotificationsEnabled: true,
    language: 'he',
    ...overrides,
  })
}

/**
 * The single User row, or a loud failure.
 *
 * Every test here creates exactly one, so "there is one" is part of what is
 * being asserted rather than an assumption worth papering over with `!`.
 */
async function theUser(t: Backend) {
  const user = await t.run((ctx) => ctx.db.query('users').unique())

  return required(user, 'a users row')
}

async function theProfile(t: Backend) {
  const profile = await t.run((ctx) => ctx.db.query('profiles').unique())

  return required(profile, 'a profiles row')
}

function required<T>(value: T | null, what: string): T {
  if (value === null) throw new Error(`Expected ${what} to exist.`)

  return value
}

async function ban(t: Backend, authId: string) {
  await t.run(async (ctx) => {
    const user = await ctx.db
      .query('users')
      .withIndex('by_auth_id', (q) => q.eq('authId', authId))
      .unique()

    await ctx.db.patch(required(user, 'a users row')._id, {
      status: 'banned',
      bannedAt: Date.now(),
    })
  })
}

describe('first sign-in', () => {
  test('mints a User and a Profile from the identity provider', async () => {
    const t = setup()

    await signIn(t, { name: 'רות לוי', image: 'https://example.com/ruth.jpg' })

    const user = await theUser(t)
    const profile = await theProfile(t)

    expect(user).toMatchObject({ status: 'active' })
    expect(profile).toMatchObject({
      userId: user._id,
      displayName: 'רות לוי',
      photoUrl: 'https://example.com/ruth.jpg',
      bio: '',
    })
  })

  test('defaults email notifications on (spec §10)', async () => {
    const t = setup()

    await signIn(t)

    const user = await theUser(t)

    expect(user.emailNotificationsEnabled).toBe(true)
  })

  // The whole point of un-bundling: arriving through Google is not consent.
  test('records no consent — that is a separate, later act', async () => {
    const t = setup()

    await signIn(t)

    const user = await theUser(t)

    expect(user.consentedAt).toBeUndefined()
    expect(user.consentPolicyVersion).toBeUndefined()
  })

  test('survives a provider that hands over no photo', async () => {
    const t = setup()

    await signIn(t, { image: null })

    const profile = await theProfile(t)

    expect(profile.photoUrl).toBeUndefined()
  })
})

describe('viewer', () => {
  test('is Anonymous with no session', async () => {
    const t = setup()

    await expect(t.query(api.users.viewer, {})).resolves.toEqual({
      tier: 'anonymous',
    })
  })

  test('is Authenticated, un-consented, straight after social sign-in', async () => {
    const t = setup()

    const { asViewer } = await signIn(t)

    await expect(asViewer.query(api.users.viewer, {})).resolves.toMatchObject({
      tier: 'authenticated',
      hasConsented: false,
      displayName: 'רות לוי',
    })
  })

  test('is Authenticated once consent is recorded — consent is not a tier', async () => {
    const t = setup()

    const { asViewer } = await signIn(t)
    await consent(asViewer)

    await expect(asViewer.query(api.users.viewer, {})).resolves.toMatchObject({
      tier: 'authenticated',
      hasConsented: true,
    })
  })

  test('is Verified once Better Auth reports a verified phone', async () => {
    const t = setup()

    const { asViewer } = await signIn(t, { phoneNumberVerified: true })

    await expect(asViewer.query(api.users.viewer, {})).resolves.toMatchObject({
      tier: 'verified',
    })
  })

  // Spec §11: the phone number is collected but never leaves the server.
  test('never hands back a phone number', async () => {
    const t = setup()

    const { asViewer } = await signIn(t, { phoneNumberVerified: true })

    const viewer = await asViewer.query(api.users.viewer, {})
    expect(Object.keys(viewer)).not.toContain('phoneNumber')
    expect(JSON.stringify(viewer)).not.toMatch(/phone/i)
  })

  test('collapses a banned User to Anonymous even mid-session', async () => {
    const t = setup()

    const { authId, asViewer } = await signIn(t)
    await consent(asViewer)
    await ban(t, authId)

    await expect(asViewer.query(api.users.viewer, {})).resolves.toEqual({
      tier: 'anonymous',
    })
  })
})

describe('recordConsent', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    return () => vi.useRealTimers()
  })

  test('stamps the moment and the policy version onto the User', async () => {
    const t = setup()
    const at = new Date('2026-08-01T09:00:00Z')
    vi.setSystemTime(at)

    const { asViewer } = await signIn(t)
    await consent(asViewer)

    const user = await theUser(t)

    expect(user.consentedAt).toBe(at.getTime())
    expect(user.consentPolicyVersion).toBe(CONSENT_POLICY_VERSION)
  })

  // The consent record is the legal artifact: the moment, and the policy text
  // the visitor was actually shown. A replay must not move it forward onto a
  // version they never saw.
  test('never re-stamps a consent it has already recorded', async () => {
    const t = setup()
    vi.setSystemTime(new Date('2026-08-01T09:00:00Z'))

    const { asViewer } = await signIn(t)
    await consent(asViewer)
    const first = await theUser(t)

    // Half an hour on, and deliberately still inside the session's own hour —
    // the point is a live visitor replaying the step, not an expired one.
    vi.setSystemTime(new Date('2026-08-01T09:30:00Z'))
    await consent(asViewer)

    const again = await theUser(t)
    expect(again.consentedAt).toBe(first.consentedAt)
    expect(again.consentPolicyVersion).toBe(first.consentPolicyVersion)
  })

  // Preferences are not the consent record — the latest answer wins, which is
  // what makes a Settings screen possible later without a second mutation.
  test('still takes the latest email and language answers on a repeat', async () => {
    const t = setup()

    const { asViewer } = await signIn(t)
    await consent(asViewer, { emailNotificationsEnabled: true, language: 'he' })
    await consent(asViewer, {
      emailNotificationsEnabled: false,
      language: 'en',
    })

    const user = await theUser(t)
    expect(user.emailNotificationsEnabled).toBe(false)
    expect(user.language).toBe('en')
  })

  test('refuses either checkbox on its own', async () => {
    const t = setup()

    const { asViewer } = await signIn(t)

    await expect(consent(asViewer, { acceptedTerms: false })).rejects.toThrow()
    await expect(
      consent(asViewer, { acceptedPrivacy: false }),
    ).rejects.toThrow()

    const user = await theUser(t)

    expect(user.consentedAt).toBeUndefined()
  })

  // The form disables its own submit button, but that is a courtesy — the
  // server is the control, and this is the test that says so.
  test('refuses a hand-rolled request that skips the form entirely', async () => {
    const t = setup()

    const { asViewer } = await signIn(t)

    await expect(
      consent(asViewer, { acceptedTerms: false, acceptedPrivacy: false }),
    ).rejects.toThrow()
  })

  test('honours a declined email opt-in without blocking consent', async () => {
    const t = setup()

    const { asViewer } = await signIn(t)
    await consent(asViewer, { emailNotificationsEnabled: false })

    const user = await theUser(t)

    expect(user.consentedAt).toBeDefined()
    expect(user.emailNotificationsEnabled).toBe(false)
  })

  test('stores the locale the visitor consented in, for the email channel', async () => {
    const t = setup()

    const { asViewer } = await signIn(t)
    await consent(asViewer, { language: 'he' })

    const user = await theUser(t)

    expect(user.language).toBe('he')
  })

  test('is refused without a session', async () => {
    const t = setup()

    await expect(
      t.mutation(api.users.recordConsent, {
        acceptedTerms: true,
        acceptedPrivacy: true,
        emailNotificationsEnabled: true,
        language: 'en',
      }),
    ).rejects.toThrow()
  })

  test('is refused to a banned User', async () => {
    const t = setup()

    const { authId, asViewer } = await signIn(t)
    await ban(t, authId)

    await expect(consent(asViewer)).rejects.toThrow()
  })
})

describe('isBanned — the sign-in gate', () => {
  test('turns away a banned User', async () => {
    const t = setup()

    const { authId } = await signIn(t)
    await ban(t, authId)

    await expect(t.query(internal.users.isBanned, { authId })).resolves.toBe(
      true,
    )
  })

  test('lets an active User through', async () => {
    const t = setup()

    const { authId } = await signIn(t)

    await expect(t.query(internal.users.isBanned, { authId })).resolves.toBe(
      false,
    )
  })

  // The hook fires while the very first session is being created, which for a
  // brand-new account can race ahead of our row. Nobody arrives banned.
  test('lets an account it has never seen through', async () => {
    const t = setup()

    await expect(
      t.query(internal.users.isBanned, { authId: 'never-seen' }),
    ).resolves.toBe(false)
  })
})
