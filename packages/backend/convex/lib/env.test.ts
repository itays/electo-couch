import { afterEach, describe, expect, test } from 'vitest'

import { requireSiteUrl, siteUrl } from './env'

// Declared narrowly here for the same reason `env.ts` does it: this tsconfig
// deliberately omits `@types/node`, so `process` is not otherwise in scope.
declare const process: { env: Record<string, string | undefined> }

const original = process.env.SITE_URL

afterEach(() => {
  if (original === undefined) delete process.env.SITE_URL
  else process.env.SITE_URL = original
})

describe('siteUrl', () => {
  // The forgiving reader: `undefined` is what keeps a fresh deployment
  // pushable before its secrets exist, so this must not throw.
  test('returns undefined when SITE_URL is unset', () => {
    delete process.env.SITE_URL
    expect(siteUrl()).toBeUndefined()
  })

  test('returns the value when set', () => {
    process.env.SITE_URL = 'https://example.workers.dev'
    expect(siteUrl()).toBe('https://example.workers.dev')
  })
})

describe('requireSiteUrl', () => {
  // The request-path reader: an unset value here means Better Auth would fall
  // back to `.convex.site`, so it has to fail loudly and name the variable.
  test('throws, naming SITE_URL, when unset', () => {
    delete process.env.SITE_URL
    expect(() => requireSiteUrl()).toThrow(/SITE_URL/)
  })

  test('an empty string is treated as unset', () => {
    process.env.SITE_URL = ''
    expect(() => requireSiteUrl()).toThrow(/SITE_URL/)
  })

  test('returns the value when set', () => {
    process.env.SITE_URL = 'https://example.workers.dev'
    expect(requireSiteUrl()).toBe('https://example.workers.dev')
  })
})
