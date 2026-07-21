/**
 * The locale vocabulary: what V0 ships, and which way each one reads.
 *
 * Spec §9 fixes Hebrew + English for V0 and English as the ultimate fallback.
 * A third locale is meant to be a drop-in: add it here and add its catalog.
 */

export const SUPPORTED_LOCALES = ['en', 'he'] as const

export type Locale = (typeof SUPPORTED_LOCALES)[number]

/** The locale served when nothing else resolves (spec §9). */
export const FALLBACK_LOCALE: Locale = 'en'

export type Direction = 'ltr' | 'rtl'

const RTL_LOCALES = new Set<Locale>(['he'])

/**
 * Narrows an untrusted string — a cookie value, a query param — to a Locale.
 * Everything reaching the app from outside goes through here, so an unknown
 * value degrades to the fallback instead of reaching i18next or the `dir`
 * attribute.
 */
export function isLocale(value: string | undefined | null): value is Locale {
  return (SUPPORTED_LOCALES as readonly string[]).includes(value as string)
}

export function directionOf(locale: Locale): Direction {
  return RTL_LOCALES.has(locale) ? 'rtl' : 'ltr'
}

/**
 * Persisted language choice (spec §9: cookie only, no per-User field in V0, so
 * it has to work for anonymous visitors too).
 *
 * Read server-side for first paint and written client-side on switch — this is
 * a UI preference, not a credential, so it is deliberately not `HttpOnly`.
 */
export const LOCALE_COOKIE_NAME = 'ec_locale'

/** ~1 year, per spec §9's "long-lived". */
export const LOCALE_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 365
