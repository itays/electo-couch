import { Link } from '@tanstack/react-router'
import { useId, useState } from 'react'
import { Trans, useTranslation } from 'react-i18next'
import { Button, Checkbox, Label } from '@electo-couch/ui'

import type { ReactNode } from 'react'

export type ConsentAnswers = {
  acceptedTerms: boolean
  acceptedPrivacy: boolean
  emailNotificationsEnabled: boolean
}

/**
 * The un-bundled consent step (spec §11).
 *
 * Three checkboxes, deliberately not one. Two of them are the actual consent —
 * Terms and the Privacy Notice — and they start unticked, because a pre-ticked
 * box records a choice the visitor never made. The third is the email
 * preference of spec §10, which rides along here because this is where the
 * visitor is, and starts *on*, because unlike the other two it is a service
 * setting they can flip on this very screen and again from Settings later.
 *
 * The submit button is disabled until both required boxes are ticked. That is a
 * courtesy, not the control — the control is `recordConsent` in
 * `packages/backend/convex/users.ts`, which re-checks both server-side.
 *
 * Presentational on purpose: no Convex, no router gate, no navigation. Consent
 * is the one screen whose exact behaviour is a legal commitment, and keeping it
 * free of infrastructure is what lets that behaviour be tested directly.
 */
export function ConsentForm({
  onSubmit,
  pending = false,
  failed = false,
}: {
  onSubmit: (answers: ConsentAnswers) => void
  pending?: boolean
  failed?: boolean
}) {
  const { t } = useTranslation()
  const [answers, setAnswers] = useState<ConsentAnswers>({
    acceptedTerms: false,
    acceptedPrivacy: false,
    emailNotificationsEnabled: true,
  })

  const set = (key: keyof ConsentAnswers) => (value: boolean) =>
    setAnswers((current) => ({ ...current, [key]: value }))

  // Mirrors `consentIsComplete` in the backend. Two expressions of one rule is
  // the price of not shipping the backend's module to the browser; the server's
  // is the one that decides.
  const complete = answers.acceptedTerms && answers.acceptedPrivacy

  return (
    <form
      className="mx-auto flex max-w-md flex-col gap-8"
      onSubmit={(event) => {
        event.preventDefault()
        if (complete && !pending) onSubmit(answers)
      }}
    >
      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-balance">
          {t('consent.title')}
        </h1>
        <p className="text-muted-foreground text-pretty">{t('consent.lede')}</p>
      </section>

      <div className="flex flex-col gap-5">
        <ConsentCheckbox
          checked={answers.acceptedTerms}
          onCheckedChange={set('acceptedTerms')}
          disabled={pending}
        >
          <Trans
            i18nKey="consent.terms"
            components={{
              termsLink: <Link to="/terms" className="underline" />,
            }}
          />
        </ConsentCheckbox>

        <ConsentCheckbox
          checked={answers.acceptedPrivacy}
          onCheckedChange={set('acceptedPrivacy')}
          disabled={pending}
        >
          <Trans
            i18nKey="consent.privacy"
            components={{
              privacyLink: <Link to="/privacy" className="underline" />,
            }}
          />
        </ConsentCheckbox>

        <ConsentCheckbox
          checked={answers.emailNotificationsEnabled}
          onCheckedChange={set('emailNotificationsEnabled')}
          disabled={pending}
          hint={t('consent.emailHint')}
        >
          {t('consent.email')}
        </ConsentCheckbox>
      </div>

      {failed ? (
        <p role="alert" className="text-sm text-destructive">
          {t('consent.failed')}
        </p>
      ) : null}

      <Button type="submit" size="lg" disabled={!complete || pending}>
        {t('consent.continue')}
      </Button>
    </form>
  )
}

/**
 * One question. `useId` rather than hand-written ids because this renders three
 * times on a page, and a duplicated `htmlFor` would silently point two labels at
 * the same box — on a consent screen, the worst possible place for it.
 */
function ConsentCheckbox({
  checked,
  onCheckedChange,
  disabled,
  hint,
  children,
}: {
  checked: boolean
  onCheckedChange: (value: boolean) => void
  disabled: boolean
  hint?: string
  children: ReactNode
}) {
  const id = useId()

  return (
    <div className="flex flex-col gap-1">
      {/* `items-start` and `gap` rather than a margin: the label wraps to two
          lines in Hebrew at narrow widths, and the box should stay beside its
          first line on either side of the page (spec §9). */}
      <div className="flex items-start gap-3">
        <Checkbox
          id={id}
          checked={checked}
          onCheckedChange={(value) => onCheckedChange(value === true)}
          disabled={disabled}
          className="mt-0.5"
        />
        {/* `block` because `Label` is a flex row, and these labels are
            sentences with a link in the middle: `<Trans>` hands it several
            children, and as flex items the text either side of the link gets
            its own shrunken column, with `gap-2` standing in for the space
            before the comma. Overridden here rather than in `packages/ui`
            because the row is right for what labels usually hold — a word and
            a control beside it — and a sentence is the exception. */}
        <Label htmlFor={id} className="block font-normal leading-snug">
          {children}
        </Label>
      </div>
      {hint ? (
        <p className="ms-7 text-sm text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}
