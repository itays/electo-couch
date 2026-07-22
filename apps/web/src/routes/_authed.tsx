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

    // `anonymous` covers two cases that are deliberately indistinguishable
    // here: no session at all, and a session belonging to a User banned since
    // it was minted. Both land on sign-in with no banner — the common case is
    // simply "not signed in", and telling *that* visitor something went wrong
    // would be a lie. A banned User learns why on their next sign-in attempt,
    // where the session hook answers `error=BANNED` (see `convex/auth.ts`).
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
