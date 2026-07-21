import {
  LOCALE_COOKIE_MAX_AGE_SECONDS,
  LOCALE_COOKIE_NAME,
  type Locale,
} from './locale'

/**
 * Serialises the language cookie for `document.cookie`.
 *
 * The switch is written in the browser rather than through a server round trip:
 * this is a UI preference, not a credential, so there is nothing to sign and no
 * reason to make the visitor wait. The server only ever *reads* it, to get first
 * paint right (spec §9).
 */
export function localeCookieString(
  locale: Locale,
  { secure = true }: { secure?: boolean } = {},
): string {
  const attributes = [
    `${LOCALE_COOKIE_NAME}=${locale}`,
    'Path=/',
    `Max-Age=${LOCALE_COOKIE_MAX_AGE_SECONDS}`,
    // Lax rather than Strict: someone following a link from a notification
    // email should still arrive in the language they picked.
    'SameSite=Lax',
  ]

  // Browsers reject `Secure` cookies on insecure origins, which would silently
  // break the switcher on http://localhost.
  if (secure) attributes.push('Secure')

  return attributes.join('; ')
}
