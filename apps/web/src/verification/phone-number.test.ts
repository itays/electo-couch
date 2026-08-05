import { describe, expect, test } from 'vitest'

import { toE164 } from './phone-number'

/**
 * What people actually type, turned into the one spelling the backend stores.
 *
 * The canonical form is the sybil defence — one phone, one Verified account
 * (`packages/backend/convex/lib/phone.ts`) — but nobody types E.164. This is
 * the only place that gap is closed, so it is the only place these inputs are
 * pinned.
 */
describe('toE164', () => {
  test('takes a canonical number unchanged', () => {
    expect(toE164('+972501234567')).toBe('+972501234567')
  })

  // How an Israeli writes their own number, which is how most of this
  // directory's hosts will write theirs.
  test('reads a bare national number as Israeli', () => {
    expect(toE164('0501234567')).toBe('+972501234567')
    expect(toE164('050-123-4567')).toBe('+972501234567')
    expect(toE164('050 123 4567')).toBe('+972501234567')
  })

  test('drops the trunk zero rather than keeping it after the country code', () => {
    expect(toE164('0501234567')).toBe('+972501234567')
    expect(toE164('0501234567')).not.toContain('9720')
  })

  // A guest flying in from abroad types their own number, which is the whole
  // reason this is not Israel-only.
  test('keeps a foreign number in whatever country it belongs to', () => {
    expect(toE164('+1 (415) 555-2671')).toBe('+14155552671')
    expect(toE164('+44 20 7183 8750')).toBe('+442071838750')
  })

  test('reads 00 as the international prefix it is', () => {
    expect(toE164('00972501234567')).toBe('+972501234567')
    expect(toE164('00 1 415 555 2671')).toBe('+14155552671')
  })

  // A Hebrew keyboard inserts directional marks around Latin digits, and they
  // arrive in the value invisibly — a number that looks right and is rejected
  // is the worst possible failure on a verification screen.
  test('survives the bidi marks a Hebrew keyboard leaves behind', () => {
    expect(toE164('‎+972501234567‏')).toBe('+972501234567')
    expect(toE164('‏050-123-4567')).toBe('+972501234567')
  })

  test('ignores surrounding whitespace', () => {
    expect(toE164('  +972501234567  ')).toBe('+972501234567')
  })

  // Ambiguous rather than wrong: this could be an Israeli number missing its
  // `+`, or a national number in a country whose code starts with 9. Guessing
  // would silently text a stranger, so the field asks instead.
  test('refuses an international number with neither + nor 00', () => {
    expect(toE164('972501234567')).toBeNull()
  })

  test('refuses a number too short to be one', () => {
    expect(toE164('')).toBeNull()
    expect(toE164('+')).toBeNull()
    expect(toE164('050')).toBeNull()
  })

  // The generic E.164 bounds are wide enough that a half-typed Israeli number
  // passes them. For the one country whose numbering we can rely on, the length
  // is known — 9 digits after the code — and worth checking, however the number
  // was written.
  test('holds an Israeli number to the length Israeli numbers have', () => {
    expect(toE164('0501234')).toBeNull()
    expect(toE164('+9725012345')).toBeNull()
    expect(toE164('05012345678')).toBeNull()
  })

  // An OTP is an SMS, and an Israeli landline cannot receive one. Refusing it
  // here says so; sending it costs a message and then silence.
  test('refuses an Israeli landline, which no code can reach', () => {
    expect(toE164('03-123-4567')).toBeNull()
    expect(toE164('+97231234567')).toBeNull()
  })

  test('refuses letters', () => {
    expect(toE164('050-CALL-ME')).toBeNull()
    expect(toE164('not a phone number')).toBeNull()
  })

  test('refuses a number longer than E.164 allows', () => {
    expect(toE164('+1234567890123456')).toBeNull()
  })

  // Every accepted answer has to be one the backend will also accept, or the
  // sheet sends an SMS request that comes back rejected for no visible reason.
  test('only ever answers with a canonical number', () => {
    const inputs = [
      '+972501234567',
      '0501234567',
      '050-123-4567',
      '00972501234567',
      '+1 (415) 555-2671',
    ]

    for (const input of inputs) {
      expect(toE164(input)).toMatch(/^\+[1-9]\d{7,14}$/)
    }
  })
})
