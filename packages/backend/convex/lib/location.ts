import { v } from 'convex/values'

export const locationFields = {
  slug: v.string(),
  nameHe: v.string(),
  nameEn: v.string(),
  govIlCode: v.number(),
  searchAliases: v.array(v.string()),
  osmId: v.optional(v.number()),
}

export const locationValidator = v.object(locationFields)
