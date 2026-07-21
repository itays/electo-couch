/**
 * i18next config, per-locale catalogs, and locale/direction helpers (spec §9).
 *
 * V0 locales are Hebrew + English. Initial locale is resolved server-side from
 * `Accept-Language` (cookie overrides), so first paint carries both the right
 * language and the right `dir` — no flash of wrong direction.
 */

export {
  FALLBACK_LOCALE,
  LOCALE_COOKIE_MAX_AGE_SECONDS,
  LOCALE_COOKIE_NAME,
  SUPPORTED_LOCALES,
  directionOf,
  isLocale,
} from './locale'
export type { Direction, Locale } from './locale'

export { localeCookieString } from './cookie'

export { negotiateLocale } from './negotiate'
export { resolveLocale } from './resolve'
export type { LocaleSignals } from './resolve'

export { createI18n, resources } from './i18n'
