import {
  HeadContent,
  Scripts,
  createRootRoute,
  useRouteContext,
} from '@tanstack/react-router'
import { TanStackDevtools } from '@tanstack/react-devtools'
import { TanStackRouterDevtoolsPanel } from '@tanstack/react-router-devtools'
import { FALLBACK_LOCALE, type Locale, isLocale } from '@electo-couch/i18n'

import { AppShell } from '#/components/app-shell'
import { AppConvexProvider } from '#/integrations/convex/provider'
import { LocaleProvider, useLocale } from '#/i18n/locale-provider'
import { ThemeProvider } from '#/theme/theme-provider'
import { getAuthToken } from '#/server/auth'
import { getConvexUrl } from '#/server/convex-url'
import { getServerLocale } from '#/server/locale'

import appCss from '#/styles.css?url'

import type { ReactNode } from 'react'

// Root `beforeLoad` re-runs on client navigations, and `getConvexUrl` is an RPC.
// The URL cannot change within a session — on the server it is the isolate's own
// env, on the client it arrived with the document — so resolve it once.
let convexUrlPromise: Promise<string> | undefined

export const Route = createRootRoute({
  // Runs on the server for the document request and is serialised into the
  // payload, so the client gets both values without a round trip of its own.
  beforeLoad: async () => {
    convexUrlPromise ??= getConvexUrl()

    return {
      convexUrl: await convexUrlPromise,
      initialLocale: await resolveInitialLocale(),
      // Only meaningful on the server render — in the browser the Convex client
      // is already holding a live token and `initialToken` is ignored, so this
      // deliberately does not pay for an RPC on client navigations.
      initialToken:
        typeof document === 'undefined' ? await getAuthToken() : null,
    }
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

/**
 * In the browser the answer is already in the DOM — SSR stamped `<html lang>`
 * and `LocaleProvider` keeps it current. Reading it back costs no RPC and, more
 * importantly, means a `beforeLoad` re-run on a client navigation cannot hand
 * back the stale server-resolved locale and undo a visitor's switch.
 */
async function resolveInitialLocale(): Promise<Locale> {
  if (typeof document === 'undefined') return getServerLocale()

  const current = document.documentElement.lang

  return isLocale(current) ? current : FALLBACK_LOCALE
}

function RootDocument({ children }: { children: ReactNode }) {
  const { convexUrl, initialLocale, initialToken } = useRouteContext({
    from: Route.id,
  })

  return (
    <LocaleProvider initialLocale={initialLocale}>
      <Document convexUrl={convexUrl} initialToken={initialToken}>
        {children}
      </Document>
    </LocaleProvider>
  )
}

/**
 * Split from `RootDocument` purely so it sits *inside* `LocaleProvider` and can
 * read the active locale — `lang` and `dir` have to be on the `<html>` element
 * itself for the browser to lay the page out correctly.
 */
function Document({
  convexUrl,
  initialToken,
  children,
}: {
  convexUrl: string
  initialToken: string | null
  children: ReactNode
}) {
  const { locale, direction } = useLocale()

  return (
    // `suppressHydrationWarning` covers this element only, which is exactly the
    // scope needed: `ThemeProvider`'s pre-hydration script stamps a class and a
    // color-scheme onto `<html>` before React arrives, so the server's markup
    // legitimately differs from the DOM being hydrated. `lang` and `dir` are
    // untouched by it — they still come from the SSR-resolved locale.
    <html lang={locale} dir={direction} suppressHydrationWarning>
      <head>
        <HeadContent />
      </head>
      <body>
        {/* Inside `<body>` rather than around the document, because the script
            it renders has to be a legal child of an element. First thing in the
            body puts it ahead of everything it would otherwise repaint. */}
        <ThemeProvider>
          <AppConvexProvider convexUrl={convexUrl} initialToken={initialToken}>
            <AppShell>{children}</AppShell>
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
        </ThemeProvider>
        <Scripts />
      </body>
    </html>
  )
}
