import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

/**
 * The V0 domain model is spec §4 (User, Profile, Posting, Conversation,
 * Message, City, Neighborhood, Report). Tables land with the tickets that own
 * them.
 *
 * When adding tables: shard writes and aggregate at read time — Convex is OCC,
 * and a hot document is the failure mode that bites on election night.
 */

/**
 * The controlled City → Neighborhood vocabulary (spec §8), seeded from the
 * frozen files in `data/neighborhoods/` by `bun run seed:load`. Both tables are
 * read-only at runtime — nothing in the app writes them.
 *
 * The field lists are exported because they are what makes those files
 * `convex import`-able: they mirror `City` / `Neighborhood` in
 * `@electo-couch/types` exactly. `slug` is the stable primary key a Posting
 * stores; the Convex `_id` churns on every re-import and must never be
 * referenced.
 */
export const cityFields = {
  slug: v.string(),
  nameHe: v.string(),
  nameEn: v.string(),
  osmRelationId: v.optional(v.number()),
}

export const neighborhoodFields = {
  slug: v.string(),
  citySlug: v.string(),
  nameHe: v.string(),
  nameEn: v.string(),
  osmType: v.optional(
    v.union(v.literal('node'), v.literal('way'), v.literal('relation')),
  ),
  osmId: v.optional(v.number()),
  wikidataQid: v.optional(v.string()),
  lat: v.optional(v.number()),
  lon: v.optional(v.number()),
}

export default defineSchema({
  cities: defineTable(cityFields).index('by_slug', ['slug']),

  neighborhoods: defineTable(neighborhoodFields)
    .index('by_slug', ['slug'])
    // Compound so a city's neighborhoods come back already in slug order —
    // the browse filter reads exactly this way.
    .index('by_city', ['citySlug', 'slug']),
})
