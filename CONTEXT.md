# electo-couch

A free, CouchSurfing-style web app connecting Israelis flying in for the **27 Oct 2026** election with locals offering a place to crash. This glossary is the project's ubiquitous language — use these terms exactly, in code, issues, and UI copy.

## Language

Every term carries its Hebrew counterpart. Hebrew is a UI language, not a code language: identifiers, schema fields and status values stay English (`offer`, `banned`, `phoneVerified`), and the Hebrew term governs anything a visitor reads. Where a Hebrew word carries a classified-ads or commercial ring it is avoided for the same reason its English twin is — the app introduces people and never takes money, and the vocabulary should not imply otherwise.

Hebrew nouns are gendered and the app does not know its reader's gender. Prefer the plural register the catalogs already use (`מתחברים`, `מעיינים`) over addressing one person in the masculine. Role terms below are given in the masculine singular because that is their dictionary form, not because copy should be written that way.

### People

**User**:
An account, established through social login (Facebook / Google / LinkedIn). Holds trust-floor state — whether the person is phone-verified, and their server-side phone number — and a `status` (`active` | `banned`, with `bannedAt`); a `banned` User is rejected at sign-in and cannot message (see **Ban**). A User is neither a "host" nor a "guest" as a fixed role; those describe only which side of a Posting they are on at a given moment.
_Hebrew_: **משתמש**.
_Avoid_: Account, member, host (as an account type), guest (as an account type).

**Profile**:
A User's public presentation — display name, photo, short bio, home city. One per User. This is what other people see on a Posting or in a Conversation.
_Hebrew_: **פרופיל**. The bio itself is **תיאור קצר**, not "ביוגרפיה" — nobody is writing a biography.
_Avoid_: Account, bio, user details.

**Host**:
The role a User plays when their Posting is an **offer**. Not a property of the account — the same User can host and guest at different times.
_Hebrew_: **מארח**.

**Guest**:
The role a User plays when their Posting is a **request**, or when they reach out about someone's offer. Not a property of the account.
_Hebrew_: **אורח**.

**Phone-verified**:
The state of a User who has completed Twilio SMS verification. Required to create a Posting or send a Message; not required to browse.
_Hebrew_: **מאומת טלפונית**; the act is **אימות טלפוני**.

### The directory

**Directory**:
The single browsable feed of Postings, filtered by kind and by Location. Reachable only behind sign-in.
_Hebrew_: **מדריך**.
_Avoid_: Feed, board, listings. In Hebrew especially, avoid **לוח** — "לוח מודעות" is the classified-ads board, exactly the commercial reading "directory" was chosen to escape.

**Posting**:
A single entry in the two-sided directory, authored by one User. Its **kind** is either `offer` (a place to crash) or `request` (someone looking for one). Both kinds share the same shape and live in one browsable feed, filtered by kind.
_Hebrew_: **פרסום**. Avoid **מודעה**: it is the natural Hebrew for a classified ad, which is the connotation "Posting" exists to avoid, and it sits one letter from **הודעה** (Message) — two central entities that should not be near-homographs. Where **פרסום** reads awkwardly as a noun, rewrite around the verb (`לפני שמפרסמים`) rather than reaching for **מודעה**.
_Avoid_: Listing, ad, post (as separate concepts). "Listing" and "request" as *distinct entities* — there is one Posting entity.

**Offer**:
A Posting whose kind is `offer` — a Host advertising a place to crash.
_Hebrew_: **הצעה**.
_Avoid_: Listing.

**Request**:
A Posting whose kind is `request` — a Guest asking for a place to crash.
_Hebrew_: **בקשה**.
_Avoid_: Wanted ad.

**Location**:
One entry in the controlled, seeded vocabulary of Israeli localities — the single place a Posting is tied to, where an offer *is* or where a request *wants* to be. The vocabulary is the full data.gov.il locality list (all 1310 rows, keyed on `סמל_ישוב`), each entry carrying our own stable slug and Hebrew + English display names. It is deliberately **flat**: there is no city/neighborhood hierarchy, because a guest is constrained to the locality they are registered to vote in, and that is the granularity the product matches on. Guests filter the directory by Location, selecting one or more.

