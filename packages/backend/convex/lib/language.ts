import { v } from 'convex/values'

/**
 * The per-User language, stored for the **email** channel only (spec §9, §10).
 *
 * The app's own language is cookie-driven and works for anonymous visitors, so
 * there is no per-User app-language field. An email, though, is composed on the
 * server hours after the recipient's last request — there is no cookie to read
 * — so the recipient's locale has to be on the row.
 *
 * The locale vocabulary itself lives in `packages/i18n/src/locale.ts`. It is
 * restated here as a validator rather than imported: importing the i18n barrel
 * would drag i18next and react-i18next into the Convex bundle for the sake of a
 * two-element union. Keep the two lists in step when a third locale lands.
 */
export const languageValidator = v.union(v.literal('en'), v.literal('he'))

export type Language = typeof languageValidator.type

/** Matches `FALLBACK_LOCALE` in `packages/i18n` — English is the last resort. */
export const FALLBACK_LANGUAGE: Language = 'en'
