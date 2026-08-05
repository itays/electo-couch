import { beforeEach, describe, expect, test, vi } from 'vitest'

import { twilioVerify } from './twilio'

/**
 * The SMS leg of the Verified tier (spec §5), against a stubbed `fetch`.
 *
 * Two things are worth pinning here and nothing else is. The first is the
 * request itself — Twilio Verify is reached by URL-encoded form POST with HTTP
 * Basic auth, and every part of that is easy to get subtly wrong and impossible
 * to notice until an SMS does not arrive. The second is how a *refused* check
 * is read: Twilio answers a wrong code with `200 pending` and an expired one
 * with `404`, and both of those are the visitor mistyping, not this deployment
 * breaking.
 */

const config = {
  accountSid: 'AC00000000000000000000000000000000',
  authToken: 'not-a-real-token',
  verifyServiceSid: 'VA00000000000000000000000000000000',
}

const jsonResponse = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })

let doFetch: ReturnType<typeof vi.fn>

beforeEach(() => {
  doFetch = vi.fn()
})

const verify = () => twilioVerify(config, doFetch as unknown as typeof fetch)

/** The single request the stub was handed, unpicked into something assertable. */
async function sentRequest() {
  const [url, init] = doFetch.mock.calls[0] as [string, RequestInit]

  return {
    url,
    method: init.method,
    headers: init.headers as Record<string, string>,
    body: new URLSearchParams(init.body as string),
  }
}

describe('start', () => {
  test('asks Twilio to text a code to the number, on the Verify service', async () => {
    doFetch.mockResolvedValue(jsonResponse(201, { status: 'pending' }))

    await verify().start('+972501234567')

    const request = await sentRequest()

    expect(request.url).toBe(
      `https://verify.twilio.com/v2/Services/${config.verifyServiceSid}/Verifications`,
    )
    expect(request.method).toBe('POST')
    expect(request.body.get('To')).toBe('+972501234567')
    expect(request.body.get('Channel')).toBe('sms')
  })

  // Twilio's REST API authenticates with HTTP Basic — Account SID as the user,
  // Auth Token as the password — and answers a malformed header with a 401 that
  // says nothing about which half was wrong.
  test('authenticates as the account, Basic', async () => {
    doFetch.mockResolvedValue(jsonResponse(201, { status: 'pending' }))

    await verify().start('+972501234567')

    const { headers } = await sentRequest()

    expect(headers.Authorization).toBe(
      `Basic ${btoa(`${config.accountSid}:${config.authToken}`)}`,
    )
    expect(headers['Content-Type']).toBe('application/x-www-form-urlencoded')
  })

  test('fails loudly when Twilio refuses', async () => {
    doFetch.mockResolvedValue(
      jsonResponse(400, { code: 60200, message: 'Invalid parameter: To' }),
    )

    await expect(verify().start('+972501234567')).rejects.toThrow(/60200/)
  })

  // Spec §11: a phone number must not reach the Convex logs, and a thrown
  // error is logged in full. The Twilio code and message are what an operator
  // needs; the number is what they must not be handed.
  test('keeps the phone number out of the error it throws', async () => {
    doFetch.mockResolvedValue(
      jsonResponse(400, {
        code: 60200,
        message: 'Invalid parameter `To`: +972501234567',
      }),
    )

    await expect(verify().start('+972501234567')).rejects.toThrow(
      expect.not.stringContaining('501234567'),
    )
  })
})

describe('check', () => {
  test('sends the code Twilio is holding a verification for', async () => {
    doFetch.mockResolvedValue(jsonResponse(200, { status: 'approved' }))

    await verify().check('+972501234567', '123456')

    const request = await sentRequest()

    // Singular, where `start` posts to the plural `Verifications`. Pinned
    // because the plural spelling is a route Twilio does not serve and fails
    // indistinguishably from a wrong code — see the comment in `twilio.ts`.
    expect(request.url).toBe(
      `https://verify.twilio.com/v2/Services/${config.verifyServiceSid}/VerificationCheck`,
    )
    expect(request.body.get('To')).toBe('+972501234567')
    expect(request.body.get('Code')).toBe('123456')
  })

  test('approves the right code', async () => {
    doFetch.mockResolvedValue(jsonResponse(200, { status: 'approved' }))

    await expect(verify().check('+972501234567', '123456')).resolves.toBe(true)
  })

  // A wrong code is a `200`, not an error status — the request succeeded, the
  // code did not. Reading `ok` alone would approve every attempt.
  test('refuses a wrong code, which Twilio answers 200 pending', async () => {
    doFetch.mockResolvedValue(jsonResponse(200, { status: 'pending' }))

    await expect(verify().check('+972501234567', '000000')).resolves.toBe(false)
  })

  // Twilio drops a verification once it expires, is approved, or runs out of
  // attempts, and then answers `404`. Every one of those is the visitor needing
  // a fresh code — throwing would turn a retypeable mistake into a 500.
  test('refuses rather than throws when the verification is gone', async () => {
    doFetch.mockResolvedValue(
      jsonResponse(404, { code: 20404, message: 'Not Found' }),
    )

    await expect(verify().check('+972501234567', '123456')).resolves.toBe(false)
  })

  // A refusal and an outage must not look the same: one asks the visitor to
  // retype, the other is ours to fix.
  test('fails loudly when Twilio itself is broken', async () => {
    doFetch.mockResolvedValue(
      jsonResponse(500, { code: 20500, message: 'Internal Server Error' }),
    )

    await expect(verify().check('+972501234567', '123456')).rejects.toThrow(
      /20500/,
    )
  })

  test('keeps the phone number out of the error it throws', async () => {
    doFetch.mockResolvedValue(
      jsonResponse(500, { code: 20500, message: 'Failed on +972501234567' }),
    )

    await expect(verify().check('+972501234567', '123456')).rejects.toThrow(
      expect.not.stringContaining('501234567'),
    )
  })
})
