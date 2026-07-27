import { createFileRoute, redirect } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Alert, AlertDescription, AlertTitle, Button } from '@electo-couch/ui'

import { SOCIAL_PROVIDERS, authClient } from '#/lib/auth-client'
import { getViewer } from '#/server/auth'

import type { SocialProvider } from '#/lib/auth-client'

/**
 * Sign-in — social only (spec §5). Still the Anonymous tier: nothing here
 * touches user data.
 *
 * Note what this screen does *not* ask for. Consent is the next screen, on
 * purpose: spec §11 wants a separate deliberate act, not a tick smuggled into
 * the "Sign in with Google" click.
 */
export const Route = createFileRoute('/sign-in')({
  // Typed with an all-optional input so that linking to `/sign-in` does not
  // oblige every caller to pass a search object it has no opinion about.
  validateSearch: (search: { error?: unknown }): { error?: string } => ({
    // Better Auth redirects here with a code when sign-in fails — `BANNED` is
    // the one this ticket puts there (see the session hook in
    // `packages/backend/convex/auth.ts`).
    error: typeof search.error === 'string' ? search.error : undefined,
  }),
  beforeLoad: async () => {
    const viewer = await getViewer()

    // Already signed in: nothing to do here. `/consent` sends them onward to
    // Browse if they have already consented, so this needs no second branch.
    if (viewer.tier !== 'anonymous') throw redirect({ to: '/consent' })
  },
  component: SignIn,
})

function SignIn() {
  const { t } = useTranslation()
  const { error: redirectedError } = Route.useSearch()
  const [pending, setPending] = useState<SocialProvider | null>(null)
  const [failed, setFailed] = useState(false)

  // Two ways sign-in can go wrong, and they arrive by different routes. Coming
  // *back* from the provider carries a code in the URL — that is where `BANNED`
  // shows up. Never getting there at all fails on this request instead, which
  // is what a provider whose credentials were never set looks like.
  const error = redirectedError ?? (failed ? 'UNKNOWN' : undefined)

  const signIn = async (provider: SocialProvider) => {
    setPending(provider)
    setFailed(false)

    const { error } = await authClient.signIn.social({
      provider,
      // Onboarding order, spec §6: sign-in, then consent, then Browse.
      callbackURL: '/consent',
      errorCallbackURL: '/sign-in',
    })

    if (error) {
      setFailed(true)
      setPending(null)
    }

    // Nothing to reset on success: the browser is already navigating away, and
    // re-enabling the buttons would flash them back to life mid-redirect.
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-8">
      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-balance">
          {t('signIn.title')}
        </h1>
        <p className="text-muted-foreground text-pretty">{t('signIn.lede')}</p>
      </section>

      {error ? (
        <Alert variant="destructive">
          <AlertTitle>{t('signIn.error.title')}</AlertTitle>
          <AlertDescription>
            {/* A banned account gets the specific answer; anything else gets
                the generic one rather than a raw provider error code. */}
            {t(
              error === 'BANNED'
                ? 'signIn.error.banned'
                : 'signIn.error.generic',
            )}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="flex flex-col gap-3">
        {SOCIAL_PROVIDERS.map((provider) => (
          <Button
            key={provider}
            size="lg"
            variant="outline"
            disabled={pending !== null}
            onClick={() => void signIn(provider)}
          >
            {t(`signIn.provider.${provider}`)}
          </Button>
        ))}
      </div>

      <p className="text-sm text-muted-foreground">{t('signIn.noPassword')}</p>
    </div>
  )
}
