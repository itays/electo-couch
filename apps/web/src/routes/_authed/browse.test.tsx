import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'

import { LocaleProvider } from '#/i18n/locale-provider'
import { BrowseView } from './browse'

/**
 * Browse is where the tier line of spec §3 first becomes visible, and where
 * spec §6 has visitors cross it. The route hands the view a single `canPost`
 * decision and the press to report, so these tests work those props directly —
 * the same presentational approach the consent step takes.
 *
 * This screen was never rendered under test until a real session first landed
 * on it, which is exactly how a cross-route import that only broke at render
 * time slipped through; a render test is what closes that gap.
 */
function renderBrowse(canPost: boolean, onPost = vi.fn()) {
  render(
    <LocaleProvider initialLocale="en">
      <BrowseView canPost={canPost} onPost={onPost} />
    </LocaleProvider>,
  )

  return {
    post: screen.getByRole('button', { name: /post an offer/i }),
    onPost,
    user: userEvent.setup(),
  }
}

const disabled = (element: HTMLElement) =>
  element.hasAttribute('disabled') ||
  element.getAttribute('aria-disabled') === 'true'

// Spec §6: the phone sheet appears on the first *attempt* to post, so the
// attempt has to be possible. A disabled button would be a dead end with no way
// to reach verification at all — the button is live and the route decides what
// the press means.
test('leaves the post affordance live for an Authenticated visitor', () => {
  const { post } = renderBrowse(false)

  expect(disabled(post)).toBe(false)
})

test('leaves the post affordance live for a Verified visitor', () => {
  const { post } = renderBrowse(true)

  expect(disabled(post)).toBe(false)
})

test.each([
  ['an Authenticated', false],
  ['a Verified', true],
])('reports %s visitor pressing Post', async (_who, canPost) => {
  const { post, onPost, user } = renderBrowse(canPost)

  await user.click(post)

  expect(onPost).toHaveBeenCalledOnce()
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
