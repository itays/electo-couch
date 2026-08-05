import betterAuthTest from '@convex-dev/better-auth/test'
import { convexTest } from 'convex-test'
import { createFunctionHandle } from 'convex/server'
import { expect, test } from 'vitest'

import { api, components, internal } from './_generated/api'
import schema from './schema'
import { modules } from './test.setup'

function setup() {
  const t = convexTest(schema, modules)
  betterAuthTest.register(t)
  return t
}

type Backend = ReturnType<typeof setup>

async function signIn(t: Backend, phoneNumberVerified: boolean) {
  const now = Date.now()
  const authUser = await t.run(async (ctx) =>
    ctx.runMutation(components.betterAuth.adapter.create, {
      input: {
        model: 'user',
        data: {
          name: 'Ruth Levi',
          email: 'ruth@example.com',
          emailVerified: true,
          phoneNumberVerified,
          createdAt: now,
          updatedAt: now,
        },
      },
      onCreateHandle: await createFunctionHandle(internal.auth.onCreate),
    }),
  )

  const session = await t.run((ctx) =>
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

  return t.withIdentity({
    subject: authUser._id as string,
    sessionId: session._id as string,
  })
}

async function seedLocation(t: Backend) {
  await t.run((ctx) =>
    ctx.db.insert('locations', {
      slug: 'tel-aviv-yafo',
      nameHe: 'תל אביב - יפו',
      nameEn: 'Tel Aviv-Yafo',
      govIlCode: 5000,
      searchAliases: ['TEL AVIV - YAFO'],
      osmId: 13788561,
    }),
  )
}

test('a Verified user publishes an active offer', async () => {
  const t = setup()
  await seedLocation(t)
  const asViewer = await signIn(t, true)

  const posting = await asViewer.mutation(api.postings.create, {
    posting: {
      kind: 'offer',
      locationSlug: 'tel-aviv-yafo',
      whenNote: 'Oct 26–29, flexible',
      sleeps: 2,
      petsAllowed: true,
      smokingAllowed: false,
      accessible: false,
      hostingPreference: 'anyone',
    },
  })

  expect(posting).toMatchObject({
    kind: 'offer',
    locationSlug: 'tel-aviv-yafo',
    whenNote: 'Oct 26–29, flexible',
    status: 'active',
    sleeps: 2,
    petsAllowed: true,
    smokingAllowed: false,
    accessible: false,
    hostingPreference: 'anyone',
  })
  expect(posting._id).toBeTypeOf('string')
  expect(posting.authorId).toBeTypeOf('string')
})

test('the same mutation publishes an active request', async () => {
  const t = setup()
  await seedLocation(t)
  const asViewer = await signIn(t, true)

  const posting = await asViewer.mutation(api.postings.create, {
    posting: {
      kind: 'request',
      locationSlug: 'tel-aviv-yafo',
      whenNote: 'Arriving on election week',
      partySize: 3,
    },
  })

  expect(posting).toMatchObject({
    kind: 'request',
    locationSlug: 'tel-aviv-yafo',
    whenNote: 'Arriving on election week',
    status: 'active',
    partySize: 3,
  })
  expect(posting).not.toHaveProperty('sleeps')
  expect(posting).not.toHaveProperty('hostingPreference')
})

test('an Authenticated user cannot publish before phone verification', async () => {
  const t = setup()
  await seedLocation(t)
  const asViewer = await signIn(t, false)

  await expect(
    asViewer.mutation(api.postings.create, {
      posting: {
        kind: 'request',
        locationSlug: 'tel-aviv-yafo',
        whenNote: 'Election week',
        partySize: 1,
      },
    }),
  ).rejects.toThrow(/confirm a phone number/i)
})

test('a hand-rolled location outside the seeded vocabulary is refused', async () => {
  const t = setup()
  const asViewer = await signIn(t, true)

  await expect(
    asViewer.mutation(api.postings.create, {
      posting: {
        kind: 'request',
        locationSlug: 'somewhere-near-tel-aviv',
        whenNote: 'Election week',
        partySize: 1,
      },
    }),
  ).rejects.toThrow(/provided list/i)
})
