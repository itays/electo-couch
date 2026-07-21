import { expect, test } from 'vitest'

import { LOCALE_COOKIE_NAME } from './locale'
import { localeCookieString } from './cookie'

test('names the cookie the same thing the server reads back', () => {
  expect(localeCookieString('he')).toContain(`${LOCALE_COOKIE_NAME}=he`)
})

test('scopes the cookie to the whole site, not the page that set it', () => {
  expect(localeCookieString('en')).toContain('Path=/')
})

test('persists for about a year, so a choice outlives the session', () => {
  const oneYear = 60 * 60 * 24 * 365

  expect(localeCookieString('en')).toContain(`Max-Age=${oneYear}`)
})

// Lax, not Strict: a visitor following a link in a notification email should
// still land in the language they chose.
test('sends the cookie on top-level navigations from other sites', () => {
  expect(localeCookieString('en')).toContain('SameSite=Lax')
})

test('marks the cookie Secure over https', () => {
  expect(localeCookieString('en', { secure: true })).toContain('Secure')
})

// Without this, nothing sets a language cookie on http://localhost — Chrome
// drops `Secure` cookies on insecure origins.
test('omits Secure over plain http, so local dev can still switch language', () => {
  expect(localeCookieString('en', { secure: false })).not.toContain('Secure')
})
