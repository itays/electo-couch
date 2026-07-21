import { createServerFn } from '@tanstack/react-start'
import { getCookie, getRequestHeader } from '@tanstack/react-start/server'
import { LOCALE_COOKIE_NAME, resolveLocale } from '@electo-couch/i18n'

/**
 * Resolves the visitor's locale from the incoming request, before anything
 * renders.
 *
 * Doing this on the server is the whole point of spec §9: the first HTML byte
 * already carries the right `lang` and `dir`, so Hebrew visitors never see a
 * left-to-right frame repaint into right-to-left.
 *
 * Server-only — `@tanstack/react-start/server` reads per-request state that does
 * not exist in the browser, and `createServerFn` is what keeps this module out
 * of the client bundle.
 */
export const getServerLocale = createServerFn().handler(() =>
  resolveLocale({
    cookieValue: getCookie(LOCALE_COOKIE_NAME),
    acceptLanguage: getRequestHeader('accept-language'),
  }),
)
