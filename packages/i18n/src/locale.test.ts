import { describe, expect, test } from 'vitest'

import {
  FALLBACK_LOCALE,
  SUPPORTED_LOCALES,
  directionOf,
  isLocale,
} from './locale'

describe('isLocale', () => {
  test('accepts every locale V0 ships', () => {
    for (const locale of SUPPORTED_LOCALES) {
      expect(isLocale(locale)).toBe(true)
    }
  })

  test.each(['ru', 'ar', 'he-IL', 'EN', '', undefined, null])(
    'rejects %o, so an unknown cookie value can never become the active locale',
    (value) => {
      expect(isLocale(value)).toBe(false)
    },
  )
})

describe('directionOf', () => {
  test('reports Hebrew as right-to-left', () => {
    expect(directionOf('he')).toBe('rtl')
  })

  test('reports English as left-to-right', () => {
    expect(directionOf('en')).toBe('ltr')
  })
})

test('falls back to English, the ultimate fallback of spec §9', () => {
  expect(FALLBACK_LOCALE).toBe('en')
})
