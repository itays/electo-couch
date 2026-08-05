import { afterEach, describe, expect, test } from 'vitest'

import { requireSiteUrl, requireTwilioConfig, siteUrl } from './env'

// Declared narrowly here for the same reason `env.ts` does it: this tsconfig
// deliberately omits `@types/node`, so `process` is not otherwise in scope.
declare const process: { env: Record<string, string | undefined> }

const TWILIO_VARS = [
  'TWILIO_ACCOUNT_SID',
  'TWILIO_AUTH_TOKEN',
  'TWILIO_VERIFY_SERVICE_SID',
] as const

const original = Object.fromEntries(
  ['SITE_URL', ...TWILIO_VARS].map((name) => [name, process.env[name]]),
)

afterEach(() => {
  for (const [name, value] of Object.entries(original)) {
    if (value === undefined) delete process.env[name]
    else process.env[name] = value
  }
})

/** All three Twilio variables set, so a test can knock out just one. */
function setTwilioEnv() {
  process.env.TWILIO_ACCOUNT_SID = 'AC0123456789'
  process.env.TWILIO_AUTH_TOKEN = 'token'
  process.env.TWILIO_VERIFY_SERVICE_SID = 'VA0123456789'
}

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

/**
 * Unlike the OAuth credentials, these are read from inside a request hook that
 * only ever runs when somebody is verifying a phone — never while Convex
 * analyses the module at push time. So there is no fresh-deployment gap to
 * tolerate, and every one of them can be demanded outright.
 */
describe('requireTwilioConfig', () => {
  test('returns all three when set', () => {
    setTwilioEnv()

    expect(requireTwilioConfig()).toEqual({
      accountSid: 'AC0123456789',
      authToken: 'token',
      verifyServiceSid: 'VA0123456789',
    })
  })

  // Named one at a time rather than "Twilio is not configured": whoever hits
  // this is looking at a Convex dashboard with two of the three already filled
  // in, and the useful sentence is which one is missing.
  test.each(TWILIO_VARS)(
    'throws, naming %s, when it alone is unset',
    (name) => {
      setTwilioEnv()
      delete process.env[name]

      expect(() => requireTwilioConfig()).toThrow(new RegExp(name))
    },
  )

  test('treats an empty string as unset', () => {
    setTwilioEnv()
    process.env.TWILIO_AUTH_TOKEN = ''

    expect(() => requireTwilioConfig()).toThrow(/TWILIO_AUTH_TOKEN/)
  })
})
