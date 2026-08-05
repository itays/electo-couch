import { v } from 'convex/values'

export const hostingPreferenceValidator = v.union(
  v.literal('anyone'),
  v.literal('women-only'),
  v.literal('men-only'),
)

export const postingStatusValidator = v.union(
  v.literal('active'),
  v.literal('paused'),
  v.literal('closed'),
  v.literal('removed'),
)

const sharedInputFields = {
  locationSlug: v.string(),
  whenNote: v.string(),
}

const offerFields = {
  sleeps: v.number(),
  petsAllowed: v.boolean(),
  smokingAllowed: v.boolean(),
  accessible: v.boolean(),
  hostingPreference: hostingPreferenceValidator,
}

const requestFields = {
  partySize: v.number(),
}

export const postingInputValidator = v.union(
  v.object({
    kind: v.literal('offer'),
    ...sharedInputFields,
    ...offerFields,
  }),
  v.object({
    kind: v.literal('request'),
    ...sharedInputFields,
    ...requestFields,
  }),
)

const persistedFields = {
  authorId: v.id('users'),
  ...sharedInputFields,
  status: postingStatusValidator,
}

export const postingDocumentValidator = v.union(
  v.object({
    kind: v.literal('offer'),
    ...persistedFields,
    ...offerFields,
  }),
  v.object({
    kind: v.literal('request'),
    ...persistedFields,
    ...requestFields,
  }),
)

export const postingResultValidator = v.union(
  v.object({
    _id: v.id('postings'),
    _creationTime: v.number(),
    kind: v.literal('offer'),
    ...persistedFields,
    ...offerFields,
  }),
  v.object({
    _id: v.id('postings'),
    _creationTime: v.number(),
    kind: v.literal('request'),
    ...persistedFields,
    ...requestFields,
  }),
)
