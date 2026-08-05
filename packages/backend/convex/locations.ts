import { v } from 'convex/values'

import { query } from './_generated/server'
import { locationFields } from './lib/location'

/**
 * The complete flat Location vocabulary for the Post form and Browse filter.
 * `_id` is deliberately omitted: Postings reference the stable `slug`.
 */
export const list = query({
  args: {},
  returns: v.array(v.object(locationFields)),
  handler: async (ctx) => {
    const locations = await ctx.db
      .query('locations')
      .withIndex('by_name_en')
      .collect()

    return locations.map(
      ({ slug, nameHe, nameEn, govIlCode, searchAliases, osmId }) => ({
        slug,
        nameHe,
        nameEn,
        govIlCode,
        searchAliases,
        osmId,
      }),
    )
  },
})
