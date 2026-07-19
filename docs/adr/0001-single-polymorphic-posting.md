# One polymorphic Posting entity, not separate Listing and Request

The two-sided directory lets both sides post: a Host offers a place, a Guest requests one. We model both as a **single `Posting` entity with a `kind` discriminator (`offer | request`)** rather than two distinct entities (Listing + Request) or an offers-only V0.

**Why:** the two sides share most of their shape (author, one Neighborhood, free-text when-note, status, moderation surface) and the whole app is realtime over Convex, so one table means one feed, one detail screen, one card, one CRUD path, and Conversations/Reports that reference a single `postingId` instead of a polymorphic union at the edges — roughly half the build of two entities, which matters against a ~14-week deadline. The cost is that a few fields are kind-specific and validation branches on `kind`; we accept that. Guests were confirmed to want a *single* target Neighborhood, which removed the one place the two kinds' location semantics would have diverged.

## Considered options

- **Two entities (Listing + Request)** — honest per-side schemas and lifecycles, but double the build surface, and messaging/reporting still need a polymorphic reference anyway. Rejected on cost against the deadline.
- **Offers only, defer requests** — smallest surface, but narrows the locked "two-sided directory" framing and loses the guest-in-an-empty-neighborhood case. Rejected as a scope cut we didn't want to make.
