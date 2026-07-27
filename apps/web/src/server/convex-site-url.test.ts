import { describe, expect, test } from 'vitest'

import { convexSiteUrlFrom } from './convex-site-url'

describe('convexSiteUrlFrom', () => {
  test('swaps a Convex cloud host for its HTTP-actions twin', () => {
    expect(convexSiteUrlFrom('https://fine-lizard-123.convex.cloud')).toBe(
      'https://fine-lizard-123.convex.site',
    )
  })

  // The result is concatenated with a request path (`${siteUrl}/api/auth/…`),
  // so a trailing slash would proxy sign-in to a double-slashed URL.
  test('never trails a slash, whatever it was handed', () => {
    expect(convexSiteUrlFrom('https://fine-lizard-123.convex.cloud/')).toBe(
      'https://fine-lizard-123.convex.site',
    )
  })

  // `.convex.cloud` appears in the host, and a deployment name is free to
  // contain almost anything — rewriting every occurrence would corrupt a name
  // that happens to embed the string.
  test('rewrites the host suffix only, not any other occurrence', () => {
    expect(convexSiteUrlFrom('https://convex.cloud-mirror.convex.cloud')).toBe(
      'https://convex.cloud-mirror.convex.site',
    )
  })

  // Local and self-hosted deployments put HTTP actions on a different port
  // entirely, so there is nothing to derive and guessing would be worse than
  // admitting it.
  test('refuses anything that is not a Convex cloud URL', () => {
    expect(() => convexSiteUrlFrom('http://127.0.0.1:3210')).toThrow(
      /CONVEX_SITE_URL/,
    )
    expect(() => convexSiteUrlFrom('https://convex.example.com')).toThrow(
      /CONVEX_SITE_URL/,
    )
  })

  test('refuses a value that is not a URL at all', () => {
    expect(() => convexSiteUrlFrom('not a url')).toThrow()
  })
})
