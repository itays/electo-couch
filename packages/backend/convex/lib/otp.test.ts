import { describe, expect, test, vi } from 'vitest'

import { otpIsValid } from './otp'

/**
 * The rule that decides what may become a *verified* phone number.
 *
 * Better Auth runs `phoneNumberValidator` on `/phone-number/send-otp` and not
 * on `/phone-number/verify` — but verify is the endpoint that writes. So a
 * request that never touched the app's form can post any spelling it likes to
 * verify, and this is the only thing between that and a second Verified
 * account for a phone that already has one.
 */
describe('otpIsValid', () => {
  const approving = () => ({ check: vi.fn().mockResolvedValue(true) })

  test('approves the right code for a canonical number', async () => {
    await expect(
      otpIsValid({ phoneNumber: '+972501234567', code: '123456' }, approving()),
    ).resolves.toBe(true)
  })

  test('takes Twilio at its word when it refuses', async () => {
    const verify = { check: vi.fn().mockResolvedValue(false) }

    await expect(
      otpIsValid({ phoneNumber: '+972501234567', code: '000000' }, verify),
    ).resolves.toBe(false)
  })

  test('hands Twilio exactly the number and code it was given', async () => {
    const verify = approving()

    await otpIsValid({ phoneNumber: '+972501234567', code: '123456' }, verify)

    expect(verify.check).toHaveBeenCalledWith('+972501234567', '123456')
  })

  // The whole point: a number in any other spelling is refused *before* Twilio
  // is asked, so a correct code cannot verify a non-canonical string onto the
  // row. Twilio would happily approve `0501234567` if it had a pending
  // verification for it.
  test.each([
    ['a national-format number', '0501234567'],
    ['a 00-prefixed number', '00972501234567'],
    ['a number with separators', '+972-50-123-4567'],
    ['a number with spaces', '+972 50 123 4567'],
    ['nothing at all', ''],
  ])('refuses %s without asking Twilio', async (_what, phoneNumber) => {
    const verify = approving()

    await expect(
      otpIsValid({ phoneNumber, code: '123456' }, verify),
    ).resolves.toBe(false)
    expect(verify.check).not.toHaveBeenCalled()
  })
})
