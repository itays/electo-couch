import { useCallback, useState } from 'react'

import { useVerifiedAction } from '#/verification/use-verified-action'

/** The lazy Verified gate joined to the one thing it guards here: Post form. */
export function usePostingFlow(verified: boolean) {
  const [open, setOpen] = useState(false)
  const verification = useVerifiedAction(verified)

  const attempt = useCallback(() => {
    verification.attempt(() => setOpen(true))
  }, [verification])

  const close = useCallback(() => setOpen(false), [])

  return { open, attempt, close, verification }
}
