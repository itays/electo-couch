import { expect, test } from 'vitest'

import { resolveLocale } from './resolve'

test('auto-detects from Accept-Language when no cookie has been set', () => {
  expect(resolveLocale({ acceptLanguage: 'he-IL,he;q=0.9' })).toBe('he')
})

test('lets the cookie override auto-detect, so a switch survives reloads', () => {
  expect(
    resolveLocale({ cookieValue: 'en', acceptLanguage: 'he-IL,he;q=0.9' }),
  ).toBe('en')
  expect(
    resolveLocale({ cookieValue: 'he', acceptLanguage: 'en-US,en;q=0.9' }),
  ).toBe('he')
})

test('ignores a cookie carrying a locale we do not ship', () => {
  expect(
    resolveLocale({ cookieValue: 'ru', acceptLanguage: 'he-IL,he;q=0.9' }),
  ).toBe('he')
})

test('falls back to English when neither signal is usable', () => {
  expect(resolveLocale({})).toBe('en')
})
