import { useRouter } from '@tanstack/react-router'

import { authClient } from '#/lib/auth-client'
import { PhoneVerifySheet } from './phone-verify-sheet'

import type { VerifyOutcome } from './phone-verify-sheet'
import type { VerifiedAction } from './use-verified-action'

/**
 * Everything the verify sheet is not allowed to know: Better Auth, the session,
 * and the router.
 *
 * Three responsibilities, and the middle one is the whole reason this is a
 * component rather than two inline callbacks:
 *
 *  1. Call the phone plugin's two endpoints, and turn Better Auth's error codes
 *     into the outcomes the sheet has copy for.
 *  2. **Re-read the session once the number is on the row.** `/phone-number/verify`
 *     with `updatePhoneNumber` returns the existing token in its body and sends
 *     no fresh `Set-Cookie` (ITA-17, Better Auth #1697) — so nothing refreshes
 *     on its own, and a visitor who has just verified would sit on a Browse
 *     screen still telling them to verify.
 *  3. Release the action they were trying to take, once the tier has actually
 *     moved.
 */
export function PhoneVerification({ action }: { action: VerifiedAction }) {
  const router = useRouter()

  const sendOtp = async (phoneNumber: string) => {
    const { error } = await authClient.phoneNumber.sendOtp({ phoneNumber })

    // The client returns errors rather than throwing them, so an unchecked call
    // here would look exactly like a code that was sent.
    if (error) throw new Error(`Could not send an OTP: ${error.code}`)
  }

  const verify = async (
    phoneNumber: string,
    code: string,
  ): Promise<VerifyOutcome> => {
    const { error } = await authClient.phoneNumber.verify({
      phoneNumber,
      code,
      // The flag this whole ticket turns on: attach the number to the session
      // the visitor already has, rather than signing anybody in by phone. See
      // `packages/backend/convex/auth.ts`.
      updatePhoneNumber: true,
    })

    if (error) {
      const outcome = OUTCOME_BY_ERROR_CODE[error.code ?? '']

      // An unrecognised code is not a refusal we can explain, so it is thrown
      // and the sheet says so. Guessing "wrong code" at a broken deployment
      // would have the visitor retyping a correct code until they gave up.
      if (!outcome) throw new Error(`Could not verify a phone: ${error.code}`)

      return outcome
    }

    // Point 2 above. Both halves are needed and they refresh different things:
    // Better Auth's own cached session, and this app's server-resolved viewer,
    // which is what `_authed` reads to decide the tier.
    await authClient.getSession()
    await router.invalidate()

    action.release()

    return 'verified'
  }

  return (
    <PhoneVerifySheet
      open={action.verifying}
      onOpenChange={(open) => {
        if (!open) action.abandon()
      }}
      onSendOtp={sendOtp}
      onVerify={verify}
    />
  )
}

/**
 * Better Auth's phone-plugin error codes, as things a visitor can be told.
 *
 * The first four are all one sentence to them — the code they typed will not
 * work, send another — however different they are to us. `PHONE_NUMBER_EXIST`
 * is the one that is genuinely different: no amount of retyping fixes a number
 * that is verified on somebody else's account.
 *
 * Anything absent from this map is a deployment problem, not a visitor one.
 */
const OUTCOME_BY_ERROR_CODE: Record<string, VerifyOutcome | undefined> = {
  INVALID_OTP: 'wrongCode',
  OTP_EXPIRED: 'wrongCode',
  OTP_NOT_FOUND: 'wrongCode',
  TOO_MANY_ATTEMPTS: 'wrongCode',
  PHONE_NUMBER_EXIST: 'taken',
}
