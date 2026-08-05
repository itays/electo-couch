import { defineSchema, defineTable } from 'convex/server'
import { v } from 'convex/values'

import { languageValidator } from './lib/language'
import { locationFields } from './lib/location'
import { postingDocumentValidator } from './lib/posting'

/**
 * The V0 domain model is spec §4 (User, Profile, Posting, Location,
 * Conversation, Message, Report). Tables land with the tickets that own them.
 *
 * When adding tables: shard writes and aggregate at read time — Convex is OCC,
 * and a hot document is the failure mode that bites on election night.
 *
 * The flat `Location` vocabulary (spec §8) uses the gov.il locality list — see
 * `docs/adr/0005-single-tier-location-vocabulary.md`. The previous `cities` /
 * `neighborhoods` model was retired before this runtime table landed.
 */
export default defineSchema({
  /**
   * A User (CONTEXT.md) — but only the half of it we own.
   *
   * Identity (name, email, photo) and the trust floor (`phoneNumber`,
   * `phoneNumberVerified`) live in the Better Auth component, which owns those
   * columns (spec §5). Deliberately not mirrored here: a copy of
   * `phoneNumberVerified` would be a second source of truth for the tier gate,
   * and a copy of `phoneNumber` would be a second place the privacy posture
   * (spec §11: never reachable from a public query) could leak from.
   *
   * What is left is the state Better Auth has no opinion about.
   */
  users: defineTable({
    /** The Better Auth user `_id` — the join key to everything above. */
    authId: v.string(),

    /** Spec §12. A `banned` User is rejected at sign-in and cannot message. */
    status: v.union(v.literal('active'), v.literal('banned')),
    bannedAt: v.optional(v.number()),

    /** The single global email toggle (spec §10), default on. */
    emailNotificationsEnabled: v.boolean(),

    /** Email-channel locale — see `lib/language.ts` for why it is stored. */
    language: languageValidator,

    /**
     * Un-bundled consent (spec §11). Both absent until the consent step
     * completes, which is what onboarding keys on: a session without a
     * `consentedAt` has not finished, and reaches nothing but the consent
     * screen.
     */
    consentedAt: v.optional(v.number()),
    consentPolicyVersion: v.optional(v.string()),
  }).index('by_auth_id', ['authId']),

  /**
   * A Profile (CONTEXT.md) — the User's public presentation, one per User.
   *
   * Split from `users` because this is the half other people see: a query
   * serving a Posting or a Conversation can hand back a whole Profile document
   * without ever reading the row that holds ban state.
   */
  profiles: defineTable({
    userId: v.id('users'),
    displayName: v.string(),
    photoUrl: v.optional(v.string()),
    /** **תיאור קצר** — nobody is writing a biography. Empty until they fill it. */
    bio: v.string(),
    /**
     * Their home Location — a `slug` from the seeded vocabulary, not an `_id`
     * (ADR-0004). Optional; write paths must check it against `locations`.
     */
    homeLocationSlug: v.optional(v.string()),
  }).index('by_user_id', ['userId']),

  locations: defineTable(locationFields)
    .index('by_slug', ['slug'])
    .index('by_gov_il_code', ['govIlCode'])
    .index('by_name_en', ['nameEn']),

  postings: defineTable(postingDocumentValidator)
    .index('by_author', ['authorId'])
    .index('by_status_and_kind', ['status', 'kind'])
    .index('by_status_and_location', ['status', 'locationSlug']),
})
