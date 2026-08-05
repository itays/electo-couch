/**
 * Twilio Verify — the SMS half of the Verified tier (spec §5).
 *
 * ## Why Verify and not Programmable Messaging
 *
 * Better Auth's phone plugin will happily generate and check the OTP itself,
 * leaving us to send one SMS. That is the smaller integration, and it is the
 * wrong one here: the numbers this app texts are overwhelmingly Israeli, and
 * reaching an Israeli handset means either an alphanumeric Sender ID (which
 * Israel requires be pre-registered) or an international long code (which
 * Israeli carriers filter). Verify carries Twilio's own registered senders per
 * country, so there is no number to buy and no sender to register, and it adds
 * the per-number rate limiting and attempt caps that an OTP endpoint needs and
 * that we would otherwise have to build.
 *
 * The cost is one wasted code: `/phone-number/send-otp` still generates and
 * stores one before our `sendOTP` hook runs (see `auth.ts`). It is never sent
 * and never checked — Twilio owns the code that matters.
 *
 * ## Shape
 *
 * A factory over an injected `fetch` rather than a module of free functions
 * calling the global, so the request Twilio actually receives is assertable —
 * a form POST with Basic auth has several parts that fail silently when wrong.
 *
 * Nothing here is a Convex function; it is called from inside Better Auth's own
 * HTTP handlers, which run as Convex actions and so may reach the network.
 */

/** Every Twilio Verify call needs all three, and none has a sane default. */
export type TwilioConfig = {
  accountSid: string
  authToken: string
  verifyServiceSid: string
}

export type TwilioVerify = {
  /** Text a fresh code to `phoneNumber`. Throws if Twilio refuses to send. */
  start(phoneNumber: string): Promise<void>
  /** Is `code` the one Twilio texted? Throws only if Twilio itself is broken. */
  check(phoneNumber: string, code: string): Promise<boolean>
}

const VERIFY_API = 'https://verify.twilio.com/v2'

export function twilioVerify(
  config: TwilioConfig,
  doFetch: typeof fetch = fetch,
): TwilioVerify {
  const post = (resource: string, body: Record<string, string>) =>
    doFetch(`${VERIFY_API}/Services/${config.verifyServiceSid}/${resource}`, {
      method: 'POST',
      headers: {
        Authorization: `Basic ${btoa(`${config.accountSid}:${config.authToken}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: new URLSearchParams(body).toString(),
    })

  return {
    async start(phoneNumber) {
      const response = await post('Verifications', {
        To: phoneNumber,
        Channel: 'sms',
        // No `Locale`: Twilio would text in the visitor's own language, but the
        // language they are reading the app in lives in a cookie on the web
        // app's origin and is not plumbed through Better Auth's request context
        // yet. Worth doing — the app is Hebrew-first — and out of scope here.
      })

      if (!response.ok) throw await twilioError(response)
    },

    async check(phoneNumber, code) {
      // `VerificationCheck` is singular where `Verifications` above is plural.
      // That is Twilio's own inconsistency, not a typo here, and it is worth a
      // comment because getting it wrong is invisible: the plural spelling is a
      // route Twilio does not serve, and an unserved route answers `404` with
      // error `20404` — exactly what a verification that has expired or run out
      // of attempts answers. The `404` branch below then reads it as "wrong
      // code", so every check fails while the visitor is told to retype. Twilio
      // echoes the request path in all three cases, so the response cannot tell
      // them apart; only the docs can.
      // https://www.twilio.com/docs/verify/api/verification-check
      const response = await post('VerificationCheck', {
        To: phoneNumber,
        Code: code,
      })

      // Twilio forgets a verification once it is approved, expires, or runs out
      // of attempts, and answers `404` for all three. Every one of them is the
      // visitor needing a fresh code, so none is an error: throwing here would
      // turn "your code timed out" into a 500 the sheet cannot explain.
      if (response.status === 404) return false

      if (!response.ok) throw await twilioError(response)

      // A wrong code is a perfectly successful request whose verification is
      // still `pending`. `response.ok` alone would approve every attempt.
      const body = (await response.json()) as { status?: string }

      return body.status === 'approved'
    },
  }
}

/**
 * Twilio's refusal, as an error an operator can act on.
 *
 * The numeric code and nothing else. Twilio's own `message` often quotes the
 * offending parameter back — which for this API is the phone number — and spec
 * §11 keeps phone numbers out of the Convex logs, where a thrown error lands in
 * full. Every code is documented and searchable at twilio.com/docs/api/errors,
 * so the diagnosis is not lost, only the identifier.
 */
async function twilioError(response: Response): Promise<Error> {
  const code = await response
    .json()
    .then((body: unknown) => (body as { code?: number }).code)
    .catch(() => undefined)

  return new Error(
    `Twilio Verify refused the request: HTTP ${response.status}, ` +
      `Twilio error code ${code ?? 'unknown'}. ` +
      'See https://www.twilio.com/docs/api/errors.',
  )
}
