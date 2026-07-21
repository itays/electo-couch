import type { City, Neighborhood } from '@electo-couch/types'
import type { OverpassElement } from './overpass'

/**
 * The hand-curation OSM cannot supply, kept as data so re-running the pipeline
 * reproduces the same vocabulary rather than re-litigating the judgement calls.
 */
export type Curation = {
  /** Neighborhood slug → why it does not belong in the vocabulary. */
  exclude: Record<string, string>
  /** Rows OSM is missing, gap-filled by hand from Wikidata (CC0). */
  add: Neighborhood[]
}

export type Seed = {
  cities: City[]
  neighborhoods: Neighborhood[]
}

/**
 * Assembles the frozen seed: every launch-list city's OSM harvest, minus the
 * curated exclusions, plus the curated gap-fills.
 *
 * Output ordering is deterministic — cities in launch-list order, neighborhoods
 * by slug — so re-running the pipeline produces a reviewable diff rather than a
 * reshuffle.
 */
export function buildSeed(input: {
  cities: City[]
  elementsByCitySlug: Record<string, OverpassElement[]>
  curation: Curation
}): Seed {
  const { cities, elementsByCitySlug, curation } = input
  const knownCity = new Set(cities.map((city) => city.slug))

  for (const added of curation.add) {
    if (!knownCity.has(added.citySlug)) {
      throw new Error(
        `Curated addition ${added.slug} names city ${added.citySlug}, which is not on the launch list`,
      )
    }
  }

  const harvested = cities.flatMap((city) =>
    buildNeighborhoods(city, elementsByCitySlug[city.slug] ?? []),
  )

  const harvestedSlugs = new Set(harvested.map((n) => n.slug))
  for (const added of curation.add) {
    if (harvestedSlugs.has(added.slug)) {
      throw new Error(
        `Gap-fill ${added.slug} now exists in OSM too — drop it from the curation`,
      )
    }
  }

  for (const excluded of Object.keys(curation.exclude)) {
    if (!harvestedSlugs.has(excluded)) {
      throw new Error(
        `Exclusion ${excluded} matches nothing in OSM — it was renamed or removed upstream`,
      )
    }
  }

  const neighborhoods = [...harvested, ...curation.add]
    .filter((neighborhood) => !(neighborhood.slug in curation.exclude))
    .sort((a, b) => a.slug.localeCompare(b.slug))

  assertOneCityEach(neighborhoods)

  return { cities, neighborhoods }
}

/**
 * Overpass hands a city every element its boundary *overlaps*, so a
 * neighborhood sitting on a municipal line is harvested by both its
 * neighbours — Jaffa's Ajami arrives under Bat Yam as well as Tel Aviv-Yafo.
 * Which side owns it is local knowledge, not something the data settles, so the
 * build stops and asks rather than seeding the place twice.
 */
function assertOneCityEach(neighborhoods: Neighborhood[]): void {
  const claims = new Map<string, Neighborhood[]>()

  for (const neighborhood of neighborhoods) {
    if (neighborhood.osmId === undefined) continue
    const key = `${neighborhood.osmType} ${neighborhood.osmId}`
    claims.set(key, [...(claims.get(key) ?? []), neighborhood])
  }

  const contested = [...claims].filter(([, rows]) => rows.length > 1)
  if (contested.length === 0) return

  throw new Error(
    `${contested.length} OSM element(s) claimed by more than one city — exclude the wrong side in curation.json:\n${contested
      .map(
        ([key, rows]) =>
          `  ${key} (${rows[0]?.nameEn}): ${rows.map((r) => r.slug).join(', ')}`,
      )
      .join('\n')}`,
  )
}

/**
 * Turns the OSM `place` elements found inside a city into that city's slice of the
 * Neighborhood vocabulary. Pure — the network and the file writing live in
 * `overpass.ts` and `build.ts`.
 */
export function buildNeighborhoods(
  city: City,
  elements: OverpassElement[],
): Neighborhood[] {
  // Keyed by slug: OSM routinely carries the same area more than once — as a
  // `suburb` node and a `neighbourhood` node, or as both a node and a way — and
  // the vocabulary owes the filter one entry each.
  const bySlug = new Map<string, Neighborhood>()

  for (const element of elements) {
    // Both names or nothing: every screen renders one or the other, so a
    // half-named row would surface as a blank filter option in one language.
    const nameHe = element.tags['name:he']?.trim()
    const nameEn = element.tags['name:en']?.trim()
    if (!nameHe || !nameEn) continue

    const slug = `${city.slug}-${slugify(nameEn)}`
    if (bySlug.has(slug)) continue

    // Nodes carry their own position; `out center` reduces a way or relation
    // to one representative point.
    const point = element.center ?? { lat: element.lat, lon: element.lon }

    bySlug.set(slug, {
      slug,
      citySlug: city.slug,
      nameHe,
      nameEn,
      osmType: element.type,
      osmId: element.id,
      lat: point.lat,
      lon: point.lon,
    })
  }

  return [...bySlug.values()]
}

/**
 * English name → url-safe key. Apostrophes close up (`Sha'anan` → `shaanan`)
 * rather than becoming a separator, which is how these names are conventionally
 * romanised; everything else non-alphanumeric separates.
 */
function slugify(name: string): string {
  return name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['‘’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}
