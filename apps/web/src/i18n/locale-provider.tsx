import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import { I18nextProvider } from 'react-i18next'
import {
  type Direction,
  type Locale,
  createI18n,
  directionOf,
  localeCookieString,
} from '@electo-couch/i18n'
import { DirectionProvider } from '@electo-couch/ui'

import type { ReactNode } from 'react'

type LocaleContextValue = {
  locale: Locale
  direction: Direction
  setLocale: (locale: Locale) => void
}

const LocaleContext = createContext<LocaleContextValue | null>(null)

/**
 * Owns the active locale for the whole app.
 *
 * `initialLocale` is resolved on the server before first paint (spec §9), so the
 * very first HTML already carries the right language and `dir`. After hydration
 * this provider is the single source of truth — the server is never consulted
 * again, which is what makes switching instant and keeps it working for
 * anonymous visitors.
 */
export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale
  children: ReactNode
}) {
  // Same reasoning as the Convex client: build it in the initialiser so a server
  // render never shares one request's i18next instance with another's.
  const [i18n] = useState(() => createI18n(initialLocale))
  const [locale, setLocaleState] = useState(initialLocale)

  const setLocale = useCallback(
    (next: Locale) => {
      setLocaleState(next)
      void i18n.changeLanguage(next)
      // biome-ignore lint/suspicious/noDocumentCookie: the suggested CookieStore
      // API is Chromium-only — Safari and Firefox would silently stop persisting
      // the language, which is exactly the bug this line exists to prevent.
      document.cookie = localeCookieString(next, {
        secure: window.location.protocol === 'https:',
      })
    },
    [i18n],
  )

  const direction = directionOf(locale)

  // The shell renders `<html lang dir>` from this same state, so in the app this
  // is belt-and-braces. It is here because `dir` being wrong is the one failure
  // this ticket exists to prevent, and React's handling of attributes on a
  // hydrated `<html>` is the shakiest part of that path.
  useEffect(() => {
    document.documentElement.lang = locale
    document.documentElement.dir = direction
  }, [locale, direction])

  return (
    <LocaleContext.Provider value={{ locale, direction, setLocale }}>
      <I18nextProvider i18n={i18n}>
        {/* Radix primitives read direction from context, not from the DOM —
            without this, menus and popovers would flip the wrong way in Hebrew. */}
        <DirectionProvider dir={direction}>{children}</DirectionProvider>
      </I18nextProvider>
    </LocaleContext.Provider>
  )
}

export function useLocale(): LocaleContextValue {
  const value = useContext(LocaleContext)

  if (!value) {
    throw new Error('useLocale must be used within a LocaleProvider')
  }

  return value
}
