import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

import { LocaleProvider } from '#/i18n/locale-provider'
import { BrowseView } from './browse'

/**
 * Browse is where the tier line of spec §3 first becomes visible: an
 * Authenticated visitor may look but not post, a Verified one may do both. The
 * route hands the view a single `canPost` decision, so these tests work that
 * prop directly — the same presentational approach the consent step takes.
 *
 * This screen was never rendered under test until a real session first landed
 * on it, which is exactly how a cross-route import that only broke at render
 * time slipped through; a render test is what closes that gap.
 */
function renderBrowse(canPost: boolean) {
  render(
    <LocaleProvider initialLocale="en">
      <BrowseView canPost={canPost} />
    </LocaleProvider>,
  )

  return { post: screen.getByRole('button', { name: /post an offer/i }) }
}

const disabled = (element: HTMLElement) =>
  element.hasAttribute('disabled') ||
  element.getAttribute('aria-disabled') === 'true'

// Spec §3: Authenticated reaches Browse and can look, but the post affordance
// is inert until a phone is verified (ITA-23). Present-but-disabled, not
// absent, so the way to take part stays visible.
test('shows the post affordance disabled for an Authenticated visitor', () => {
  const { post } = renderBrowse(false)

  expect(disabled(post)).toBe(true)
})

test('enables the post affordance for a Verified visitor', () => {
  const { post } = renderBrowse(true)

  expect(disabled(post)).toBe(false)
})

// The verify gate is the visible path from looking to taking part, so it is
// shown to exactly the visitors who cannot post yet.
test('shows the verify gate to a visitor who cannot post', () => {
  renderBrowse(false)

  expect(
    screen.getByRole('heading', { name: /before you post/i }),
  ).toBeDefined()
})

// ...and to nobody who can, or it would be nagging a Verified user about a
// thing they have already done.
test('hides the verify gate from a visitor who can post', () => {
  renderBrowse(true)

  expect(screen.queryByRole('heading', { name: /before you post/i })).toBeNull()
})
