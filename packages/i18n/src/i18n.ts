import i18next from 'i18next'
import { initReactI18next } from 'react-i18next'

import { FALLBACK_LOCALE, type Locale, SUPPORTED_LOCALES } from './locale'
import en from './catalogs/en.json'
import he from './catalogs/he.json'

import type { i18n as I18n } from 'i18next'

/**
 * One namespace, one JSON file per locale (spec §9). `translation` is i18next's
 * default namespace, so callers write `t('landing.title')` with no prefix.
 */
export const resources: Record<Locale, { translation: typeof en }> = {
  en: { translation: en },
  he: { translation: he },
}

/**
 * Types every `t()` key against the English catalog — a typo or a key added to
 * one catalog and not the other fails `typecheck` rather than rendering the raw
 * key to a visitor. `i18n.test.ts` covers the runtime half (catalog parity).
 */
declare module 'i18next' {
  interface CustomTypeOptions {
    resources: { translation: typeof en }
  }
}

/**
 * Builds a fully-initialised i18next instance pinned to one locale.
 *
 * A *new* instance every call, never a module-level singleton: on the server a
 * single Worker isolate serves many requests concurrently, so shared mutable
 * language state would let one visitor's locale leak into another's render.
 * The browser gets exactly one, created once by `LocaleProvider`.
 */
export function createI18n(locale: Locale): I18n {
  const instance = i18next.createInstance()

  instance.use(initReactI18next).init({
    lng: locale,
    fallbackLng: FALLBACK_LOCALE,
    supportedLngs: SUPPORTED_LOCALES,
    resources,
    // React escapes for us; letting i18next escape too double-encodes.
    interpolation: { escapeValue: false },
    // Catalogs are bundled, not fetched, so there is nothing to suspend on —
    // and suspending here would stall SSR.
    react: { useSuspense: false },
  })

  return instance
}
