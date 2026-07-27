import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'

import { LocaleProvider } from '#/i18n/locale-provider'
import { PhoneVerifySheet } from './phone-verify-sheet'

import type { VerifyOutcome } from './phone-verify-sheet'

/**
 * The sheet that stands between Authenticated and Verified (spec §3, §6).
 *
 * Presentational on purpose, like the consent step: no Better Auth, no Twilio,
 * no router. What it owns is the two-step conversation — number, then code —
 * and, above all, *which* failure the visitor is told about. A wrong code, an
 * unreachable number and Twilio being down all end the same way if they are all
 * "something went wrong", and only one of the three is worth retyping for.
 */

type SendOtp = (phoneNumber: string) => Promise<void>
type Verify = (phoneNumber: string, code: string) => Promise<VerifyOutcome>

let onSendOtp: ReturnType<typeof vi.fn<SendOtp>>
let onVerify: ReturnType<typeof vi.fn<Verify>>
let onOpenChange: ReturnType<typeof vi.fn<(open: boolean) => void>>

beforeEach(() => {
  onSendOtp = vi.fn<SendOtp>().mockResolvedValue(undefined)
  onVerify = vi.fn<Verify>().mockResolvedValue('verified')
  onOpenChange = vi.fn<(open: boolean) => void>()
})

function renderSheet({ open = true } = {}) {
  render(
    <LocaleProvider initialLocale="en">
      <PhoneVerifySheet
        open={open}
        onOpenChange={onOpenChange}
        onSendOtp={onSendOtp}
        onVerify={onVerify}
      />
    </LocaleProvider>,
  )

  return userEvent.setup()
}

const numberField = () => screen.getByLabelText(/mobile number/i)
const codeField = () => screen.getByLabelText(/six-digit code/i)
const sendButton = () => screen.getByRole('button', { name: /send me a code/i })

/** Number step through to the code step, which most tests start from. */
async function reachCodeStep(typed = '050-123-4567') {
  const user = renderSheet()

  await user.type(numberField(), typed)
  await user.click(sendButton())
  await screen.findByLabelText(/six-digit code/i)

  return user
}

test('shows nothing at all while closed — verification is never upfront', () => {
  renderSheet({ open: false })

  expect(screen.queryByLabelText(/mobile number/i)).toBeNull()
})

test('asks for a number before it asks for anything else', () => {
  renderSheet()

  expect(numberField()).toBeDefined()
  expect(screen.queryByLabelText(/six-digit code/i)).toBeNull()
})

// The number reaching Twilio has to be the canonical one, whatever was typed —
// see `phone-number.ts` for why that matters more than it looks.
test('sends the code to the number in canonical form, not as typed', async () => {
  const user = renderSheet()

  await user.type(numberField(), '050-123-4567')
  await user.click(sendButton())

  await waitFor(() => expect(onSendOtp).toHaveBeenCalledWith('+972501234567'))
})

test('moves on to the code once the text is away', async () => {
  await reachCodeStep()

  expect(codeField()).toBeDefined()
})

// The one failure the visitor can fix by looking at what they typed. It costs
// no SMS to find out, so it must not cost one.
test('refuses an unreachable number without spending a text on it', async () => {
  const user = renderSheet()

  await user.type(numberField(), '03-123-4567')
  await user.click(sendButton())

  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    expect.stringMatching(/landlines can't receive a code/i),
  )
  expect(onSendOtp).not.toHaveBeenCalled()
})

test('keeps them on the number step when the text cannot be sent', async () => {
  onSendOtp.mockRejectedValue(new Error('Twilio is having a day'))
  const user = renderSheet()

  await user.type(numberField(), '050-123-4567')
  await user.click(sendButton())

  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    expect.stringMatching(/couldn't send that code/i),
  )
  expect(screen.queryByLabelText(/six-digit code/i)).toBeNull()
})

test('hands the code back against the number it was sent to', async () => {
  const user = await reachCodeStep()

  await user.type(codeField(), '123456')
  await user.click(screen.getByRole('button', { name: /^confirm$/i }))

  await waitFor(() =>
    expect(onVerify).toHaveBeenCalledWith('+972501234567', '123456'),
  )
})