A Location is a *row in that vocabulary* — not an address, not a coordinate, not an area or region. There is no street address anywhere in the product, and no map.
_Hebrew_: **יישוב** — the registry's own word for the thing, and the one the vocabulary is keyed on (`סמל_ישוב`). These are the seeded display names, so the Hebrew here is data, not just copy. Avoid **שכונה** and **עיר**: the vocabulary is flat and has neither tier.
_Avoid_: Neighborhood, city, area, address, region.

**When-note**:
A Posting's free-text description of *when* — e.g. "can host Oct 26–29, flexible". Deliberately unstructured: the app is an introducer, not a booking engine, so there are no structured dates and no date filtering.
_Hebrew_: **הערת זמן**. Avoid **זמינות** and **תאריכים** — both promise the structured calendar the app deliberately does not have.
_Avoid_: Availability window, dates, check-in/check-out.

**Posting status**:
Where a Posting is in its life: `active` (visible in browse), `paused` (temporarily hidden by its author, restorable), `closed` (the author is done — host filled the couch, guest found a place), or `removed` (taken down by the operator as a moderation action — distinct from `closed` so operator takedowns are auditably separate from an author finishing up). Postings are published directly; there is no draft state.
_Hebrew_: **סטטוס פרסום** — `active` **פעיל**, `paused` **מושהה**, `closed` **סגור**, `removed` **הוסר**.

### Contact & safety

**Conversation**:
A message thread anchored to the Posting it is about, between that Posting's author and the User who reached out. Two people discussing two different Postings have two Conversations. Closing a Posting does not affect its Conversations.
_Hebrew_: **שיחה**. Avoid **צ'אט**.
_Avoid_: Chat, thread (informally), inbox.

**Message**:
A single entry in a Conversation — a sender, body text, and timestamp. Sending one requires the sender to be phone-verified.
_Hebrew_: **הודעה** — see the warning under **Posting** about **מודעה**.

**Report**:
A safety flag raised to the operator about a User, carrying an optional **anchor** (the Posting, Message, or Conversation that prompted it), a reason category, and free-text detail. Reviewed by the solo operator. A Report has a `status` (`open` | `closed`); on close the operator records a `resolution` (`actioned` | `dismissed` | `duplicate`) and `resolvedAt`. There is no `reviewing` state — the operator works solo. Filing a Report offers, but does not force, a Block (opt-in, defaulted off).
_Hebrew_: **דיווח**. Avoid **תלונה** — a complaint is about service; a report is about safety.
_Avoid_: Flag, complaint.

**Block**:
A user-to-user action, with no operator involved: the blocker and the blocked User can no longer message each other and drop out of each other's browse and threads. Independent of Report.
_Hebrew_: **חסימה**.
_Avoid_: Mute, ban (a ban is an operator action; a block is not).

**Ban**:
An operator action that removes a User from the platform: sets `User.status = banned` (+ `bannedAt`), rejects future sign-in, blocks messaging, and cascades to set all of that User's Postings to `removed`. Distinct from Block (user-to-user) — a ban is operator-to-user and account-wide.
_Hebrew_: **הרחקה**, kept distinct from **חסימה** (Block) the same way the English pair is. Avoid **השעיה**, which implies it is temporary.
_Avoid_: Block, suspend, deactivate.

**ModerationAction**:
An append-only record of a single operator action (remove Posting, ban User), capturing the actor, action type, target (User or Posting), timestamp, an optional link to the Report that prompted it, and an optional reason. The durable audit trail for moderation: it handles proactive actions with no originating Report and one Report that leads to several actions. Lives only for the event — purged with everything else post-election.
_Hebrew_: **פעולת מודרציה** — operator-facing only; this term should never surface in visitor-facing copy.
_Avoid_: Audit log, event (generic).

### Access

**Access tier**:
How much of the app a visitor can reach, in three levels:
- **Anonymous** — only the public landing page (concept, sign-in call to action, terms/privacy). No real user data.
- **Authenticated** — a social-logged-in User who is not yet phone-verified. Can browse the full directory; cannot post or message.
- **Verified** — a phone-verified User. Can create Postings and send Messages.

_Hebrew_: **רמת גישה** — **אנונימי**, **מחובר**, **מאומת**. These are internal labels; no screen asks a visitor to reason about which tier they are in.
