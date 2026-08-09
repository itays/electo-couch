import type { Location } from '@electo-couch/types'

export type GovIlLocality = {
  id: number
  hebrew: string
  english: string
}

export type OsmElement = {
  id: number
  tags: Record<string, string>
}

export type OsmNameOverlay = {
  nameHe: string
  nameEn: string
  osmId: number
}

const PLACE_RANK: Record<string, number> = {
  city: 0,
  town: 1,
  village: 2,
  isolated_dwelling: 3,
  hamlet: 4,
  locality: 5,
  suburb: 10,
  quarter: 11,
  neighbourhood: 12,
}

// CBS publishes this display name in its bilingual geographical-unit tables,
// while the API row itself leaves the English column blank.
const CURATED_ENGLISH_NAMES = new Map([[1347, 'Qasr A-Sir']])

export function compactOsmNames(
  localities: GovIlLocality[],
  elements: OsmElement[],
): OsmNameOverlay[] {
  const candidates = new Map<string, OsmElement[]>()

  for (const element of elements) {
    const nameHe = normalizedHebrew(element.tags['name:he'])
    const nameEn = element.tags['name:en']?.trim()
    if (!nameHe || !nameEn) continue

    candidates.set(nameHe, [...(candidates.get(nameHe) ?? []), element])
  }

  return localities.flatMap((locality) => {
    const matches = candidates.get(normalizedHebrew(locality.hebrew)) ?? []
    if (matches.length === 0) return []

    const [best] = matches.toSorted((left, right) => {
      const rankDifference = placeRank(left) - placeRank(right)
      if (rankDifference !== 0) return rankDifference

      const source = normalizedLatin(locality.english)
      const leftDistance = levenshtein(
        source,
        normalizedLatin(left.tags['name:en']),
      )
      const rightDistance = levenshtein(
        source,
        normalizedLatin(right.tags['name:en']),
      )

      return leftDistance - rightDistance || left.id - right.id
    })

    if (!best) return []
    const nameEn = best.tags['name:en']?.trim()
    if (!nameEn) return []

    return [
      {
        nameHe: locality.hebrew,
        nameEn,
        osmId: best.id,
      },
    ]
  })
}

export function buildLocations(
  localities: GovIlLocality[],
  overlays: OsmNameOverlay[],
  existingLocations: Location[] = [],
): Location[] {
  assertSource(localities)
  assertUnique(
    existingLocations.map((location) => String(location.govIlCode)),
    'existing govIlCode',
  )
  assertUnique(
    existingLocations.map((location) => location.slug),
    'existing slug',
  )

  const overlayByName = new Map(
    overlays.map((overlay) => [normalizedHebrew(overlay.nameHe), overlay]),
  )
  const existingSlugByGovIlCode = new Map(
    existingLocations.map((location) => [location.govIlCode, location.slug]),
  )
  const candidates = localities.map((locality) => {
    const overlay = overlayByName.get(normalizedHebrew(locality.hebrew))
    const transliteration = locality.english.trim()
    const nameEn =
      overlay?.nameEn.trim() ||
      CURATED_ENGLISH_NAMES.get(locality.id) ||
      titleCaseTransliteration(transliteration)

    if (!nameEn || !/[a-z]/i.test(nameEn)) {
      throw new Error(
        `Location ${locality.id} (${locality.hebrew}) has no English display name.`,
      )
    }

    return {
      locality,
      overlay,
      nameEn,
      baseSlug: slugify(nameEn),
    }
  })
  const slugCounts = new Map<string, number>()

  for (const candidate of candidates) {
    slugCounts.set(
      candidate.baseSlug,
      (slugCounts.get(candidate.baseSlug) ?? 0) + 1,
    )
  }
  const usedSlugs = new Set(existingLocations.map((location) => location.slug))

  const locations = candidates.map(
    ({ locality, overlay, nameEn, baseSlug }) => {
      const existingSlug = existingSlugByGovIlCode.get(locality.id)
      const slug =
        existingSlug ??
        mintSlug(
          baseSlug,
          locality.id,
          (slugCounts.get(baseSlug) ?? 0) > 1,
          usedSlugs,
        )

      usedSlugs.add(slug)

      return {
        slug,
        nameHe: locality.hebrew,
        nameEn,
        govIlCode: locality.id,
        searchAliases: locality.english.trim() ? [locality.english.trim()] : [],
        ...(overlay ? { osmId: overlay.osmId } : {}),
      }
    },
  )

  assertUnique(
    locations.map((location) => location.slug),
    'slug',
  )
  return locations.toSorted((left, right) =>
    left.slug.localeCompare(right.slug),
  )
}

function mintSlug(
  baseSlug: string,
  govIlCode: number,
  hasSourceCollision: boolean,
  usedSlugs: Set<string>,
): string {
  const candidate =
    hasSourceCollision || usedSlugs.has(baseSlug)
      ? `${baseSlug}-${govIlCode}`
      : baseSlug

  if (!usedSlugs.has(candidate)) return candidate

  for (let suffix = 2; ; suffix += 1) {
    const disambiguated = `${baseSlug}-${govIlCode}-${suffix}`
    if (!usedSlugs.has(disambiguated)) return disambiguated
  }
}

function assertSource(localities: GovIlLocality[]) {
  if (localities.length !== 1310) {
    throw new Error(
      `Expected 1310 gov.il Locations, received ${localities.length}.`,
    )
  }

  for (const locality of localities) {
    if (!Number.isSafeInteger(locality.id) || !locality.hebrew.trim()) {
      throw new Error(
        `Invalid gov.il Location row: ${JSON.stringify(locality)}`,
      )
    }
  }

  assertUnique(
    localities.map((locality) => String(locality.id)),
    'govIlCode',
  )
  assertUnique(
    localities.map((locality) => normalizedHebrew(locality.hebrew)),
    'Hebrew name',
  )
}

function assertUnique(values: string[], label: string) {
  const seen = new Set<string>()
  const duplicates = new Set<string>()

  for (const value of values) {
    if (seen.has(value)) duplicates.add(value)
    seen.add(value)
  }

  if (duplicates.size > 0) {
    throw new Error(
      `Duplicate ${label}(s): ${[...duplicates].toSorted().join(', ')}`,
    )
  }
}

function placeRank(element: OsmElement): number {
  return PLACE_RANK[element.tags.place ?? ''] ?? 9
}

function normalizedHebrew(value = ''): string {
  return value
    .normalize('NFKC')
    .replace(/[־–—]/g, '-')
    .replace(/[׳’]/g, "'")
    .replace(/[\u200e\u200f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function normalizedLatin(value = ''): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
}

function titleCaseTransliteration(value: string): string {
  return value
    .toLocaleLowerCase('en')
    .replace(
      /(^|[\s-])([a-z])/g,
      (_match, separator: string, letter: string) =>
        `${separator}${letter.toUpperCase()}`,
    )
}

function slugify(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['‘’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function levenshtein(left: string, right: string): number {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index)

  for (let leftIndex = 1; leftIndex <= left.length; leftIndex += 1) {
    let diagonal = previous[0] ?? 0
    previous[0] = leftIndex

    for (let rightIndex = 1; rightIndex <= right.length; rightIndex += 1) {
      const above = previous[rightIndex] ?? rightIndex
      const current = previous[rightIndex] ?? rightIndex
      const before = previous[rightIndex - 1] ?? rightIndex - 1
      previous[rightIndex] = Math.min(
        current + 1,
        before + 1,
        diagonal + (left[leftIndex - 1] === right[rightIndex - 1] ? 0 : 1),
      )
      diagonal = above
    }
  }

  return previous[right.length] ?? 0
}
