/**
 * The rules around a one-time code that are ours rather than Better Auth's or
 * Twilio's — currently one, and the one the Verified tier rests on.
 */

import { isE164 } from './phone'

import type { TwilioVerify } from './twilio'

/**
 * What Better Auth's `verifyOTP` hook decides, as a rule of its own.
 *
 * Lifted out of the closure in `auth.ts` because of what it guards rather than
 * how big it is. `/phone-number/verify` is the endpoint that *writes* the phone
 * number onto the user row, and Better Auth does not run
 * `phoneNumberValidator` on it — only on `/phone-number/send-otp`. So the form
 * in `apps/web` is not a control here: a hand-rolled request can post
 * `0501234567` to verify with a code Twilio is genuinely holding for that
 * number, and without this it would be written as a *different* phone from the
 * `+972501234567` already verified on someone else's account. One human, two
 * Verified accounts, which is the thing the tier exists to prevent
 * (see `phone.ts`).
 */
export async function otpIsValid(
  { phoneNumber, code }: { phoneNumber: string; code: string },
  verify: Pick<TwilioVerify, 'check'>,
): Promise<boolean> {
  // Refused before Twilio is asked, not after: Twilio has no opinion about
  // which spellings this deployment is willing to store, and would approve the
  // code perfectly happily.
  if (!isE164(phoneNumber)) return false

  return verify.check(phoneNumber, code)
}
