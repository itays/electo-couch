/**
 * The controlled City → Neighborhood vocabulary a Posting is tied to (spec §8,
 * shape in §4). Seeded once from OpenStreetMap at build time and frozen into
 * `data/neighborhoods/` — never fetched at runtime.
 *
 * `slug` is our own stable primary key, so it is what a Posting stores and what
 * survives a re-seed; the OSM/Wikidata ids ride along as provenance only. The
 * Convex validators in `packages/backend/convex/schema.ts` mirror these types,
 * and the frozen seed files are `convex import`-ready against them.
 */

/** A municipality on the launch list. Hand-curated, not derived. */
export type City = {
  /** Stable primary key, e.g. `tel-aviv-yafo`. */
  slug: string
  nameHe: string
  nameEn: string
  /** Provenance: the OSM relation whose area the neighborhoods were pulled from. */
  osmRelationId?: number
}

/** A neighborhood within a City — the single location a Posting carries. */
export type Neighborhood = {
  /** Stable primary key, city-prefixed so it is unique across cities. */
  slug: string
  /** → `City.slug`. A natural key, so re-seeding never breaks a Posting. */
  citySlug: string
  nameHe: string
  nameEn: string
  /**
   * Provenance: the OSM element this row came from. The type is part of the
   * identity — OSM numbers nodes, ways and relations independently, so an id
   * alone is ambiguous, and Israeli neighborhoods are mapped as all three.
   */
  osmType?: 'node' | 'way' | 'relation'
  osmId?: number
  /** Provenance: set on rows gap-filled from Wikidata instead of OSM. */
  wikidataQid?: string
  lat?: number
  lon?: number
}

/**
 * Ships wherever the vocabulary is shown (browse filter, Post form). ODbL
 * obliges attribution on the OSM-derived rows; the Wikidata rows are CC0 and
 * carry no obligation, but are credited anyway.
 */
export const LOCATION_DATA_ATTRIBUTION =
  'Neighborhood data © OpenStreetMap contributors, ODbL. Gap-filled entries from Wikidata (CC0).'
