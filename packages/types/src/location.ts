/** One row in the flat, seeded Location vocabulary (CONTEXT.md, spec §8). */
export type Location = {
  /** Stable reference key stored by Postings; never a Convex `_id`. */
  slug: string
  nameHe: string
  nameEn: string
  /** Stable source identity from data.gov.il (`סמל_ישוב`). */
  govIlCode: number
  /** CBS transliteration retained for cross-language search. */
  searchAliases: string[]
  /** OSM node that supplied `nameEn`, when the overlay matched. */
  osmId?: number
}
