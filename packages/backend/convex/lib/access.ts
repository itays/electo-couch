/**
 * The three-tier access model (spec §3, ADR-0003) in one place.
 *
 * The tier is **derived, never stored** — there is no `tier` column anywhere.
 * Storing it would create a second source of truth that has to be kept in step
 * with the phone plugin and the ban switch; deriving it means the two facts
 * that decide access are the only things anyone can get wrong.
 *
 * Everything that gates on access reads the tier from here, and it is derived
 * exactly once per request — in the `viewer` query — so the web app is handed a
 * tier rather than the two raw facts it would otherwise have to re-combine.
 */

export const ACCESS_TIERS = ['anonymous', 'authenticated', 'verified'] as const

export type AccessTier = (typeof ACCESS_TIERS)[number]

/** The Better Auth half of the answer: the phone plugin owns this column. */
type AuthUser = {
  phoneNumberVerified?: boolean | null
}

/** Our half: `status` lives on the app-side User row (spec §4). */
type AppUser = {
  banned: boolean
}

/**
 * @param authUser - The Better Auth user row, or `null` when there is no
 * session at all.
 * @param appUser - The app-side User row's ban state. Optional so a caller that
 * has only just resolved the session can still ask.
 */
export function accessTierOf(
  authUser: AuthUser | null | undefined,
  appUser?: AppUser,
): AccessTier {
  // A ban is account-wide (CONTEXT.md, spec §12). Sign-in is rejected outright,
  // but a session minted *before* the ban would otherwise still be live — so a
  // banned User collapses to Anonymous here too, and reaches nothing but the
  // landing page.
  if (!authUser || appUser?.banned) return 'anonymous'

  // `phoneNumberVerified` is absent until Better Auth's phone plugin writes it,
  // which for a User created by social login alone is never. Anything other
  // than a literal `true` is not verified.
  return authUser.phoneNumberVerified === true ? 'verified' : 'authenticated'
}
