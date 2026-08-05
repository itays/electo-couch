/**
 * What somebody typed, as the one spelling the backend will store.
 *
 * Better Auth writes the string it is given straight onto the `user` row and
 * treats that column as the "one phone, one account" key, so the canonical form
 * is the sybil defence rather than a formatting nicety — the reasoning is in
 * `packages/backend/convex/lib/phone.ts`, which refuses anything else.
 *
 * That leaves this the only place a `050-123-4567` becomes a `+972501234567`.
 * The rule is deliberately expressed twice — strictly here, strictly again in
 * the backend — for the same reason `ConsentForm` mirrors `consentIsComplete`:
 * shipping a Convex module to the browser to save a regex is the worse trade.
 * The two cannot drift into a *hole*, only into a visible rejection, because
 * the backend accepts exactly one spelling whatever this function does.
 */

/** Mirrors `isE164` in the backend. That one decides; this one predicts. */
const E164 = /^\+[1-9]\d{7,14}$/

/**
 * An Israeli **mobile** number, which the generic bounds above are far too wide
 * to describe: nine digits after the country code, the first of them a `5`.
 *
 * Checked on top of E.164 for `+972` and nothing else, because Israel is the
 * one country whose numbering this app can assume — and the two things it
 * catches both end in silence otherwise. A half-typed number passes E.164
 * comfortably, and a landline (`+9723…`) is a perfectly valid number that
 * cannot receive a text, so an OTP sent to one is a message spent on nothing.
 *
 * Stricter than the backend, deliberately: being stricter here can only turn a
 * doomed request into an answerable message on the same screen.
 */
const ISRAELI_MOBILE = /^\+9725\d{8}$/

const ISRAEL = '+972'

/**
 * Characters people put in phone numbers, plus the ones a Hebrew keyboard
 * inserts on its own: U+200E/U+200F (the directional marks that bracket Latin
 * digits in RTL text) and U+00A0. All of them arrive invisibly inside the value
 * and would otherwise reject a number that looks perfectly correct on screen.
 */
const NOISE = /[\s ‎‏().\-‐-―]/g

/**
 * @returns the number in E.164, or `null` if it is not one — which the sheet
 * shows as "check that number" rather than spending an SMS to find out.
 */
export function toE164(input: string): string | null {
  const cleaned = input.replace(NOISE, '')

  const candidate = cleaned.startsWith('+')
    ? cleaned
    : cleaned.startsWith('00')
      ? // The other way an international prefix is written, everywhere outside
        // North America.
        `+${cleaned.slice(2)}`
      : cleaned.startsWith('0')
        ? // A trunk prefix, which E.164 has no room for. Israel is the assumed
          // country for a number written this way — it is how every local
          // writes their own — and the leading zero has to go with it.
          `${ISRAEL}${cleaned.slice(1)}`
        : // Neither a country code nor a trunk zero. `972501234567` could be an
          // Israeli number missing its `+` or a national number somewhere whose
          // code starts with 9 — guessing would text a stranger, so refuse and
          // let the field ask.
          cleaned

  if (!E164.test(candidate)) return null

  if (candidate.startsWith(ISRAEL) && !ISRAELI_MOBILE.test(candidate)) {
    return null
  }

  return candidate
}
