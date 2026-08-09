import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'

import { LocaleProvider } from '#/i18n/locale-provider'
import { PostingForm } from './posting-form'

import type { Location } from '@electo-couch/types'

const locations: Location[] = [
  {
    slug: 'tel-aviv-yafo',
    nameHe: 'תל אביב - יפו',
    nameEn: 'Tel Aviv-Yafo',
    govIlCode: 5000,
    searchAliases: ['TEL AVIV - YAFO'],
  },
  {
    slug: 'safed',
    nameHe: 'צפת',
    nameEn: 'Safed',
    govIlCode: 8000,
    searchAliases: ['ZEFAT'],
  },
]

function renderForm() {
  const onSubmit = vi.fn()
  const user = userEvent.setup()

  render(
    <LocaleProvider initialLocale="en">
      <PostingForm
        locations={locations}
        onSubmit={onSubmit}
        pending={false}
        failed={false}
      />
    </LocaleProvider>,
  )

  return { onSubmit, user }
}

test('switches kind-specific fields without losing either side', async () => {
  const { user } = renderForm()

  const sleeps = screen.getByLabelText(/sleeps/i) as HTMLInputElement
  await user.clear(sleeps)
  await user.type(sleeps, '3')

  await user.click(screen.getByRole('radio', { name: /i need a couch/i }))
  expect(screen.queryByLabelText(/sleeps/i)).toBeNull()

  const partySize = screen.getByLabelText(/people coming/i) as HTMLInputElement
  await user.clear(partySize)
  await user.type(partySize, '2')

  await user.click(screen.getByRole('radio', { name: /i have a couch/i }))
  expect((screen.getByLabelText(/sleeps/i) as HTMLInputElement).value).toBe('3')

  await user.click(screen.getByRole('radio', { name: /i need a couch/i }))
  expect(
    (screen.getByLabelText(/people coming/i) as HTMLInputElement).value,
  ).toBe('2')
})

test('publishes an offer with one seeded Location and a free-text when-note', async () => {
  const { onSubmit, user } = renderForm()

  const location = screen.getByLabelText(/city or town/i)
  await user.click(location)
  await user.type(location, 'Tel Aviv')
  await user.click(
    await screen.findByRole('option', { name: /tel aviv-yafo/i }),
  )

  const whenNote = screen.getByLabelText(/when/i) as HTMLTextAreaElement
  await user.type(whenNote, 'Oct 26–29, flexible')
  expect(whenNote.dir).toBe('auto')
  expect(document.querySelector('input[type="date"]')).toBeNull()

  const sleeps = screen.getByLabelText(/sleeps/i)
  await user.clear(sleeps)
  await user.type(sleeps, '2')
  await user.click(screen.getByRole('checkbox', { name: /pets/i }))
  await user.click(screen.getByRole('checkbox', { name: /accessible/i }))
  await user.click(screen.getByRole('radio', { name: /women only/i }))
  await user.click(screen.getByRole('button', { name: /publish/i }))

  expect(onSubmit).toHaveBeenCalledWith({
    kind: 'offer',
    locationSlug: 'tel-aviv-yafo',
    whenNote: 'Oct 26–29, flexible',
    sleeps: 2,
    petsAllowed: true,
    smokingAllowed: false,
    accessible: true,
    hostingPreference: 'women-only',
  })
})

test('finds a Location by transliteration alias and publishes a request', async () => {
  const { onSubmit, user } = renderForm()
  await user.click(screen.getByRole('radio', { name: /i need a couch/i }))

  const location = screen.getByLabelText(/city or town/i)
  await user.click(location)
  await user.type(location, 'Zefat')
  await user.click(await screen.findByRole('option', { name: /safed/i }))

  await user.type(screen.getByLabelText(/when/i), 'Election week')
  const partySize = screen.getByLabelText(/people coming/i)
  await user.clear(partySize)
  await user.type(partySize, '3')
  await user.click(screen.getByRole('button', { name: /publish/i }))

  expect(onSubmit).toHaveBeenCalledWith({
    kind: 'request',
    locationSlug: 'safed',
    whenNote: 'Election week',
    partySize: 3,
  })
})
