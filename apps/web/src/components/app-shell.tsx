import { Link } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'

import { LanguageSwitcher } from '#/i18n/language-switcher'

import type { ReactNode } from 'react'

/**
 * The frame every screen renders inside.
 *
 * Only two things live here for now: the brand and the language pill. Spec §6
 * requires the pill on *every* screen including the anonymous landing page — a
 * visitor served the wrong language must be able to fix it before signing in.
 * The Browse/Inbox/Post/Me navigation joins this bar once there is a session to
 * show it to (ITA-22 onward).
 *
 * Spacing is logical (`gap`, `ms-auto`, `px`), so the bar mirrors itself in
 * Hebrew with no `rtl:` overrides (spec §9).
 */
export function AppShell({ children }: { children: ReactNode }) {
  const { t } = useTranslation()

  return (
    <div className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex w-full max-w-3xl items-center gap-4 px-6 py-4">
          <Link to="/" className="font-semibold" aria-label={t('common.home')}>
            {t('common.appName')}
          </Link>
          <div className="ms-auto">
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main id="main" className="mx-auto w-full max-w-3xl flex-1 px-6 py-12">
        {children}
      </main>

      <footer className="border-t">
        <nav className="mx-auto flex w-full max-w-3xl gap-6 px-6 py-6 text-sm text-muted-foreground">
          <Link to="/terms" className="hover:text-foreground">
            {t('footer.terms')}
          </Link>
          <Link to="/privacy" className="hover:text-foreground">
            {t('footer.privacy')}
          </Link>
        </nav>
      </footer>
    </div>
  )
}
