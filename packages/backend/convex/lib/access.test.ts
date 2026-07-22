import { describe, expect, test } from 'vitest'

import { accessTierOf } from './access'

describe('accessTierOf', () => {
  test('no session is Anonymous', () => {
    expect(accessTierOf(null)).toBe('anonymous')
  })

  test('a session without a verified phone is Authenticated', () => {
    expect(accessTierOf({ phoneNumberVerified: false })).toBe('authenticated')
  })

  test('a verified phone is Verified', () => {
    expect(accessTierOf({ phoneNumberVerified: true })).toBe('verified')
  })

  // Better Auth only writes `phoneNumberVerified` once the phone plugin has
  // touched the row, so every User created by ITA-22 arrives without the field.
  // Absent has to read as "not verified", never as "verified".
  test('an absent phoneNumberVerified is Authenticated, not Verified', () => {
    expect(accessTierOf({})).toBe('authenticated')
    expect(accessTierOf({ phoneNumberVerified: undefined })).toBe(
      'authenticated',
    )
    expect(accessTierOf({ phoneNumberVerified: null })).toBe('authenticated')
  })

  test('a banned User is Anonymous whatever their phone says', () => {
    expect(accessTierOf({ phoneNumberVerified: true }, { banned: true })).toBe(
      'anonymous',
    )
    expect(accessTierOf({ phoneNumberVerified: false }, { banned: true })).toBe(
      'anonymous',
    )
  })
})
