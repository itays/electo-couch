import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react'
import { ScriptOnce } from '@tanstack/react-router'

import type { ReactNode } from 'react'

/**
 * `system` is a *choice*, not a resolved value — it means "keep following the
 * OS", so it has to survive in storage rather than being collapsed to the
 * light/dark it happens to mean right now.
 */
export const THEMES = ['light', 'dark', 'system'] as const

export type Theme = (typeof THEMES)[number]

/** Resolved appearance: what actually lands on `<html>` as a class. */
type Appearance = 'light' | 'dark'

type ThemeContextValue = {
  theme: Theme
  setTheme: (theme: Theme) => void
}

// Null-seeded rather than given a working default, so `useTheme` outside the
// provider fails loudly instead of silently handing back a `setTheme` that
// does nothing. Matches `useLocale`.
const ThemeContext = createContext<ThemeContextValue | null>(null)

const DARK_QUERY = '(prefers-color-scheme: dark)'

/**
 * Owns the light/dark choice for the whole app.
 *
 * Persistence is `localStorage` plus a pre-hydration inline script, which is
 * deliberately *not* how the sibling `LocaleProvider` works — that one writes a
 * cookie the server reads in root `beforeLoad`. The split is not an oversight:
 * locale decides which words the server renders, so it must be known before the
 * first byte of markup and only a cookie travels with the document request.
 * Theme changes nothing the server renders except one class on `<html>`, so it
 * can stay client-only and cost no round trip. The price is the script below —
 * without it the class lands after hydration and a dark-mode visitor gets a
 * white flash on every navigation to a fresh document.
 */
export function ThemeProvider({
  children,
  defaultTheme = 'system',
  storageKey = 'theme',
}: {
  children: ReactNode
  defaultTheme?: Theme
  storageKey?: string
}) {
  const [theme, setThemeState] = useState<Theme>(defaultTheme)
  // The stored choice is only readable in an effect, so the first render is
  // always `defaultTheme`. Applying that render's theme would stomp on whatever
  // the pre-hydration script already resolved; this flag holds the effects back
  // until the real value is in state.
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setThemeState(readStoredTheme(storageKey) ?? defaultTheme)
    setMounted(true)
  }, [defaultTheme, storageKey])

  useEffect(() => {
    if (!mounted) return

    applyTheme(theme)
  }, [theme, mounted])

  // Only while the visitor is on `system`: any other choice is explicit and the
  // OS flipping at dusk must not override it.
  useEffect(() => {
    if (!mounted || theme !== 'system') return

    const media = window.matchMedia(DARK_QUERY)
    const onChange = () => applyTheme('system')

    media.addEventListener('change', onChange)

    return () => media.removeEventListener('change', onChange)
  }, [theme, mounted])

  const setTheme = useCallback(
    (next: Theme) => {
      localStorage.setItem(storageKey, next)
      setThemeState(next)
    },
    [storageKey],
  )

  return (
    <ThemeContext value={{ theme, setTheme }}>
      {/* Server-only, and emitted ahead of the app's markup so it executes
          before the browser paints anything it would have to repaint. */}
      <ScriptOnce>{themeScript(storageKey, defaultTheme)}</ScriptOnce>
      {children}
    </ThemeContext>
  )
}

export function useTheme(): ThemeContextValue {
  const value = useContext(ThemeContext)

  if (!value) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }

  return value
}

function readStoredTheme(storageKey: string): Theme | undefined {
  const stored = localStorage.getItem(storageKey)

  return THEMES.find((theme) => theme === stored)
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  const appearance = resolveAppearance(theme)

  root.classList.remove('light', 'dark')
  root.classList.add(appearance)
  // Tells the browser which built-in palette to use for form controls,
  // scrollbars and the like — Tailwind's `dark` class only reaches our own CSS.
  root.style.colorScheme = appearance
}

function resolveAppearance(theme: Theme): Appearance {
  if (theme !== 'system') return theme

  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

/**
 * The same resolution as `applyTheme`, hand-inlined as a string because it has
 * to run before React exists. Duplication is the point: this is the only code
 * in the app that is not allowed to wait for hydration.
 *
 * The theme list, the storage key and the fallback are interpolated rather than
 * retyped, so the script cannot drift from the module. Everything is wrapped in
 * `try/catch` — `localStorage` throws outright in some privacy modes, and a
 * throw here would take down the document before a single element renders.
 */
function themeScript(storageKey: string, defaultTheme: Theme) {
  const key = JSON.stringify(storageKey)
  const themes = JSON.stringify(THEMES)
  const fallback = JSON.stringify(defaultTheme)

  return `(function(){try{var s=${themes};var t=localStorage.getItem(${key});if(s.indexOf(t)<0){t=${fallback}}var r=t==='system'?(matchMedia('${DARK_QUERY}').matches?'dark':'light'):t;var e=document.documentElement;e.classList.add(r);e.style.colorScheme=r}catch(e){}})();`
}
