import { useTranslation } from 'react-i18next'
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  MoonIcon,
  SunIcon,
} from '@electo-couch/ui'

import { THEMES, useTheme } from './theme-provider'

import type { Theme } from './theme-provider'

/**
 * The theme control, sitting beside the language pill in the top bar.
 *
 * Three items rather than a two-state switch because `system` is a real choice:
 * a visitor whose phone flips to dark at sunset should be able to say "follow
 * that" instead of picking a side and being wrong for half the day.
 */
export function ModeToggle() {
  const { setTheme } = useTheme()
  const { t } = useTranslation()

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        {/* `relative` because the Moon is absolutely positioned so the two icons
            occupy one slot and cross-fade; the button variant sets no
            positioning of its own. `icon-sm` + `rounded-full` to match the
            language pill it stands next to. */}
        <Button
          type="button"
          variant="outline"
          size="icon-sm"
          className="relative rounded-full"
        >
          {/* The rotation is deliberately *not* mirrored in RTL. A chevron is
              mirrored because it points at where content will appear; a sun and
              a moon are pictures of things, and which way they spin on their way
              in carries no reading direction. Flipping them would be motion
              churn with nothing behind it. */}
          <SunIcon className="scale-100 rotate-0 transition-all dark:scale-0 dark:-rotate-90" />
          <MoonIcon className="absolute scale-0 rotate-90 transition-all dark:scale-100 dark:rotate-0" />
          <span className="sr-only">{t('common.theme.toggle')}</span>
        </Button>
      </DropdownMenuTrigger>
      {/* `end` is logical, not "right". Radix hands the placement to
          floating-ui, which resolves the alignment against the floating
          element's *computed* CSS direction — inherited from the `dir="rtl"`
          the root puts on `<html>`. So in Hebrew the menu hangs off the other
          edge with no second code path. (`DirectionProvider` matters here too,
          but for Radix's own keyboard navigation, not for this flip.) */}
      <DropdownMenuContent align="end">
        {THEMES.map((theme) => (
          // `onSelect` rather than the guide's `onClick`: it is the menu
          // primitive's own event, so keyboard selection is covered by the same
          // handler.
          <DropdownMenuItem key={theme} onSelect={() => setTheme(theme)}>
            {t(`common.theme.${theme}` as ThemeNameKey)}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

type ThemeNameKey = `common.theme.${Theme}`
