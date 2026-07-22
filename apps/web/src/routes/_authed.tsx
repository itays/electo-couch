import { Outlet, createFileRoute, redirect } from '@tanstack/react-router'

import { SignOutButton } from '#/components/sign-out-button'
import { getViewer } from '#/server/auth'

/**
 * Everything behind sign-in (spec §3).
 *
 * A pathless layout route so the gate is declared once and every screen under
 * it inherits it — a screen cannot be added to the signed-in half of the app
 * and forget to check. The tier itself is derived in Convex and handed down as
 * route context, so children read it rather than re-deriving it.
 *
 * Two gates, in order:
 *  - no session at all → sign-in;
 *  - a session that has not consented → the consent step (spec §11), which is
 *    part of onboarding, not of Browse.
 */
export const Route = createFileRoute('/_authed')({
  beforeLoad: async () => {
    const viewer = await getViewer()

    if (viewer.tier === 'anonymous') throw redirect({ to: '/sign-in' })
    if (!viewer.hasConsented) throw redirect({ to: '/consent' })

    return { viewer }
  },
  component: AuthedLayout,
})

/**
 * The signed-in chrome, such as it is today: a way out, and the outlet.
 *
 * The Browse / Inbox / Post / Me navigation of spec §6 belongs here when those
 * screens exist — this layout is the one place that knows there is a session to
 * show it to.
 */
function AuthedLayout() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <SignOutButton />
      </div>
      <Outlet />
    </div>
  )
}
