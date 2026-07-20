# electo-couch

A free, CouchSurfing-style web app connecting Israelis flying in for the **27 Oct 2026** election with locals offering a place to crash. This glossary is the project's ubiquitous language — use these terms exactly, in code, issues, and UI copy.

## Language

### People

**User**:
An account, established through social login (Facebook / Google / LinkedIn). Holds trust-floor state — whether the person is phone-verified, and their server-side phone number — and a `status` (`active` | `banned`, with `bannedAt`); a `banned` User is rejected at sign-in and cannot message (see **Ban**). A User is neither a "host" nor a "guest" as a fixed role; those describe only which side of a Posting they are on at a given moment.
_Avoid_: Account, member, host (as an account type), guest (as an account type).

**Profile**:
A User's public presentation — display name, photo, short bio, home city. One per User. This is what other people see on a Posting or in a Conversation.
_Avoid_: Account, bio, user details.

**Host**:
The role a User plays when their Posting is an **offer**. Not a property of the account — the same User can host and guest at different times.

**Guest**:
The role a User plays when their Posting is a **request**, or when they reach out about someone's offer. Not a property of the account.

**Phone-verified**:
The state of a User who has completed Twilio SMS verification. Required to create a Posting or send a Message; not required to browse.

### The directory

**Posting**:
A single entry in the two-sided directory, authored by one User. Its **kind** is either `offer` (a place to crash) or `request` (someone looking for one). Both kinds share the same shape and live in one browsable feed, filtered by kind.
_Avoid_: Listing, ad, post (as separate concepts). "Listing" and "request" as *distinct entities* — there is one Posting entity.

**Offer**:
A Posting whose kind is `offer` — a Host advertising a place to crash.
_Avoid_: Listing.

**Request**:
A Posting whose kind is `request` — a Guest asking for a place to crash.
_Avoid_: Wanted ad.

**Neighborhood**:
The single location a Posting is tied to — where an offer *is*, or where a request *wants* to be. Drawn from a controlled, seeded vocabulary of `City → Neighborhood` entries, each with a stable id and Hebrew + English display names. Guests filter the directory by Neighborhood.
_Avoid_: Area, location, address (there is no street address — location is neighborhood-level only).

**When-note**:
A Posting's free-text description of *when* — e.g. "can host Oct 26–29, flexible". Deliberately unstructured: the app is an introducer, not a booking engine, so there are no structured dates and no date filtering.
_Avoid_: Availability window, dates, check-in/check-out.

**Posting status**:
Where a Posting is in its life: `active` (visible in browse), `paused` (temporarily hidden by its author, restorable), `closed` (the author is done — host filled the couch, guest found a place), or `removed` (taken down by the operator as a moderation action — distinct from `closed` so operator takedowns are auditably separate from an author finishing up). Postings are published directly; there is no draft state.

### Contact & safety

**Conversation**:
A message thread anchored to the Posting it is about, between that Posting's author and the User who reached out. Two people discussing two different Postings have two Conversations. Closing a Posting does not affect its Conversations.
_Avoid_: Chat, thread (informally), inbox.

**Message**:
A single entry in a Conversation — a sender, body text, and timestamp. Sending one requires the sender to be phone-verified.

**Report**:
A safety flag raised to the operator about a User, carrying an optional **anchor** (the Posting, Message, or Conversation that prompted it), a reason category, and free-text detail. Reviewed by the solo operator. A Report has a `status` (`open` | `closed`); on close the operator records a `resolution` (`actioned` | `dismissed` | `duplicate`) and `resolvedAt`. There is no `reviewing` state — the operator works solo. Filing a Report offers, but does not force, a Block (opt-in, defaulted off).
_Avoid_: Flag, complaint.

**Block**:
A user-to-user action, with no operator involved: the blocker and the blocked User can no longer message each other and drop out of each other's browse and threads. Independent of Report.
_Avoid_: Mute, ban (a ban is an operator action; a block is not).

**Ban**:
An operator action that removes a User from the platform: sets `User.status = banned` (+ `bannedAt`), rejects future sign-in, blocks messaging, and cascades to set all of that User's Postings to `removed`. Distinct from Block (user-to-user) — a ban is operator-to-user and account-wide.
_Avoid_: Block, suspend, deactivate.

**ModerationAction**:
An append-only record of a single operator action (remove Posting, ban User), capturing the actor, action type, target (User or Posting), timestamp, an optional link to the Report that prompted it, and an optional reason. The durable audit trail for moderation: it handles proactive actions with no originating Report and one Report that leads to several actions. Lives only for the event — purged with everything else post-election.
_Avoid_: Audit log, event (generic).

### Access

**Access tier**:
How much of the app a visitor can reach, in three levels:
- **Anonymous** — only the public landing page (concept, sign-in call to action, terms/privacy). No real user data.
- **Authenticated** — a social-logged-in User who is not yet phone-verified. Can browse the full directory; cannot post or message.
- **Verified** — a phone-verified User. Can create Postings and send Messages.
