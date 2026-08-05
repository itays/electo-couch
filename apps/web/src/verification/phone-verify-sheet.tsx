import { useId, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import {
  Button,
  Input,
  Label,
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@electo-couch/ui'

import { toE164 } from './phone-number'

/**
 * The phone-verify sheet — Authenticated → Verified (spec §3, §5, §6).
 *
 * A sheet rather than a screen because of *when* it appears: never at sign-in,
 * only on the first attempt to post or message, over the top of whatever the
 * visitor was doing. It is an interruption, and it should look like one it is
 * possible to back out of.
 *
 * Presentational on purpose, the same way `ConsentForm` is: no Better Auth, no
 * Twilio, no router. `PhoneVerification` supplies the two operations and
 * decides what a success means; this owns the conversation and, mostly, which
 * of three quite different failures the visitor is told about.
 */
/**
 * The two things the sheet cannot do for itself. They travel together
 * everywhere — the caller supplies both, and both steps of the flow need the
 * pair — so they are one type rather than two props repeated at each level.
 */
export type VerifyOperations = {
  /** Text a code to this number. Rejects if it could not be sent. */
  onSendOtp: (phoneNumber: string) => Promise<void>
  /** How the check went. Rejects only if the check itself broke. */
  onVerify: (phoneNumber: string, code: string) => Promise<VerifyOutcome>
}

export function PhoneVerifySheet({
  open,
  onOpenChange,
  ...operations
}: VerifyOperations & {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  const { t } = useTranslation()

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="max-h-full overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t('verifyPhone.title')}</SheetTitle>
          {/* Spec §11's promise, said where it is relevant — at the moment
              somebody is being asked to hand a phone number over. */}
          <SheetDescription className="text-pretty">
            {t('verifyPhone.lede')}
          </SheetDescription>
        </SheetHeader>

        {/* Radix unmounts the content when the sheet closes, so every state
            below is fresh on each open. That is deliberate: a half-entered
            number from an attempt abandoned twenty minutes ago is not something
            to restore. */}
        <VerifyFlow {...operations} />
      </SheetContent>
    </Sheet>
  )
}

/**
 * How a submitted code was answered.
 *
 * `taken` is its own outcome rather than a kind of failure because it is the
 * one that never resolves by trying again: Better Auth refuses a number already
 * verified on some other account, which for a recycled Israeli mobile is a real
 * thing to walk into. Told "try again in a moment", the visitor would.
 */
export type VerifyOutcome = 'verified' | 'wrongCode' | 'taken'

/**
 * The four ways this can fail, kept apart because the visitor's next move
 * differs for each: `invalid` is retype now, `wrongCode` is retype or resend,
 * `taken` is use another number or another account, `failed` is nothing they
 * can do. Collapsing them into "something went wrong" is what turns a mistyped
 * digit into an abandoned sign-up.
 */
type Failure = 'invalid' | 'wrongCode' | 'taken' | 'failed'

function VerifyFlow({ onSendOtp, onVerify }: VerifyOperations) {
  const { t } = useTranslation()
  const numberId = useId()
  const codeId = useId()

  const [typed, setTyped] = useState('')
  // The canonical number the code was actually sent to, which is not what is in
  // the field: `+972501234567` against a typed `050-123-4567`. Its presence is
  // also what says we are on the second step — one fact, not two.
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [pending, setPending] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)

  // Named once rather than re-derived at each of the three places the two steps
  // differ — the field, the button's label, and the footer.
  const onCodeStep = sentTo !== null

  const send = async (phoneNumber: string) => {
    setPending(true)
    setFailure(null)

    try {
      await onSendOtp(phoneNumber)
      setSentTo(phoneNumber)
      setCode('')
    } catch {
      setFailure('failed')
    } finally {
      setPending(false)
    }
  }

  const submitNumber = () => {
    const phoneNumber = toE164(typed)

    // Caught here rather than by Twilio, because Twilio finds out by sending a
    // message to nobody and we find out by looking. See `phone-number.ts`.
    if (!phoneNumber) {
      setFailure('invalid')
      return
    }

    void send(phoneNumber)
  }

  const submitCode = async (phoneNumber: string) => {
    setPending(true)
    setFailure(null)

    try {
      // Nothing happens here on `verified`. The caller re-fetches the session
      // and closes the sheet — this component has no idea what the visitor was
      // trying to do, and should not.
      const outcome = await onVerify(phoneNumber, code)

      if (outcome !== 'verified') setFailure(outcome)
    } catch {
      setFailure('failed')
    } finally {
      setPending(false)
    }
  }

  return (
    <form
      className="flex flex-col gap-5 px-4 pb-4"
      onSubmit={(event) => {
        event.preventDefault()
        if (pending) return
        if (sentTo === null) submitNumber()
        else void submitCode(sentTo)
      }}
    >
      {onCodeStep ? (
        <div className="flex flex-col gap-2">
          <Label htmlFor={codeId}>{t('verifyPhone.code.label')}</Label>
          <Input
            id={codeId}
            // A single field rather than six boxes, because `one-time-code` is
            // what makes iOS and Android offer the code straight from the SMS,
            // and it is most reliable on one input.
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            dir="ltr"
            value={code}
            onChange={(event) => setCode(event.target.value)}
            disabled={pending}
            aria-invalid={failure === 'wrongCode'}
          />
          <p className="text-sm text-muted-foreground">
            {/* The canonical number, not what they typed: if the code went to
                the wrong phone this is where they can see that it did.

                `<bdi dir="ltr">` and not bare interpolation: a `+972…` dropped
                straight into a Hebrew sentence has its `+` pushed to the far
                end by the bidi algorithm, so the number renders wrong in
                exactly the language most of these visitors are reading. */}
            <Trans
              i18nKey="verifyPhone.code.sentTo"
              values={{ phoneNumber: sentTo }}
              components={{ number: <bdi dir="ltr" /> }}
            />
          </p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <Label htmlFor={numberId}>{t('verifyPhone.number.label')}</Label>
          <Input
            id={numberId}
            // `tel` for the numeric keypad on a phone, and `autoComplete` so
            // the browser can offer the number it already knows — this is a
            // sheet somebody hit mid-task, and every tap saved is one.
            type="tel"
            autoComplete="tel"
            // Phone numbers read left-to-right in Hebrew as much as in English,
            // and a `+` at the start lands on the wrong end without this.
            dir="ltr"
            placeholder={t('verifyPhone.number.placeholder')}
            value={typed}
            onChange={(event) => setTyped(event.target.value)}
            disabled={pending}
            aria-invalid={failure === 'invalid'}
          />
          <p className="text-sm text-muted-foreground text-pretty">
            {t('verifyPhone.number.hint')}
          </p>
        </div>
      )}

      {failure ? (
        <p role="alert" className="text-sm text-destructive text-pretty">
          {t(FAILURE_MESSAGE[failure])}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={pending}>
        {onCodeStep
          ? t('verifyPhone.code.verify')
          : t('verifyPhone.number.send')}
      </Button>

      {onCodeStep ? (
        <div className="flex flex-wrap justify-center gap-2">
          {/* Both of the reasons a code does not arrive: it went to the wrong
              number, or it did not go. Neither should cost a reload. */}
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => {
              setSentTo(null)
              setFailure(null)
            }}
          >
            {t('verifyPhone.code.change')}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={pending}
            onClick={() => void send(sentTo)}
          >
            {t('verifyPhone.code.resend')}
          </Button>
        </div>
      ) : null}
    </form>
  )
}

// `as const satisfies` rather than an annotation: the annotation would widen
// these to `string`, and `t` only accepts keys the catalogs actually have — the
// check that catches a message renamed in one place and not the other.
const FAILURE_MESSAGE = {
  invalid: 'verifyPhone.number.invalid',
  wrongCode: 'verifyPhone.code.wrong',
  taken: 'verifyPhone.taken',
  failed: 'verifyPhone.failed',
} as const satisfies Record<Failure, string>
