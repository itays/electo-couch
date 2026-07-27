import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'

import { LocaleProvider } from '#/i18n/locale-provider'
import { ConsentForm } from './consent-form'

import type { ConsentAnswers } from './consent-form'

/**
 * Spec §11 asks for something very specific: consent that is *un-bundled* —
 * three separate answers, the two required ones not pre-ticked, and none of it
 * implied by having clicked "Sign in with Google". These tests are where that
 * is enforced, so they work the checkboxes rather than the props.
 *
 * A real router, because the two required labels carry links to Terms and
 * Privacy: consent to a document you cannot open is not consent.
 */
async function renderForm(onSubmit: (answers: ConsentAnswers) => void) {
  const rootRoute = createRootRoute({
    component: () => (
      <LocaleProvider initialLocale="en">
        <Outlet />
      </LocaleProvider>
    ),
  })
  const stub = (path: string) =>
    createRoute({
      getParentRoute: () => rootRoute,
      path,
      component: () => null,
    })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: '/',
        component: () => <ConsentForm onSubmit={onSubmit} />,
      }),
      stub('/terms'),
      stub('/privacy'),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  await router.load()
  render(<RouterProvider router={router} />)

  return {
    user: userEvent.setup(),
    terms: screen.getByRole('checkbox', { name: /terms/i }),
    privacy: screen.getByRole('checkbox', { name: /privacy/i }),
    email: screen.getByRole('checkbox', { name: /email/i }),
    submit: screen.getByRole('button', { name: /continue/i }),
  }
}

// Radix renders a checkbox as a `<button role="checkbox">`, so its state is on
// `aria-checked` rather than on a DOM `checked` property.
const checked = (element: HTMLElement) =>
  element.getAttribute('aria-checked') === 'true'

const disabled = (element: HTMLElement) =>
  element.hasAttribute('disabled') ||
  element.getAttribute('aria-disabled') === 'true'

let onSubmit: (answers: ConsentAnswers) => void

beforeEach(() => {
  onSubmit = vi.fn<(answers: ConsentAnswers) => void>()
})

test('asks three separate questions, not one bundled tick', async () => {
  await renderForm(onSubmit)

  expect(screen.getAllByRole('checkbox')).toHaveLength(3)
})

test('leaves Terms and Privacy unticked — the visitor has to say yes', async () => {
  const { terms, privacy } = await renderForm(onSubmit)

  expect(checked(terms)).toBe(false)
  expect(checked(privacy)).toBe(false)
})

// Spec §10 puts the global email toggle at default-on, which is a different
// question from §11's consent: this is a service notification the visitor can
// see and switch off right here, not a permission to hold their data.
test('offers email notifications on, since they can be declined in place', async () => {
  const { email } = await renderForm(onSubmit)

  expect(checked(email)).toBe(true)
})

test('cannot be submitted until both required boxes are ticked', async () => {
  const { user, terms, privacy, submit } = await renderForm(onSubmit)

  expect(disabled(submit)).toBe(true)

  await user.click(terms)
  expect(disabled(submit)).toBe(true)

  await user.click(privacy)
  expect(disabled(submit)).toBe(false)
})

test('neither required box can stand in for the other', async () => {
  const { user, privacy, submit } = await renderForm(onSubmit)

  await user.click(privacy)

  expect(disabled(submit)).toBe(true)
})

test('reports all three answers when it goes through', async () => {
  const { user, terms, privacy, submit } = await renderForm(onSubmit)

  await user.click(terms)
  await user.click(privacy)
  await user.click(submit)

  expect(onSubmit).toHaveBeenCalledWith({
    acceptedTerms: true,
    acceptedPrivacy: true,
    emailNotificationsEnabled: true,
  })
})

test('lets the email opt-in be declined without holding up consent', async () => {
  const { user, terms, privacy, email, submit } = await renderForm(onSubmit)

  await user.click(terms)
  await user.click(privacy)
  await user.click(email)

  expect(disabled(submit)).toBe(false)

  await user.click(submit)

  expect(onSubmit).toHaveBeenCalledWith({
    acceptedTerms: true,
    acceptedPrivacy: true,
    emailNotificationsEnabled: false,
  })
})

// These two labels are sentences with a link in the middle, so `<Trans>` hands
// the label several children — and shadcn's `Label` is a flex row, which made
// each of them a flex item: three shrunken columns instead of a sentence, with
// `gap-2` where the space before the comma should be (ITA-40). The call site
// overrides the display, and this pins that override in place.
//
// Asserted on the class list, not `getComputedStyle`: jsdom loads no
// stylesheet, so a `<label>` computes the same `display` whether or not the
// row is back. `block` is asserted positively rather than `flex` negatively,
// because tailwind-merge keeps only the last class of the `display` group —
// `block` surviving is proof no competing display class did, which a
// `not.toContain('flex')` would miss if the base ever emitted `inline-flex`.
test('runs the multi-part labels as one sentence, not a row of fragments', async () => {
  await renderForm(onSubmit)

  for (const name of [/terms of use/i, /privacy notice/i]) {
    const label = screen.getByRole('link', { name }).closest('label')

    expect(label?.className.split(/\s+/)).toContain('block')
  }
})

test('links out to the Terms and to the Privacy Notice', async () => {
  await renderForm(onSubmit)

  expect(
    screen.getByRole('link', { name: /terms/i }).getAttribute('href'),
  ).toBe('/terms')
  expect(
    screen.getByRole('link', { name: /privacy/i }).getAttribute('href'),
  ).toBe('/privacy')
})
