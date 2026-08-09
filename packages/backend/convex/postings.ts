import { ConvexError } from 'convex/values'

import { authComponent } from './auth'
import { mutation } from './_generated/server'
import { accessTierOf } from './lib/access'
import { postingInputValidator, postingResultValidator } from './lib/posting'

/**
 * Publishes one polymorphic Posting directly into the Directory.
 *
 * There is no draft path: a successful insert is always `active`. The server
 * re-checks both the Verified tier and the Location vocabulary because a form
 * constraint is guidance for a visitor, not a data-integrity boundary.
 */
export const create = mutation({
  args: { posting: postingInputValidator },
  returns: postingResultValidator,
  handler: async (ctx, { posting }) => {
    const authUser = await authComponent.getAuthUser(ctx)
    const user = await ctx.db
      .query('users')
      .withIndex('by_auth_id', (q) => q.eq('authId', authUser._id))
      .unique()

    if (!user) {
      throw new ConvexError(
        'Signed in, but no User row exists for the session.',
      )
    }

    if (accessTierOf(authUser, user) !== 'verified') {
      throw new ConvexError('Confirm a phone number before publishing.')
    }

    const location = await ctx.db
      .query('locations')
      .withIndex('by_slug', (q) => q.eq('slug', posting.locationSlug))
      .unique()

    if (!location) {
      throw new ConvexError('Choose a Location from the provided list.')
    }

    const whenNote = posting.whenNote.trim()
    if (!whenNote) {
      throw new ConvexError('Say when the stay is possible.')
    }

    const count = posting.kind === 'offer' ? posting.sleeps : posting.partySize
    if (!Number.isSafeInteger(count) || count < 1) {
      throw new ConvexError('The number of people must be a positive integer.')
    }

    const postingId = await ctx.db.insert('postings', {
      ...posting,
      authorId: user._id,
      whenNote,
      status: 'active',
    })
    const created = await ctx.db.get(postingId)

    if (!created) {
      throw new ConvexError('The Posting could not be read after publishing.')
    }

    return created
  },
})
