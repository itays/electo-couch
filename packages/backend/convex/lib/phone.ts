/**
 * The one spelling a phone number is allowed to have on this deployment.
 *
 * Better Auth's phone plugin writes whatever string reached
 * `/phone-number/verify` straight onto the `user` row, and its "is this number
 * already taken" check is a plain equality match on that column. So the shape
 * of the stored string *is* the uniqueness rule: if `+972501234567` and
 * `0501234567` were both storable, one phone would buy two Verified accounts,
 * and the whole point of the tier — one human, one account (spec §3) — would be
 * gone.
 *
 * Hence a single canonical form, E.164, checked on the way in. Turning what
 * somebody typed into that form is a separate job, and belongs where the typing
 * happens: `apps/web/src/verification/phone-number.ts`. This module only ever
 * answers yes or no, so that a request which skipped the form is judged by the
 * same rule as one that used it.
 */

/**
 * E.164, exactly: a `+`, a country code that cannot start with `0`, and 8 to 15
 * digits in total.
 *
 * The bounds are the standard's, not a guess at what a real number looks like.
 * Which subscriber lengths a given country actually issues is Twilio's
 * business, and it says so plainly by refusing to send; this expression exists
 * to guarantee one string per number, not to validate reachability.
 */
const E164 = /^\+[1-9]\d{7,14}$/

/**
 * Is this the canonical spelling of a phone number?
 *
 * Deliberately not limited to `+972`. The guests this app is built for are
 * flying in to vote, and a large share of them carry a foreign SIM — an
 * Israel-only rule would lock out exactly the people the directory exists to
 * introduce.
 */
export function isE164(value: string): boolean {
  return E164.test(value)
}
