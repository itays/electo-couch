import { render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { useTranslation } from 'react-i18next'
import { afterEach, expect, test } from 'vitest'

import { LocaleProvider, useLocale } from './locale-provider'
import { LanguageSwitcher } from './language-switcher'

afterEach(() => {
  // jsdom keeps one document across tests; an expired cookie clears it.
  // biome-ignore lint/suspicious/noDocumentCookie: mirrors how the code under
  // test writes the cookie; jsdom has no CookieStore to use instead.
  document.cookie = 'ec_locale=; Path=/; Max-Age=0'
})

function ShowLocale() {
  const { locale, direction } = useLocale()
  const { t } = useTranslation()

  return (
    <>
      <span data-testid="locale">{locale}</span>
      <span data-testid="direction">{direction}</span>
      <span data-testid="greeting">{t('landing.signIn')}</span>
    </>
  )
}

function renderSwitcher(initialLocale: 'en' | 'he') {
  return render(
    <LocaleProvider initialLocale={initialLocale}>
      <LanguageSwitcher />
      <ShowLocale />
    </LocaleProvider>,
  )
}

test('starts in the locale the server resolved', () => {
  renderSwitcher('he')

  expect(screen.getByTestId('locale').textContent).toBe('he')
  expect(screen.getByTestId('direction').textContent).toBe('rtl')
})

test('translates through the catalog for the active locale', () => {
  renderSwitcher('en')

  expect(screen.getByTestId('greeting').textContent).toBe('Sign in to browse')
})

test('flips language and direction together when the pill is used', async () => {
  const user = userEvent.setup()
  renderSwitcher('en')

  await user.click(screen.getByRole('button', { name: 'עברית' }))

  expect(screen.getByTestId('locale').textContent).toBe('he')
  expect(screen.getByTestId('direction').textContent).toBe('rtl')
})

test('re-renders app copy in the newly chosen language', async () => {
  const user = userEvent.setup()
  renderSwitcher('en')

  await user.click(screen.getByRole('button', { name: 'עברית' }))

  expect(screen.getByTestId('greeting').textContent).toBe(
    'התחברות לעיון במדריך',
  )
})

// The cookie is the whole persistence mechanism (spec §9) — without it the next
// request re-runs Accept-Language detection and undoes the visitor's choice.
test('persists the choice to a cookie the server can read back', async () => {
  const user = userEvent.setup()
  renderSwitcher('en')

  await user.click(screen.getByRole('button', { name: 'עברית' }))

  expect(document.cookie).toContain('ec_locale=he')
})

test('keeps the document lang and dir in step with the choice', async () => {
  const user = userEvent.setup()
  renderSwitcher('en')

  await user.click(screen.getByRole('button', { name: 'עברית' }))

  expect(document.documentElement.lang).toBe('he')
  expect(document.documentElement.dir).toBe('rtl')
})

test('offers the other language, not the one already active', () => {
  renderSwitcher('he')

  expect(screen.getByRole('button', { name: 'English' })).toBeDefined()
  expect(screen.queryByRole('button', { name: 'עברית' })).toBeNull()
})
