import { type Locale, isLocale } from './locale'
import { negotiateLocale } from './negotiate'

export type LocaleSignals = {
  /** Raw value of the locale cookie, if the visitor has ever switched. */
  cookieValue?: string | null
  /** Raw `Accept-Language` request header. */
  acceptLanguage?: string | null
}

/**
 * The single locale decision, made server-side before first paint (spec §9):
 * an explicit choice beats the browser's guess, and English catches the rest.
 *
 * Deliberately free of any request/framework types so it can be unit-tested and
 * reused from anywhere a cookie and a header can be read.
 */
export function resolveLocale({
  cookieValue,
  acceptLanguage,
}: LocaleSignals): Locale {
  if (isLocale(cookieValue)) return cookieValue

  return negotiateLocale(acceptLanguage)
}
