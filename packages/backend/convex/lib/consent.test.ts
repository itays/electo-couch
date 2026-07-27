import { describe, expect, test } from 'vitest'

import { CONSENT_POLICY_VERSION, consentIsComplete } from './consent'

describe('consentIsComplete', () => {
  test('both Terms and Privacy accepted is complete', () => {
    expect(
      consentIsComplete({ acceptedTerms: true, acceptedPrivacy: true }),
    ).toBe(true)
  })

  // The un-bundling in spec §11 is the whole point: neither checkbox may stand
  // in for the other, and neither is pre-ticked, so "one of two" has to fail.
  test('either checkbox alone is incomplete', () => {
    expect(
      consentIsComplete({ acceptedTerms: true, acceptedPrivacy: false }),
    ).toBe(false)
    expect(
      consentIsComplete({ acceptedTerms: false, acceptedPrivacy: true }),
    ).toBe(false)
  })

  test('neither is incomplete', () => {
    expect(
      consentIsComplete({ acceptedTerms: false, acceptedPrivacy: false }),
    ).toBe(false)
  })

  // The email opt-in is a third, independent choice — declining it must not
  // hold up an otherwise-complete consent, and accepting it must not stand in
  // for either required checkbox.
  test('the email opt-in does not decide completeness either way', () => {
    expect(
      consentIsComplete({
        acceptedTerms: true,
        acceptedPrivacy: true,
        emailNotificationsEnabled: false,
      }),
    ).toBe(true)
    expect(
      consentIsComplete({
        acceptedTerms: false,
        acceptedPrivacy: false,
        emailNotificationsEnabled: true,
      }),
    ).toBe(false)
  })
})

test('the recorded policy version is a non-empty string', () => {
  expect(CONSENT_POLICY_VERSION).toMatch(/\S/)
})
