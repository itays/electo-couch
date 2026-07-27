/**
 * Consent, un-bundled (spec §11).
 *
 * Israeli §11 notice duty and GDPR Art. 13 both want consent that is a separate,
 * deliberate act — not something a visitor is deemed to have given by clicking
 * "Sign in with Google". So this is modelled as three independent answers, two
 * of which are required, and the pair is recorded on the User together with the
 * version of the policy text they were shown.
 */

/**
 * The version string stamped onto `User.consentedAt`'s row.
 *
 * Dated rather than numbered so a record read years later says *when* the text
 * was current without a lookup table. **Bump this whenever the Terms or the
 * privacy notice change materially** — a stale version on a User is the thing
 * that makes the consent record indefensible.
 */
export const CONSENT_POLICY_VERSION = '2026-07-22'

export type ConsentAnswers = {
  acceptedTerms: boolean
  acceptedPrivacy: boolean
  /**
   * The separate email-notification opt-in (spec §10). Deliberately not part of
   * the completeness test: it is a preference, not a permission to hold data,
   * and bundling it would recreate exactly the all-or-nothing tick §11 rules
   * out.
   */
  emailNotificationsEnabled?: boolean
}

export function consentIsComplete({
  acceptedTerms,
  acceptedPrivacy,
}: ConsentAnswers): boolean {
  return acceptedTerms && acceptedPrivacy
}
