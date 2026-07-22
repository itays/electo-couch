import {
  Outlet,
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { act, render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'

import { LocaleProvider } from '#/i18n/locale-provider'
import { ThemeProvider } from '#/theme/theme-provider'
import { AppShell } from '#/components/app-shell'
import { Landing } from './index'

import type { Locale } from '@electo-couch/i18n'

/**
 * Mounts the landing page inside the real shell and a real router, because the
 * things worth asserting — the language pill being present, the Terms/Privacy
 * links resolving — are properties of the composition, not of `Landing` alone.
 *
 * The nesting mirrors `__root.tsx`: providers outside, shell around the outlet.
 * `ThemeProvider` is not optional here — the shell's mode toggle reads it, and a
 * shell mounted without one throws rather than degrading.
 */
async function renderLanding(locale: Locale) {
  const rootRoute = createRootRoute({
    component: () => (
      <LocaleProvider initialLocale={locale}>
        <ThemeProvider>
          <AppShell>
            <Outlet />
          </AppShell>
        </ThemeProvider>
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
        component: Landing,
      }),
      stub('/terms'),
      stub('/privacy'),
      stub('/sign-in'),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  await router.load()

  // `act` because the router settles its transition state in an effect after
  // mount; without it React warns and the assertions race that update.
  // The app registers its own route tree in the `Register` interface, so this
  // purpose-built test router is deliberately a different shape.
  let result!: ReturnType<typeof render>
  await act(async () => {
    result = render(<RouterProvider router={router as never} />)
  })

  return result
}

test('leads with the concept, in English', async () => {
  await renderLanding('en')

  expect(
    screen.getByRole('heading', {
      name: "Flying in to vote? There's a couch waiting.",
    }),
  ).toBeDefined()
})

test('leads with the concept, in Hebrew', async () => {
  await renderLanding('he')

  expect(
    screen.getByRole('heading', { name: 'טסים להצביע? יש ספה שמחכה.' }),
  ).toBeDefined()
})

// The one way out of the Anonymous tier, so it has to be a real navigation
// rather than the inert placeholder it was before sign-in existed.
test('shows a sign-in call to action that leads to sign-in', async () => {
  await renderLanding('en')

  expect(
    screen
      .getByRole('link', { name: 'Sign in to browse' })
      .getAttribute('href'),
  ).toBe('/sign-in')
})

// Spec §6: the pill is on every screen, and the anonymous landing page is the
// one where getting served the wrong language is most likely.
test('carries the language switcher even with no session', async () => {
  await renderLanding('en')

  expect(screen.getByRole('button', { name: 'עברית' })).toBeDefined()
})

// The skip link is only worth anything if it comes *first* — a skip link you
// have to tab through the header to reach has skipped nothing.
test('opens the tab order with a skip link onto the main region', async () => {
  const { container } = await renderLanding('en')

  const skipLink = screen.getByRole('link', { name: 'Skip to content' })

  expect(skipLink.getAttribute('href')).toBe('#main')
  expect(container.querySelector('a')).toBe(skipLink)
  expect(container.querySelector('#main')?.tagName).toBe('MAIN')
})

test('links out to the Terms and the Privacy Notice', async () => {
  await renderLanding('en')

  expect(screen.getByRole('link', { name: 'Terms' }).getAttribute('href')).toBe(
    '/terms',
  )
  expect(
    screen.getByRole('link', { name: 'Privacy' }).getAttribute('href'),
  ).toBe('/privacy')
})

// Spec §3: Anonymous reaches the landing page and nothing else. The page must
// not become a backdoor onto Profiles or Postings.
test('renders without reaching for any user data', async () => {
  const { container } = await renderLanding('en')

  const hrefs = Array.from(container.querySelectorAll('a')).map((link) =>
    link.getAttribute('href'),
  )

  expect(container.textContent).not.toContain('undefined')
  // Asserted on the destination rather than the link text: the CTA reads "Sign
  // in to browse", which is the right words for a link that must not go there.
  expect(hrefs).not.toContain('/browse')
  expect(hrefs).toContain('/sign-in')
})

test('states the vote-blind guarantee, which is a legal constraint not a slogan', async () => {
  await renderLanding('en')

  expect(
    screen.getByRole('heading', { name: 'Nobody asks how you vote' }),
  ).toBeDefined()
})
