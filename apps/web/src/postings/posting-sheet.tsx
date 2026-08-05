import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useMutation, useQuery } from 'convex/react'
import { api } from '@electo-couch/backend'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@electo-couch/ui'

import { PostingForm } from './posting-form'

import type { PostingFormAnswers } from './posting-form'

export function PostingSheet({
  open,
  onOpenChange,
  onPublished,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  onPublished: () => void
}) {
  const { t } = useTranslation()
  const locations = useQuery(api.locations.list, open ? {} : 'skip')
  const createPosting = useMutation(api.postings.create)
  const submitting = useRef(false)
  const [pending, setPending] = useState(false)
  const [failed, setFailed] = useState(false)

  const submit = async (posting: PostingFormAnswers) => {
    if (submitting.current) return

    submitting.current = true
    setPending(true)
    setFailed(false)

    try {
      await createPosting({ posting })
      onPublished()
      onOpenChange(false)
    } catch {
      setFailed(true)
    } finally {
      submitting.current = false
      setPending(false)
    }
  }

  return (
    <Sheet
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) setFailed(false)
        onOpenChange(nextOpen)
      }}
    >
      <SheetContent side="bottom" className="max-h-full overflow-y-auto">
        <SheetHeader>
          <SheetTitle>{t('post.title')}</SheetTitle>
          <SheetDescription>{t('post.description')}</SheetDescription>
        </SheetHeader>

        <div className="px-4 pb-6">
          {locations ? (
            <PostingForm
              locations={locations}
              onSubmit={(posting) => void submit(posting)}
              pending={pending}
              failed={failed}
            />
          ) : (
            <p className="py-8 text-center text-muted-foreground">
              {t('post.location.loading')}
            </p>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}
