import { createFileRoute, redirect, useRouter } from '@tanstack/react-router'
import { useMutation } from 'convex/react'
import { useState } from 'react'
import { api } from '@electo-couch/backend'

import { SignOutButton } from '#/components/sign-out-button'
import { ConsentForm } from '#/onboarding/consent-form'
import { useLocale } from '#/i18n/locale-provider'
import { getViewer } from '#/server/auth'

import type { ConsentAnswers } from '#/onboarding/consent-form'

/**
 * The middle step of onboarding (spec §6): social login → **consent** → Browse.
 *
 * A screen of its own rather than a modal over Browse, because it is the one
 * thing between a session and the app: an un-consented visitor is held here,
 * and nothing but signing out gets them past it.
 */
export const Route = createFileRoute('/consent')({
  beforeLoad: async () => {
    const viewer = await getViewer()

    if (viewer.tier === 'anonymous') throw redirect({ to: '/sign-in' })
    // Consent is recorded once. Returning here later — a stale tab, a
    // bookmarked URL — should not invite anyone to give it twice.
    if (viewer.hasConsented) throw redirect({ to: '/browse' })
  },
  component: Consent,
})

function Consent() {
  const router = useRouter()
  const { locale } = useLocale()
  const recordConsent = useMutation(api.users.recordConsent)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  const submit = async (answers: ConsentAnswers) => {
    setPending(true)
    setFailed(false)

    try {
      // The locale rides along because the *email* channel needs a stored one
      // (spec §9, §10) and this is the last moment the server can learn it from
      // a cookie the visitor is demonstrably reading in.
      await recordConsent({ ...answers, language: locale })

      // `invalidate` before navigating: the gate above reads a server-resolved
      // viewer, and without this the router would replay the cached "not
      // consented" answer and bounce them straight back here.
      await router.invalidate()
      await router.navigate({ to: '/browse' })
    } catch {
      setFailed(true)
      setPending(false)
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <ConsentForm
        onSubmit={(answers) => void submit(answers)}
        pending={pending}
        failed={failed}
      />
      {/* The only other way off this screen. Someone who reads the Terms and
          decides against them must be able to leave rather than be held here
          by a session they no longer want. */}
      <div className="flex justify-center">
        <SignOutButton />
      </div>
    </div>
  )
}
