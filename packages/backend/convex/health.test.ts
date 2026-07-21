import { convexTest } from 'convex-test'
import { expect, test } from 'vitest'

import { api } from './_generated/api'
import schema from './schema'
import { modules } from './test.setup'

test('ping answers, so a caller can prove the backend is reachable', async () => {
  const t = convexTest(schema, modules)

  await expect(t.query(api.health.ping, {})).resolves.toMatchObject({
    ok: true,
  })
})

test('ping reports the backend clock, not a baked-in constant', async () => {
  const t = convexTest(schema, modules)
  const before = Date.now()

  const { serverTime } = await t.query(api.health.ping, {})

  expect(serverTime).toBeGreaterThanOrEqual(before)
  expect(serverTime).toBeLessThanOrEqual(Date.now())
})
