import { expect, test } from 'vitest'

import { negotiateLocale } from './negotiate'

test('picks Hebrew when the browser asks for Hebrew', () => {
  expect(negotiateLocale('he-IL,he;q=0.9')).toBe('he')
})

test('picks English when the browser asks for English', () => {
  expect(negotiateLocale('en-GB,en;q=0.9')).toBe('en')
})

test('honours quality values rather than header order', () => {
  expect(negotiateLocale('en;q=0.6,he;q=0.9')).toBe('he')
  expect(negotiateLocale('he;q=0.4,en;q=0.8')).toBe('en')
})

test('breaks a quality tie by header order, as RFC 9110 intends', () => {
  expect(negotiateLocale('he,en')).toBe('he')
  expect(negotiateLocale('en,he')).toBe('en')
})

test('skips languages we do not ship and takes the best one we do', () => {
  expect(negotiateLocale('ru-RU,ru;q=0.9,he;q=0.5,en;q=0.4')).toBe('he')
})

test('treats q=0 as a refusal, not a preference', () => {
  expect(negotiateLocale('he;q=0,en;q=0.5')).toBe('en')
})

test.each([
  ['no header at all', undefined],
  ['an empty header', ''],
  ['a header of only unsupported languages', 'ru-RU,ru;q=0.9,fr;q=0.8'],
  ['the wildcard, which expresses no preference', '*'],
  ['a malformed header', ';;;q=abc,'],
])('falls back to English given %s', (_case, header) => {
  expect(negotiateLocale(header)).toBe('en')
})

// Java and older Android send Hebrew under its retired ISO 639-1 code. Cheap to
// honour, and the alternative is silently serving those visitors English.
test('understands `iw`, the legacy code for Hebrew', () => {
  expect(negotiateLocale('iw-IL,iw;q=0.9')).toBe('he')
})

test('ignores case, which the header is not required to normalise', () => {
  expect(negotiateLocale('HE-IL')).toBe('he')
})
