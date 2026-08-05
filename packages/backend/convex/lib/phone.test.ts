import { describe, expect, test } from 'vitest'

import { isE164 } from './phone'

/**
 * The canonical form is the sybil defence, not a formatting preference.
 *
 * Better Auth stores whatever string reaches `/phone-number/verify` and refuses
 * a number some *other* user already holds — so if `+972501234567` and
 * `0501234567` could both be stored, one phone would buy two Verified accounts
 * and the tier would mean nothing. One number, one spelling, or the check is
 * decorative.
 */
describe('isE164', () => {
  test('accepts an Israeli mobile in canonical form', () => {
    expect(isE164('+972501234567')).toBe(true)
  })

  // The guests this app exists for are flying in — a large share of them carry
  // a foreign SIM, so anything E.164 has to be accepted, not just +972.
  test('accepts foreign numbers, which arriving voters will have', () => {
    expect(isE164('+14155552671')).toBe(true)
    expect(isE164('+442071838750')).toBe(true)
    expect(isE164('+33612345678')).toBe(true)
  })

  test('rejects a national-format number, plus sign absent', () => {
    expect(isE164('0501234567')).toBe(false)
    expect(isE164('972501234567')).toBe(false)
  })

  // `00` is the other way people write an international prefix. It is not
  // E.164, and normalising it is the caller's job (see the web app's
  // `toE164`) — accepting it here would be a second spelling of one number.
  test('rejects the 00 international prefix', () => {
    expect(isE164('00972501234567')).toBe(false)
  })

  test('rejects a country code starting with zero', () => {
    expect(isE164('+0972501234567')).toBe(false)
  })

  // Everything a human types to make a number readable. Each one is a distinct
  // string for the same phone, which is exactly what must not be storable.
  test('rejects separators, spaces and punctuation', () => {
    expect(isE164('+972-50-123-4567')).toBe(false)
    expect(isE164('+972 50 123 4567')).toBe(false)
    expect(isE164('+972 (50) 1234567')).toBe(false)
    expect(isE164(' +972501234567')).toBe(false)
    expect(isE164('+972501234567 ')).toBe(false)
  })

  test('rejects letters and empty input', () => {
    expect(isE164('')).toBe(false)
    expect(isE164('+')).toBe(false)
    expect(isE164('+972 50 CALL ME')).toBe(false)
    expect(isE164('not a phone number')).toBe(false)
  })

  // E.164 caps the whole number at 15 digits. The floor is set well below any
  // real mobile number rather than at a plausible-looking minimum: this
  // function's job is to pin one spelling per number, and deciding which short
  // numbers exist in which country is Twilio's.
  test('rejects numbers outside the E.164 length bounds', () => {
    expect(isE164('+1234567')).toBe(false)
    expect(isE164('+12345678')).toBe(true)
    expect(isE164('+123456789012345')).toBe(true)
    expect(isE164('+1234567890123456')).toBe(false)
  })
})
