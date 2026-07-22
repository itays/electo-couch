/**
 * The three-tier access model (spec §3, ADR-0003) in one place.
 *
 * The tier is **derived, never stored** — there is no `tier` column anywhere.
 * Storing it would create a second source of truth that has to be kept in step
 * with the phone plugin and the ban switch; deriving it means the facts that
 * decide access are the only things anyone can get wrong.
 *
 * Everything that gates on access reads the tier from here, and it is derived
 * exactly once per request — in the `viewer` query — so the web app is handed a
 * tier rather than the raw facts it would otherwise have to re-combine.
 */

export type AccessTier = 'anonymous' | 'authenticated' | 'verified'

/** The Better Auth half of the answer: the phone plugin owns this column. */
type AuthUser = {
  phoneNumberVerified?: boolean | null
}

/**
 * Our half — the User's own `status`, spelled exactly as the schema and
 * CONTEXT.md spell it, so no caller has to translate it into some local boolean
 * on the way in.
 */
type AppUser = {
  status: 'active' | 'banned'
}

/**
 * @param authUser - The Better Auth user row, or `null` when there is no
 * session at all.
 * @param appUser - The matching app-side User row.
 */
export function accessTierOf(
  authUser: AuthUser | null | undefined,
  appUser: AppUser,
): AccessTier {
  // A ban is account-wide (CONTEXT.md, spec §12). Sign-in is rejected outright,
  // but a session minted *before* the ban would otherwise still be live — so a
  // banned User collapses to Anonymous here too, and reaches nothing but the
  // landing page.
  if (!authUser || appUser.status === 'banned') return 'anonymous'

  // `phoneNumberVerified` is absent until Better Auth's phone plugin writes it,
  // which for a User created by social login alone is never. Anything other
  // than a literal `true` is not verified.
  return authUser.phoneNumberVerified === true ? 'verified' : 'authenticated'
}
