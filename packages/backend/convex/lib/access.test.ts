import { describe, expect, test } from 'vitest'

import { accessTierOf } from './access'

const active = { status: 'active' } as const
const banned = { status: 'banned' } as const

describe('accessTierOf', () => {
  test('no session is Anonymous', () => {
    expect(accessTierOf(null, active)).toBe('anonymous')
  })

  test('a session without a verified phone is Authenticated', () => {
    expect(accessTierOf({ phoneNumberVerified: false }, active)).toBe(
      'authenticated',
    )
  })

  test('a verified phone is Verified', () => {
    expect(accessTierOf({ phoneNumberVerified: true }, active)).toBe('verified')
  })

  // Better Auth only writes `phoneNumberVerified` once the phone plugin has
  // touched the row, so every User created by ITA-22 arrives without the field.
  // Absent has to read as "not verified", never as "verified".
  test('an absent phoneNumberVerified is Authenticated, not Verified', () => {
    expect(accessTierOf({}, active)).toBe('authenticated')
    expect(accessTierOf({ phoneNumberVerified: undefined }, active)).toBe(
      'authenticated',
    )
    expect(accessTierOf({ phoneNumberVerified: null }, active)).toBe(
      'authenticated',
    )
  })

  test('a banned User is Anonymous whatever their phone says', () => {
    expect(accessTierOf({ phoneNumberVerified: true }, banned)).toBe(
      'anonymous',
    )
    expect(accessTierOf({ phoneNumberVerified: false }, banned)).toBe(
      'anonymous',
    )
  })
})
