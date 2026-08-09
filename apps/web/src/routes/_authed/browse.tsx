import { createFileRoute } from '@tanstack/react-router'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '@electo-couch/ui'

import { PostingSheet } from '#/postings/posting-sheet'
import { usePostingFlow } from '#/postings/use-posting-flow'
import { PhoneVerification } from '#/verification/phone-verification'

/**
 * Browse — where onboarding lands (spec §6), and empty until the directory
 * ticket fills it.
 *
 * What it does carry today is the tier distinction spec §3 turns on, and the
 * step across it. Posting still needs a verified phone, but the affordance is
 * **live for everyone**: an Authenticated visitor pressing it gets the
 * phone-verify sheet, and their press is what happens once they are through it.
 * That is spec §6's lazy verification — the ask arrives at the moment it is
 * finally relevant, and never at sign-in.
 */
export const Route = createFileRoute('/_authed/browse')({
  component: Browse,
})

function Browse() {
  // `_authed` has already turned an anonymous visitor away, so the only
  // question left is Authenticated vs Verified.
  const { viewer } = Route.useRouteContext()
  const post = usePostingFlow(viewer.tier === 'verified')
  const [published, setPublished] = useState(false)

  return (
    <>
      <BrowseView
        canPost={viewer.tier === 'verified'}
        published={published}
        onPost={() => {
          setPublished(false)
          post.attempt()
        }}
      />
      <PhoneVerification action={post.verification} />
      <PostingSheet
        open={post.open}
        onOpenChange={(open) => {
          if (!open) post.close()
        }}
        onPublished={() => setPublished(true)}
      />
    </>
  )
}

/**
 * Presentational on purpose, like the consent step: no router context and no
 * Convex, so the one thing spec §3 draws through this screen — who may post —
 * can be rendered straight in a test. The route above turns the tier into the
 * single `canPost` decision this view acts on.
 *
 * `canPost` no longer disables anything. It decides what the screen *says*: a
 * visitor who cannot post yet is told what the press will ask of them, so that
 * the sheet is an expected step rather than a surprise interrogation.
 */
export function BrowseView({
  canPost,
  onPost,
  published = false,
}: {
  canPost: boolean
  onPost: () => void
  published?: boolean
}) {
  const { t } = useTranslation()

  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-wrap items-center gap-4">
        <h1 className="text-2xl font-semibold">{t('browse.title')}</h1>
        <div className="ms-auto">
          <Button onClick={onPost}>{t('browse.post')}</Button>
        </div>
      </div>

      <section className="flex flex-col gap-2 rounded-lg border border-dashed p-8 text-center">
        <h2 className="font-medium">{t('browse.empty.title')}</h2>
        <p className="text-muted-foreground text-pretty">
          {t('browse.empty.body')}
        </p>
      </section>

      {published ? (
        <p role="status" className="rounded-lg border p-4 text-center">
          {t('post.published')}
        </p>
      ) : null}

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