// Twilio answers a wrong code and an expired one identically, so the message
// has to cover both — and must not read as though the app broke.
test('says a wrong code is wrong, and offers another', async () => {
  onVerify.mockResolvedValue('wrongCode')
  const user = await reachCodeStep()

  await user.type(codeField(), '000000')
  await user.click(screen.getByRole('button', { name: /^confirm$/i }))

  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    expect.stringMatching(/didn't match/i),
  )
  expect(
    screen.getByRole('button', { name: /send another code/i }),
  ).toBeDefined()
})

// The one refusal that never resolves by trying again — so it must not be
// dressed as one that does. Recycled mobile numbers make this reachable.
test('sends someone whose number is already spoken for somewhere useful', async () => {
  onVerify.mockResolvedValue('taken')
  const user = await reachCodeStep()

  await user.type(codeField(), '123456')
  await user.click(screen.getByRole('button', { name: /^confirm$/i }))

  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    expect.stringMatching(/already confirmed that number/i),
  )
})

// A refusal and an outage are different sentences: one is retype, the other is
// wait.
test('tells them to wait when the check itself fails', async () => {
  onVerify.mockRejectedValue(new Error('Convex is unreachable'))
  const user = await reachCodeStep()

  await user.type(codeField(), '123456')
  await user.click(screen.getByRole('button', { name: /^confirm$/i }))

  expect(await screen.findByRole('alert')).toHaveProperty(
    'textContent',
    expect.stringMatching(/try again in a moment/i),
  )
})

// The number is shown so a visitor can spot that the code went to the wrong
// phone — which it cannot do if the digits are reordered on the way to the
// screen. A `+972…` dropped bare into a Hebrew sentence has its `+` pushed to
// the far end by the bidi algorithm; `<bdi>` isolates it. Invisible in English,
// which is exactly why it needs pinning.
test('isolates the number from the direction of the sentence around it', async () => {
  await reachCodeStep()

  const number = screen.getByText('+972501234567')

  expect(number.tagName).toBe('BDI')
  expect(number.getAttribute('dir')).toBe('ltr')
})

// Mistyping the number is the likeliest reason no code arrives, and it happens
// on the *next* screen — so getting back has to be one press.
test('lets a mistyped number be corrected from the code step', async () => {
  const user = await reachCodeStep()

  await user.click(screen.getByRole('button', { name: /different number/i }))

  expect(numberField()).toBeDefined()
  expect(screen.queryByLabelText(/six-digit code/i)).toBeNull()
})

test('sends a fresh code on request, to the same number', async () => {
  const user = await reachCodeStep()

  await user.click(screen.getByRole('button', { name: /send another code/i }))

  await waitFor(() => expect(onSendOtp).toHaveBeenCalledTimes(2))
  expect(onSendOtp).toHaveBeenLastCalledWith('+972501234567')
})

// Spec §6 makes this an interruption of something the visitor was doing, so
// backing out of it has to be possible and has to be reported upwards — the
// action they were holding is dropped on the strength of this.
test('reports being dismissed', async () => {
  const user = renderSheet()

  await user.click(screen.getByRole('button', { name: /close/i }))

  expect(onOpenChange).toHaveBeenCalledWith(false)
})

// Two taps on Confirm are two Twilio checks and, on the second, a code Twilio
// has already consumed — which comes back as "wrong" for a code that was right.
test('cannot be submitted twice while a check is in flight', async () => {
  let settle = () => {}
  onVerify.mockReturnValue(
    new Promise<VerifyOutcome>((resolve) => {
      settle = () => resolve('verified')
    }),
  )
  const user = await reachCodeStep()

  await user.type(codeField(), '123456')
  const confirm = screen.getByRole('button', { name: /^confirm$/i })

  await user.click(confirm)
  await waitFor(() => expect(confirm).toHaveProperty('disabled', true))

  settle()
  await waitFor(() => expect(onVerify).toHaveBeenCalledTimes(1))
})
