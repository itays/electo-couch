import { v } from 'convex/values'

import { query } from './_generated/server'
import { cityFields, neighborhoodFields } from './schema'

import type { City, Neighborhood } from '@electo-couch/types'
import type { Doc } from './_generated/dataModel'

/**
 * Read access to the seeded City → Neighborhood vocabulary (spec §8). The whole
 * vocabulary is ~12 cities and ~350 neighborhoods, so the browse filter and the
 * Post form can hold all of it — there is no pagination to design around.
 *
 * Both queries return the domain shape rather than the stored document: the
 * Convex `_id` is re-minted by every `seed:load`, and callers must key off the
 * stable `slug` instead.
 */

export const listCities = query({
  args: {},
  returns: v.array(v.object(cityFields)),
  handler: async (ctx) => {
    const cities = await ctx.db.query('cities').withIndex('by_slug').collect()
    return cities.map(toCity)
  },
})

export const listNeighborhoods = query({
  /** Omit `citySlug` for the whole vocabulary; pass it to scope to one city. */
  args: { citySlug: v.optional(v.string()) },
  returns: v.array(v.object(neighborhoodFields)),
  handler: async (ctx, { citySlug }) => {
    const neighborhoods =
      citySlug === undefined
        ? await ctx.db.query('neighborhoods').withIndex('by_slug').collect()
        : await ctx.db
            .query('neighborhoods')
            .withIndex('by_city', (q) => q.eq('citySlug', citySlug))
            .collect()

    return neighborhoods.map(toNeighborhood)
  },
})

const toCity = (doc: Doc<'cities'>): City => ({
  slug: doc.slug,
  nameHe: doc.nameHe,
  nameEn: doc.nameEn,
  osmRelationId: doc.osmRelationId,
})

const toNeighborhood = (doc: Doc<'neighborhoods'>): Neighborhood => ({
  slug: doc.slug,
  citySlug: doc.citySlug,
  nameHe: doc.nameHe,
  nameEn: doc.nameEn,
  osmType: doc.osmType,
  osmId: doc.osmId,
  wikidataQid: doc.wikidataQid,
  lat: doc.lat,
  lon: doc.lon,
})
