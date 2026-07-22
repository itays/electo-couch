import { createFileRoute } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from '@electo-couch/ui'

import { Route as AuthedRoute } from '#/routes/_authed'

/**
 * Browse — where onboarding lands (spec §6), and empty until the directory
 * ticket fills it.
 *
 * What it does carry today is the tier distinction spec §3 turns on:
 * **Authenticated** reaches this page and can look, but the post affordance is
 * inert, because posting needs a verified phone. The button is present and
 * disabled rather than absent, so the path to taking part is visible before
 * anyone goes looking for it — phone verification itself arrives with ITA-23.
 */
export const Route = createFileRoute('/_authed/browse')({
  component: Browse,
})

function Browse() {
  const { t } = useTranslation()
  const { viewer } = AuthedRoute.useRouteContext()
  const canPost = viewer.tier === 'verified'

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-semibold">{t('browse.title')}</h1>
        <div className="ms-auto">
          <Button disabled={!canPost}>{t('browse.post')}</Button>
        </div>
      </div>

      <section className="flex flex-col gap-2 rounded-lg border border-dashed p-8 text-center">
        <h2 className="font-medium">{t('browse.empty.title')}</h2>
        <p className="text-muted-foreground text-pretty">
          {t('browse.empty.body')}
        </p>
      </section>

      {canPost ? null : (
        <section className="flex flex-col gap-1 rounded-lg border p-6">
          <h2 className="font-semibold">{t('browse.verifyGate.title')}</h2>
          <p className="text-muted-foreground text-pretty">
            {t('browse.verifyGate.body')}
          </p>
        </section>
      )}
    </div>
  )
}
