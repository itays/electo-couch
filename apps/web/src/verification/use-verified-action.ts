import { useCallback, useRef, useState } from 'react'

/**
 * Lazy phone verification, as the spec §6 flow rather than a screen.
 *
 * `social login → consent → Browse` puts a visitor in the directory at the
 * Authenticated tier, and the phone sheet appears **only** on their first
 * attempt to post or message. That "only" is why this hook exists: the trigger
 * is an *action*, so the action is what has to be kept — a visitor who presses
 * Post, verifies a phone, and is then handed back a Browse screen to press Post
 * again has been made to do the thing twice.
 *
 * So the attempt is held, the sheet goes up, and the attempt runs when the tier
 * has actually moved. Deliberately ignorant of Better Auth, Twilio and the
 * router: it decides *when*, and `PhoneVerification` handles *how*.
 */
export type VerifiedAction = {
  /** Run `action` if the viewer is Verified; otherwise hold it and ask. */
  attempt: (action: () => void) => void
  /** Whether the phone-verify sheet should be up. */
  verifying: boolean
  /** Verification succeeded — run whatever they were trying to do. */
  release: () => void
  /** They closed the sheet — forget it. */
  abandon: () => void
}

export function useVerifiedAction(verified: boolean): VerifiedAction {
  // A ref rather than state, because the action is not rendered — and because
  // holding it in state would mean clearing it inside an updater, which React
  // is free to call twice. An action that runs twice here is a posting sent
  // twice. The flag beside it is what renders, and the two are only ever
  // written together.
  const held = useRef<(() => void) | null>(null)
  const [verifying, setVerifying] = useState(false)

  const attempt = useCallback(
    (action: () => void) => {
      if (verified) {
        action()
        return
      }

      held.current = action
      setVerifying(true)
    },
    [verified],
  )

  const release = useCallback(() => {
    const action = held.current

    // Cleared before it runs, so a second release cannot repeat it — and the
    // second is not hypothetical: verification re-fetches the session and
    // invalidates the router, so the sheet's own close can arrive after it.
    held.current = null
    setVerifying(false)
    action?.()
  }, [])

  const abandon = useCallback(() => {
    held.current = null
    setVerifying(false)
  }, [])

  return { attempt, verifying, release, abandon }
}
