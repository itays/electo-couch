import { useRouter } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { Button } from '@electo-couch/ui'

import { authClient } from '#/lib/auth-client'

/**
 * The way out of a session.
 *
 * Rendered by the screens that already know a session exists — the consent step
 * and the signed-in layout — rather than by `AppShell`, which would have to ask
 * Convex whether anyone is signed in and would then need an auth provider
 * around it on every screen, including the anonymous ones that have no use for
 * one.
 *
 * It matters most on the consent step. That screen deliberately offers no other
 * way forward, so without this a visitor who reads the Terms and decides against
 * them would have nowhere at all to go.
 */
export function SignOutButton() {
  const { t } = useTranslation()
  const router = useRouter()

  const signOut = async () => {
    await authClient.signOut()
    // The route gates read a server-resolved viewer. Without invalidating, the
    // cached one still says "signed in" and would bounce a signed-out visitor
    // straight back into the app.
    await router.invalidate()
    await router.navigate({ to: '/' })
  }

  return (
    <Button variant="ghost" size="sm" onClick={() => void signOut()}>
      {t('common.signOut')}
    </Button>
  )
}
