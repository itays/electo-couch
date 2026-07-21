import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from '@electo-couch/ui'

export const Route = createFileRoute('/')({ component: Landing })

/**
 * The landing page — the only screen an Anonymous visitor can reach (spec §3).
 *
 * It carries no real user data by construction: no Convex query, nothing about
 * any Profile or Posting. Browse sits behind sign-in for host privacy, so this
 * page is the entire public surface and the only one `robots.txt` allows.
 */
export function Landing() {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-12">
      <section className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold text-balance sm:text-4xl">
          {t('landing.title')}
        </h1>
        <p className="text-lg text-muted-foreground text-pretty">
          {t('landing.lede')}
        </p>

        <div className="mt-2 flex flex-col items-start gap-2">
          {/* Sign-in itself arrives with ITA-22. The CTA is present and
              deliberately inert rather than absent, so the page reads as the
              conversion surface it is meant to be. */}
          <Button size="lg" disabled>
            {t('landing.signIn')}
          </Button>
          <p className="text-sm text-muted-foreground">
            {t('landing.signInSoon')}
          </p>
        </div>
      </section>

      <section className="flex flex-col gap-4">
        <h2 className="text-xl font-semibold">{t('landing.how.heading')}</h2>
        <ol className="flex flex-col gap-4">
          {(['signIn', 'browse', 'reachOut'] as const).map((step) => (
            <li key={step} className="flex flex-col gap-1">
              <h3 className="font-medium">{t(`landing.how.${step}.title`)}</h3>
              <p className="text-muted-foreground">
                {t(`landing.how.${step}.body`)}
              </p>
            </li>
          ))}
        </ol>
      </section>

      {/* Both of these are load-bearing, not marketing copy: the introducer
          framing is the liability posture (spec §11) and the vote-blind framing
          is what keeps the product clear of election-bribery law. */}
      <section className="flex flex-col gap-6 rounded-lg border p-6">
        {(['introducer', 'voteBlind'] as const).map((note) => (
          <div key={note} className="flex flex-col gap-1">
            <h2 className="font-semibold">{t(`landing.${note}.heading`)}</h2>
            <p className="text-muted-foreground">{t(`landing.${note}.body`)}</p>
          </div>
        ))}
      </section>
    </div>
  )
}
