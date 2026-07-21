import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from '@tanstack/react-router'
import { act, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

import { LocaleProvider } from '#/i18n/locale-provider'
import { ThemeProvider } from './theme-provider'
import { ModeToggle } from './mode-toggle'

import type { Locale } from '@electo-couch/i18n'

/**
 * `test-setup.ts` already installs an inert `matchMedia` for the whole app, but
 * `system` is defined entirely in terms of what the OS prefers, so these tests
 * need one they can steer. `prefersDark` is what the OS is "set to" for a given
 * test.
 */
let prefersDark = false

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn((query: string) => ({
      matches: query.includes('dark') && prefersDark,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })),
  )
})

afterEach(() => {
  vi.unstubAllGlobals()
  prefersDark = false
  // jsdom keeps one document and one storage across tests, and both are exactly
  // what this feature writes to — leaving them dirty would let one test decide
  // the next one's starting theme.
  localStorage.clear()
  document.documentElement.classList.remove('light', 'dark')
  document.documentElement.style.colorScheme = ''
})

/**
 * A router is not incidental here: `ScriptOnce` reads `useRouter()` before it
 * decides it has nothing to do in the browser, so a provider rendered without
 * one throws. `LocaleProvider` supplies i18next and the Radix direction the
 * menu reads.
 */
async function renderToggle(locale: Locale = 'en') {
  const rootRoute = createRootRoute({
    component: () => (
      <LocaleProvider initialLocale={locale}>
        <ThemeProvider>
          <ModeToggle />
        </ThemeProvider>
      </LocaleProvider>
    ),
  })

  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({
        getParentRoute: () => rootRoute,
        path: '/',
        component: () => null,
      }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
  })

  await router.load()

  // `act` because the router settles its transition state in an effect after
  // mount, and this provider reads storage in one too.
  await act(async () => {
    render(<RouterProvider router={router as never} />)
  })

  return userEvent.setup()
}

async function choose(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(screen.getByRole('button', { name: 'Toggle theme' }))
  await user.click(await screen.findByRole('menuitem', { name }))
}

test('puts a theme control in reach with an accessible name', async () => {
  await renderToggle()

  expect(screen.getByRole('button', { name: 'Toggle theme' })).toBeDefined()
})

test('offers all three choices, system included', async () => {
  const user = await renderToggle()

  await user.click(screen.getByRole('button', { name: 'Toggle theme' }))

  expect(
    (await screen.findAllByRole('menuitem')).map((item) => item.textContent),
  ).toEqual(['Light', 'Dark', 'System'])
})

test('names the choices in Hebrew when the app is in Hebrew', async () => {
  const user = await renderToggle('he')

  await user.click(screen.getByRole('button', { name: 'החלפת ערכת נושא' }))

  expect(await screen.findByRole('menuitem', { name: 'כהה' })).toBeDefined()
})

// The class on `<html>` is the whole mechanism: `styles.css` defines dark as
// `&:is(.dark *)`, so nothing changes colour until this lands.
test('marks the document dark when dark is chosen', async () => {
  const user = await renderToggle()

  await choose(user, 'Dark')

  expect(document.documentElement.classList.contains('dark')).toBe(true)
  expect(document.documentElement.classList.contains('light')).toBe(false)
})

test('clears the previous appearance instead of stacking classes', async () => {
  const user = await renderToggle()

  await choose(user, 'Dark')
  await choose(user, 'Light')

  expect(document.documentElement.classList.contains('light')).toBe(true)
  expect(document.documentElement.classList.contains('dark')).toBe(false)
})

// Without this the browser keeps rendering form controls and scrollbars from
// the light palette on a dark page.
test('tells the browser which built-in palette to use', async () => {
  const user = await renderToggle()

  await choose(user, 'Dark')

  expect(document.documentElement.style.colorScheme).toBe('dark')
})

// localStorage is the entire persistence story for theme — there is no cookie
// and no server round trip, so a choice that does not reach storage is lost on
// the next document.
test('persists the choice where the pre-hydration script will find it', async () => {
  const user = await renderToggle()

  await choose(user, 'Dark')

  expect(localStorage.getItem('theme')).toBe('dark')
})

test('restores a stored choice on the next mount', async () => {
  localStorage.setItem('theme', 'dark')

  await renderToggle()

  expect(document.documentElement.classList.contains('dark')).toBe(true)
})

test('ignores a storage value that is not a theme', async () => {
  localStorage.setItem('theme', 'sepia')

  await renderToggle()

  // Falls back to `system`, and the stubbed OS is light.
  expect(document.documentElement.classList.contains('light')).toBe(true)
})

// `system` has to stay a live deferral to the OS, not a snapshot of it.
test('follows the OS when system is chosen', async () => {
  prefersDark = true
  const user = await renderToggle()

  await choose(user, 'System')

  expect(document.documentElement.classList.contains('dark')).toBe(true)
  expect(localStorage.getItem('theme')).toBe('system')
})
