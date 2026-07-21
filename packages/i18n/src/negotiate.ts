import { FALLBACK_LOCALE, type Locale, isLocale } from './locale'

/**
 * Legacy ISO 639-1 codes that still show up in the wild. Java — and therefore a
 * long tail of Android browsers — sends Hebrew as `iw`, the code ISO retired in
 * 1989. Without this those visitors would silently get English.
 */
const LEGACY_LANGUAGE_CODES: Record<string, Locale> = { iw: 'he' }

type Candidate = { locale: Locale; quality: number; order: number }

/**
 * Picks the best locale the browser asked for, per RFC 9110 §12.5.4.
 *
 * Only the primary subtag matters — we ship one Hebrew and one English, so
 * `he-IL` and `he` are the same offer. Sorting is by quality, then by header
 * order, which is how a client expresses preference among equal-q entries.
 *
 * This is the *auto-detect* half of spec §9; the cookie that overrides it is
 * applied in `resolveLocale`.
 */
export function negotiateLocale(
  acceptLanguage: string | undefined | null,
): Locale {
  if (!acceptLanguage) return FALLBACK_LOCALE

  const candidates: Array<Candidate> = []

  acceptLanguage.split(',').forEach((entry, order) => {
    const [rawTag, ...params] = entry.trim().split(';')
    const primarySubtag = (rawTag ?? '').trim().toLowerCase().split('-')[0]
    if (!primarySubtag) return

    const locale = LEGACY_LANGUAGE_CODES[primarySubtag] ?? primarySubtag
    if (!isLocale(locale)) return

    const quality = parseQuality(params)
    // `q=0` is an explicit refusal of that language, not a weak preference.
    if (quality <= 0) return

    candidates.push({ locale, quality, order })
  })

  const best = candidates.sort(
    (a, b) => b.quality - a.quality || a.order - b.order,
  )[0]

  return best?.locale ?? FALLBACK_LOCALE
}

function parseQuality(params: Array<string>): number {
  const qParam = params
    .map((param) => param.trim().toLowerCase())
    .find((param) => param.startsWith('q='))

  if (!qParam) return 1

  const quality = Number.parseFloat(qParam.slice('q='.length))

  // A malformed q makes the whole entry untrustworthy — drop it rather than
  // guess, and let a well-formed entry (or the fallback) win.
  return Number.isNaN(quality) ? 0 : quality
}
