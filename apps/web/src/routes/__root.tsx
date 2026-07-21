import {
  HeadContent,
  Scripts,
  createRootRoute,
  useRouteContext,
} from '@tanstack/react-router'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'

import { AppConvexProvider } from '#/integrations/convex/provider'
import { getConvexUrl } from '#/server/convex-url'

import appCss from '#/styles.css?url'

import type { ReactNode } from 'react'

// Root `beforeLoad` re-runs on client navigations, and `getConvexUrl` is an RPC.
// The URL cannot change within a session — on the server it is the isolate's own
// env, on the client it arrived with the document — so resolve it once.
let convexUrlPromise: Promise<string> | undefined

export const Route = createRootRoute({
  // Runs on the server for the document request and is serialised into the
  // payload, so the client gets the URL without a round trip of its own.
  beforeLoad: async () => {
    convexUrlPromise ??= getConvexUrl()

    return { convexUrl: await convexUrlPromise }
  },
  head: () => ({
    meta: [
      { charSet: 'utf-8' },
      { name: 'viewport', content: 'width=device-width, initial-scale=1' },
      { title: 'electo-couch' },
    ],
    links: [{ rel: 'stylesheet', href: appCss }],
  }),
  shellComponent: RootDocument,
})

function RootDocument({ children }: { children: ReactNode }) {
  const { convexUrl } = useRouteContext({ from: Route.id })

  // `lang`/`dir` are hardcoded for the skeleton. ITA-20 replaces them with the
  // server-resolved locale so first paint carries the right direction (spec §9).
  return (
    <html lang="en" dir="ltr">
      <head>
        <HeadContent />
      </head>
      <body>
        <AppConvexProvider convexUrl={convexUrl}>
          {children}
          <TanStackDevtools
            config={{ position: 'bottom-right' }}
            plugins={[
              {
                name: 'TanStack Router',
                render: <TanStackRouterDevtoolsPanel />,
              },
            ]}
          />
        </AppConvexProvider>
        <Scripts />
      </body>
    </html>
  )
}
