import { useTranslation } from 'react-i18next'

/**
 * Placeholder body for the two legal routes.
 *
 * The routes exist now because the landing page has to link somewhere and both
 * documents are pre-launch blockers (spec §14). The actual text is drafted with
 * counsel and lands with ITA-26 — this ticket owns the routes, not the wording.
 */
export function LegalStub({ document }: { document: 'terms' | 'privacy' }) {
  const { t } = useTranslation()

  return (
    <article className="flex flex-col gap-4">
      <h1 className="text-2xl font-semibold">{t(`${document}.title`)}</h1>
      <p className="text-muted-foreground">{t(`${document}.stub`)}</p>
    </article>
  )
}
