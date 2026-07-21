import { defineSchema } from 'convex/server'

/**
 * The V0 domain model is spec §4 (User, Profile, Posting, Conversation,
 * Message, City, Neighborhood, Report). Tables land with the tickets that own
 * them; the schema starts empty so the walking skeleton deploys with no data
 * commitments baked in.
 *
 * When adding tables: shard writes and aggregate at read time — Convex is OCC,
 * and a hot document is the failure mode that bites on election night.
 */
export default defineSchema({})
