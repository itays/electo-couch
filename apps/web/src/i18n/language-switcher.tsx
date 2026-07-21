import { useTranslation } from 'react-i18next'
import { SUPPORTED_LOCALES, type Locale } from '@electo-couch/i18n'
import { Button } from '@electo-couch/ui'

import { useLocale } from './locale-provider'

/**
 * The language pill. Spec §6 puts it in the top bar on *every* screen, including
 * this ticket's anonymous landing page — it is how a visitor who lands in the
 * wrong language gets out of it, so it cannot sit behind sign-in.
 *
 * It offers the locales you are *not* in, which with V0's two languages is a
 * single one-tap toggle. A third locale would render as a second button rather
 * than needing a different control.
 */
export function LanguageSwitcher() {
  const { locale, setLocale } = useLocale()
  const { t } = useTranslation()

  const alternatives = SUPPORTED_LOCALES.filter(
    (candidate) => candidate !== locale,
  )

  return (
    <nav aria-label={t('common.language.label')} className="flex gap-1">
      {alternatives.map((alternative) => (
        <Button
          key={alternative}
          type="button"
          variant="outline"
          size="sm"
          // Tagging the button with the language it names lets a screen reader
          // pronounce "עברית" as Hebrew rather than mangling it as English.
          lang={alternative}
          onClick={() => setLocale(alternative)}
          className="rounded-full"
        >
          {t(`common.language.${alternative}` as LanguageNameKey)}
        </Button>
      ))}
    </nav>
  )
}

type LanguageNameKey = `common.language.${Locale}`
