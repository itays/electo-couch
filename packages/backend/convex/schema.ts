import { defineSchema } from 'convex/server'

/**
 * The V0 domain model is spec §4 (User, Profile, Posting, Location,
 * Conversation, Message, Report). Tables land with the tickets that own them.
 *
 * When adding tables: shard writes and aggregate at read time — Convex is OCC,
 * and a hot document is the failure mode that bites on election night.
 *
 * The `Location` vocabulary (spec §8) is owned by ITA-21, which is being
 * rebuilt against the flat gov.il locality list — see
 * `docs/adr/0005-single-tier-location-vocabulary.md`. The previous
 * `cities` / `neighborhoods` tables went with the two-tier model.
 */
export default defineSchema({})
