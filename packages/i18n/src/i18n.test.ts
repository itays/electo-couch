import { expect, test } from 'vitest'

import { SUPPORTED_LOCALES } from './locale'
import { createI18n, resources } from './i18n'

test('starts in the locale it is handed, so SSR renders the right language', () => {
  expect(createI18n('he').language).toBe('he')
  expect(createI18n('en').language).toBe('en')
})

test('translates from the catalog rather than echoing the key back', () => {
  const en = createI18n('en')
  const he = createI18n('he')

  expect(en.t('landing.signIn')).not.toBe('landing.signIn')
  expect(he.t('landing.signIn')).not.toBe('landing.signIn')
  expect(he.t('landing.signIn')).not.toBe(en.t('landing.signIn'))
})

// A Worker isolate serves many requests concurrently. A shared i18next singleton
// would mean one visitor's `changeLanguage` bleeding into another's render.
test('hands out independent instances, so one request cannot retune another', () => {
  const first = createI18n('he')
  const second = createI18n('en')

  expect(first).not.toBe(second)
  expect(first.language).toBe('he')
  expect(second.language).toBe('en')
})

test('falls back to English for a key a catalog is missing', () => {
  const he = createI18n('he')

  // `common.appName` is a proper noun, present in both; the guarantee under test
  // is that fallbackLng is wired, not that any key is actually absent.
  expect(he.options.fallbackLng).toContain('en')
})

test('ships a catalog for every locale it claims to support', () => {
  expect(Object.keys(resources).sort()).toEqual([...SUPPORTED_LOCALES].sort())
})

test('keeps the catalogs in lockstep, so no locale silently shows English', () => {
  const [reference, ...others] = SUPPORTED_LOCALES.map((locale) => ({
    locale,
    keys: flattenKeys(resources[locale].translation).sort(),
  }))

  for (const other of others) {
    expect(
      other.keys,
      `${other.locale}.json differs from ${reference?.locale}.json`,
    ).toEqual(reference?.keys)
  }
})

test('leaves no catalog entry empty', () => {
  for (const locale of SUPPORTED_LOCALES) {
    for (const [key, value] of flattenEntries(resources[locale].translation)) {
      expect(value.trim(), `${locale}.json → ${key} is blank`).not.toBe('')
    }
  }
})

function flattenKeys(catalog: unknown, prefix = ''): Array<string> {
  return flattenEntries(catalog, prefix).map(([key]) => key)
}

function flattenEntries(
  catalog: unknown,
  prefix = '',
): Array<[string, string]> {
  if (typeof catalog === 'string') return [[prefix, catalog]]
  if (typeof catalog !== 'object' || catalog === null) return []

  return Object.entries(catalog).flatMap(([key, value]) =>
    flattenEntries(value, prefix ? `${prefix}.${key}` : key),
  )
}
