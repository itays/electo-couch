# electo-couch V0 — build-ready spec

**Status:** build-ready. Assembled from wayfinder map [ITA-6](https://linear.app/itaysidis/issue/ITA-6) and its resolved decision tickets ([ITA-7](https://linear.app/itaysidis/issue/ITA-7)–[ITA-18](https://linear.app/itaysidis/issue/ITA-18)). This is the destination artifact: a builder can start from it. Building the app is a separate effort.
**Date assembled:** 2026-07-20
**Hard deadline:** the app must be live and populated well before **election day, 27 Oct 2026** (~14 weeks out).

> This spec **synthesizes** decisions; it does not re-argue them. Each decision links to the ticket and research doc that holds the full reasoning. If a builder wants the "why," follow the link. Nothing here is up for relitigation without reopening the map's destination.

---

## 1. What we're building

A free, CouchSurfing-style **web** app connecting Israelis flying in for the 27 Oct 2026 Knesset election with locals offering a place to crash. A **two-sided directory**: hosts post offers, guests post requests, either side initiates contact. The platform is an **introducer, not a guarantor** — it makes matches possible, it does not vouch for safety, and users accept that risk via a clear disclaimer.

### Locked framing (do not relitigate — decided while charting)

- **Free / altruistic.** No in-app payments, ever. No paid marketplace.
- **Two-sided directory.** Hosts and guests both post; either side can reach out.
- **Introducer, not guarantor.** Users assess their own matches; the platform disclaims responsibility.
- **Vote-choice-blind.** No political content, targeting, or party affiliation anywhere on-platform. Matching never conditions on how or whether anyone votes. This is what keeps the product clear of election-bribery law — see §11.
- **Trust floor.** Real profiles (photo + bio), in-app messaging, report/block, **social login only** (Facebook / Google / LinkedIn — no email/password) **+ Twilio SMS phone verification**. Phone numbers are collected, kept server-side (never shown publicly), and deleted post-election.
- **Locality-level location.** One **Location** per Posting, drawn from a seeded vocabulary of Israeli localities; no building number, no map integration. Guests filter Browse by Location (multi-select).
- **Responsive web only** for V0. React Native is a later effort.
- **i18n is a V0 requirement**, not a fast-follow — Hebrew + English with a user-facing switcher and full RTL support.

### In scope for V0

Everything in §3–§12: the three-tier access model, the domain model, the core screens/flows, auth, i18n/RTL, email notifications, the seeded location vocabulary, the legal/privacy guardrails, and the minimal moderation/admin surface.

### Out of scope for V0 (ruled out — will not graduate)

- **In-app payments / paid marketplace** — decided free/altruistic.
- **Native mobile** — web only; React Native is a later effort (the monorepo leaves room for it — see §7).
- **Reputation / review system** — no time to accrue history before a one-time event.
- **Exact-location maps** — locality-level only, for host privacy.
- **Neighborhood-level granularity** — collapsed out by [ITA-39](https://linear.app/itaysidis/issue/ITA-39); one flat Location tier.
- **Distance-radius / "nearby" Location search** — needs per-locality lat/lon plus new UI; ruled out on scope.
- **Go-to-market / supply-seeding** — getting hosts and guests onto the app is growth, a separate effort.
- **Structured availability dates / date filtering** — deliberately a free-text when-note (see [ADR-0002](../adr/0002-structured-location-freetext-time.md)).
- **SMS notifications, web push, in-app digests** — email is the only out-of-app channel (see §10).

---

## 2. Tech stack (all decided)

| Layer | Choice | Ticket / doc |
|---|---|---|
| Monorepo | **Turborepo** (Bun workspaces) | map Notes; layout firmed in §7 |
| Web app | **TanStack Start** (SSR) | map Notes |
| Frontend hosting | **Cloudflare Workers** (Tel Aviv edge PoP, official TanStack partner, real free tier) | [ITA-10](https://linear.app/itaysidis/issue/ITA-10) · [hosting research](../research/2026-07-18-hosting-cloudflare-vs-flyio-and-convex-scaling.md) |
| Backend + realtime DB | **Convex** — the backend, no separate API/NestJS service. **EU West (Ireland) region, chosen at project creation (immutable later).** | map Notes · [ITA-8](https://linear.app/itaysidis/issue/ITA-8) · [ITA-10](https://linear.app/itaysidis/issue/ITA-10) |
| Convex plan | **Professional** ($25/dev/mo, S256 → 10k concurrent sessions, 25M calls) — budgeted for the election-day spike | [hosting research](../research/2026-07-18-hosting-cloudflare-vs-flyio-and-convex-scaling.md) |
| Auth | **Better Auth** (native FB+Google+LinkedIn, BYO-Twilio phone OTP, official Convex integration, no per-MAU billing) | [ITA-9](https://linear.app/itaysidis/issue/ITA-9) · [auth research](../research/auth-provider-comparison.md) |
| SMS (OTP only) | **Twilio** | map Notes |
| Transactional email | **Resend** via the official `@convex-dev/resend` Convex component. Free tier for build; **budget Resend Pro ($20/mo) for the peak** (the 100-emails/day free cap binds). | [ITA-13](https://linear.app/itaysidis/issue/ITA-13) |
| UI system | **shadcn/ui + Tailwind CSS** (owned-in-repo components). Visual design not yet done — handoff prompt prepared (§13). | [ITA-12](https://linear.app/itaysidis/issue/ITA-12) · [ITA-14](https://linear.app/itaysidis/issue/ITA-14) |
| i18n | **i18next / react-i18next**, per-locale JSON | [ITA-12](https://linear.app/itaysidis/issue/ITA-12) |

**Architecture note:** Convex *is* the backend. There is no separate API service. This preserves end-to-end realtime — Convex reactivity is what makes new postings appear instantly in Browse. Design data models to avoid hot documents (shard writes, aggregate at read-time) per Convex's OCC guidance; keep Convex aggregates sharded.

---

## 3. Access model (three tiers)

From [ADR-0003](../adr/0003-three-tier-access-model.md). Access is gated in three levels; verification is **lazy** (§6).

| Tier | Who | Can |
|---|---|---|
| **Anonymous** | Not signed in | See only the public landing page (concept, sign-in CTA, terms/privacy). No real user data. |
| **Authenticated** | Social-logged-in, not yet phone-verified | Browse the full directory. **Cannot** post or message. |
| **Verified** | Phone-verified (Twilio OTP) | Create Postings and send Messages. |

- Browse is gated behind sign-in primarily for **host privacy** (real photos/bios/locations must not be publicly crawlable/indexable) and to raise the sybil floor. The landing page stays anonymous as the growth/conversion surface.
- Participation (post/message) is gated behind **phone verification** — the hard sybil-resistance layer — while looking stays low-friction.
- **Non-goal:** the sign-in wall is not a DDoS defense. Volumetric attacks are handled by Cloudflare (WAF, rate-limiting, bot management) in front of the Workers app.

---

## 4. Domain model

Ubiquitous language is defined in [`CONTEXT.md`](../../CONTEXT.md); model decisions in [ADR-0001](../adr/0001-single-polymorphic-posting.md)–[ADR-0003](../adr/0003-three-tier-access-model.md). Use these exact terms in code, UI copy, and issues. Resolved in [ITA-11](https://linear.app/itaysidis/issue/ITA-11) and [ITA-18](https://linear.app/itaysidis/issue/ITA-18).

### Entities and key fields

Field lists below are the V0 baseline — a builder should firm exact Convex validators against them.

**User** — an account established through social login. No fixed host/guest role.
- `id`, identity from Better Auth (name, email, photo; possibly employer via LinkedIn)
- `phoneNumber` (server-side only, **never** exposed via a public query), `phoneNumberVerified` (bool) — owned by Better Auth's phone plugin (§5)
- `status`: `active | banned`; `bannedAt?` — a `banned` User is rejected at sign-in and cannot message (§12)
- `emailNotificationsEnabled` (bool, default `true`) — §10
- `language` — active locale for email localization (see §9; note the app-wide language is cookie-driven, but the email channel needs a stored per-User value)
- `consentedAt` + consent policy version string — §11
- **Access tier is derived**, not stored: Anonymous (no session) → Authenticated (session, `!phoneNumberVerified`) → Verified (`phoneNumberVerified`).

**Profile** — a User's public presentation (one per User): display name, photo, short bio, home city. This is what others see on a Posting or in a Conversation.

**Posting** — one polymorphic entity ([ADR-0001](../adr/0001-single-polymorphic-posting.md)), **not** separate Listing/Request.
- `id`, `authorId` (→ User)
- `kind`: `offer | request`
- `locationSlug` (→ one Location, controlled vocab — §8; slug not `_id`, per [ADR-0004](../adr/0004-vocabulary-keyed-by-own-slug.md))
- `whenNote`: free text (no structured dates — [ADR-0002](../adr/0002-structured-location-freetext-time.md))
- `status`: `active | paused | closed | removed` (`removed` = operator takedown, auditably distinct from author-`closed` — §12). No draft state; Postings publish directly.
- **Kind-specific fields** (branch on `kind`):
  - `offer`: sleeps (count), pets / smoking / accessible (toggles), hosting-preference (`anyone | women-only | men-only`)
  - `request`: party size

**Conversation** — a message thread anchored 1:1 to the Posting it's about, between that Posting's author and the User who reached out. Two people discussing two Postings have two Conversations. Closing a Posting does not affect its Conversations.
- `id`, `postingId`, the two participant `userId`s

**Message** — one entry in a Conversation: `senderId`, `body`, `timestamp`. Sending requires the sender to be Verified.

**Report** — a safety flag to the operator about a User.
- `id`, `reporterId`, `subjectUserId`
- optional `anchor` (a Posting, Message, or Conversation that prompted it)
- `reason` category (spam/scam, felt unsafe, political content, other) + free-text detail
- `status`: `open | closed`; on close: `resolution` (`actioned | dismissed | duplicate`) + `resolvedAt`. **No `reviewing` state** (solo operator).

**Block** — user-to-user, no operator: blocker and blocked can no longer message and drop out of each other's browse/threads. Independent of Report.

**Ban** — operator action: sets `User.status = banned` (+ `bannedAt`), rejects future sign-in, blocks messaging, and **cascades** all that User's Postings to `removed`. Account-wide; distinct from Block.

**ModerationAction** — append-only audit record of a single operator action (remove Posting, ban User): actor, action type, target (User or Posting), timestamp, optional link to the prompting Report, optional reason. Handles proactive (no-Report) actions and one-Report-many-actions. Purged post-election.

**Location** — controlled, seeded vocabulary, one flat tier (§8; [ADR-0005](../adr/0005-single-tier-location-vocabulary.md)). No City or Neighborhood entity exists:
```
Location { slug, nameHe, nameEn, govIlCode, searchAliases[], osmId? }
```
`slug` is the primary key everything references; `govIlCode` (`סמל_ישוב`) is unique provenance and the re-seed idempotency key ([ADR-0004](../adr/0004-vocabulary-keyed-by-own-slug.md)).

---

## 5. Auth (Better Auth + Twilio)

Provider decided in [ITA-9](https://linear.app/itaysidis/issue/ITA-9); phone-linking validated in [ITA-17](https://linear.app/itaysidis/issue/ITA-17) ([research](../research/better-auth-phone-account-linking.md)).

- **Social login only:** Facebook, Google, LinkedIn. No email/password.
- **Phone verification:** Better Auth's `phoneNumber` plugin with **BYO Twilio** wired into `sendOTP` / `verifyOTP`. Better Auth owns the `phoneNumber` / `phoneNumberVerified` columns on the `user` row.
- **Lazy phone-linking onto an OAuth session — supported out of the box.** Use the plugin's `updatePhoneNumber: true` flag on `/phone-number/verify`. Session keys only on `userId`, so it works identically for any OAuth provider; no second account row, no merge step.
- **Convex integration:** via `@convex-dev/better-auth`. Read `user.phoneNumberVerified` (synced into Convex) as the "Verified" tier gate.

### Build-carries (from [ITA-17](https://linear.app/itaysidis/issue/ITA-17))

- **Pin `better-auth ≥ 1.4.9` and `@convex-dev/better-auth ≥ 0.10.9`.** An earlier Convex-adapter date-string bug (#216) wiped verification records and broke OTP verify. This is a concrete blocker, not a style nit.
- **Re-fetch the session client-side after a successful `updatePhoneNumber` verify** (`authClient.getSession()`). The update branch returns the token in the body but issues **no fresh `Set-Cookie`**, so cached `useSession()` state shows a stale `phoneNumber` until re-fetched. Required step in the onboarding UI.
- If pinning an older Better Auth, confirm `callbackOnVerification` fires on the `updatePhoneNumber` path (fixed in commit `d053a458`, ≥ v1.3.x line).
- **Prototype the `sendOtp` → `verify({ updatePhoneNumber: true })` flow against the Convex dev deployment early** — the flow is confirmed *supported*, not proven bug-free in every adapter/version combo.

---

## 6. Onboarding & core screens/flows

Resolved in [ITA-14](https://linear.app/itaysidis/issue/ITA-14). Clickable prototype: <https://claude.ai/code/artifact/a10591b7-4f0c-4656-87ad-b1739a7bb164> (source on throwaway branch `prototype/ita-14-core-screens`, commit `ba3165c`). The prototype is the ground truth for IA, copy, gating, and responsive behavior.

### Navigation

Four destinations: **Browse · Inbox · Post · Me.** Bottom tab bar on mobile; top nav on desktop (breakpoint ~880px). Language switcher is a compact pill in the top bar on **every** screen, including the anonymous landing page.

### Onboarding (lazy verification)

`social login → un-bundled consent (Terms + Privacy checkboxes, separate email-notif opt-in) → straight into Browse at the Authenticated tier`. The **phone-verify sheet appears only on the first attempt to post or message** — never upfront.

### Browse — "Two tabs"

Offers and Requests as **top-level tabs** (not a combined feed, not a city-first drill-down), each with a single searchable **Location filter, multi-select** (empty = show all) above the list. Mobile: single-column list. Desktop: two-column card grid. New listings appear instantly (Convex reactivity).

### Post — one shared form

One form for both kinds; an **offer/request segmented control** at the top switches the kind-dependent fields (offer: sleeps, pets/smoking/accessible, hosting-preference; request: party size). Every posting also has a single searchable **Location picker** — one control, not a city+neighborhood pair — and a free-text "when" note (no date picker). UI copy: **יישוב** / "City or town".

### Other screens

- **Posting detail → Profile** (avatar, verified badge, bio, their other postings, report/block actions) **→ Chat**, anchored 1:1 to the posting.
- **Inbox:** conversation list on mobile; two-pane list+thread split on desktop.
- **Report:** reason-coded form (spam/scam, felt unsafe, political content, other) + free text. **Block** is a separate, lighter confirmation — no operator, no reason. The Report confirmation offers an opt-in "block them too" checkbox, **defaulted off**.
- **Me / Settings:** email-notification toggle, language switcher, sign out; my-postings status management (pause/close).

### Desktop layout

Above ~880px: top nav replaces the bottom tabs; Browse becomes a two-column grid; Inbox becomes a list+thread split pane; forms/detail/profile stay a single centered column.

---

## 7. Monorepo package layout *(fog graduated during assembly)*

Turborepo + Bun workspaces. Structured so `apps/mobile` (React Native) can be added later without moving shared code.

```
electo-couch/
├── apps/
│   └── web/                 # TanStack Start SSR app → Cloudflare Workers
│                            #   wrangler.jsonc (nodejs_compat, main: @tanstack/react-start/server-entry)
│                            #   Better Auth client, route tree, screens; consumes packages/*
├── packages/
│   ├── backend/             # Convex: the backend. schema.ts, queries/mutations/actions,
│   │                        #   crons (post-election purge), convex.config.ts registering the
│   │                        #   @convex-dev/better-auth and @convex-dev/resend components.
│   │                        #   Better Auth server config + Twilio sendOTP/verifyOTP live here.
│   ├── ui/                  # shadcn/ui components (owned in-repo) + Tailwind preset/theme.
│   │                        #   Radix DirectionProvider, logical-property utilities. RTL-clean.
│   ├── i18n/                # i18next config + en.json / he.json catalogs + RTL/locale helpers.
│   ├── types/               # shared domain types (User, Profile, Posting, ...) across web+backend+future mobile
│   └── config/              # shared tsconfig, tailwind base
├── biome.json               # Biome: formatter + linter for the whole repo, one root pass
├── data/
│   └── localities/         # static seed file(s) for the flat Location vocabulary (§8)
├── turbo.json
└── package.json             # Bun workspaces
```

**Notes:**
- **Convex lives in `packages/backend`**, not a separate service. Frontend hosting (Workers) and backend (Convex) are the only two deploy targets.
- **Secrets:** Convex deployment URL is a plain Worker var; auth-provider keys, Twilio, and Resend keys are `wrangler secret put` (runtime-only, not baked into the SSR build). Convex function secrets are set in the Convex dashboard.
- **Cloudflare monorepo deploy:** set the per-Worker root directory to `apps/web`; drive builds with a Turborepo filter (`turbo deploy -F web`).
- **Toolchain:** Biome owns both formatting and linting — no Prettier, no ESLint. It runs as a single root pass (`bun run lint` / `bun run format`), so there is no per-package `lint` script and no `lint` task in `turbo.json`. A Husky `pre-commit` hook runs Biome over the staged files via lint-staged, then `typecheck` and `test`.
- This layout is the V0 baseline — a builder may split `packages/ui` or add a `packages/emails` for the templates (§10) if it reads cleaner; the boundaries above are the intended seams.

---

## 8. Location reference data

Resolved in [ITA-39](https://linear.app/itaysidis/issue/ITA-39), superseding [ITA-16](https://linear.app/itaysidis/issue/ITA-16) ([original research](../research/city-neighborhood-reference-data-source.md), now largely historical). Rationale: [ADR-0005](../adr/0005-single-tier-location-vocabulary.md). Location is a controlled, seeded vocabulary — **one flat tier** (shape in §4).

- **Scope: all 1310 localities, uncurated.** The seed is the complete data.gov.il Population & Immigration Authority locality list (datastore resource `5c78e9fa-c2e2-4771-93ff-7f400a12f7ba`), keyed on `סמל_ישוב`. No launch list, no hand-picking. Israelis vote where they are *registered*, so the registry's own code list is the vocabulary the product's core constraint is expressed in — and any hand-drawn subset would be a political line on a vote-choice-blind product (§11).
- **gov.il is the spine; OSM supplies English.** gov.il is authoritative for `govIlCode` and `nameHe`. Its `english` column is **not** a display name — it is ALL-CAPS CBS romanization (`PETAH TIQWA`, `BENE BERAQ`, `ZEFAT`), with 15 names truncated at 20 chars and 4 empty; the diaspora audience will not match it when searching. So **OpenStreetMap `name:en` overlays real English**, title-cased romanization is the fallback, `nameHe` is the last resort, and the raw romanization is kept in `searchAliases[]` so "Safed" and "Zefat" both find צפת.
- **One-time build-step seed, not a runtime dependency:** fetch gov.il → overlay OSM `name:en` via Overpass → mint slugs → freeze into a static seed file in `data/localities/`. The app never calls Overpass or data.gov.il at runtime.
- **Keys:** own `slug` is the primary key ([ADR-0004](../adr/0004-vocabulary-keyed-by-own-slug.md)); `govIlCode` unique provenance + re-seed idempotency key; `osmId` provenance. Six slugs collide across the source and are disambiguated with the gov.il code; the pipeline **aborts** on any unresolved duplicate.
- **Browse filters multi-select**, because one flat tier fragments Gush Dan into ~15 islands (§6).
- **Attribution: unresolved — do not ship the old string.** `"Neighborhood data © OpenStreetMap contributors, ODbL"` no longer describes this artifact. Open: data.gov.il's licence and its attribution requirement, and whether the OSM overlay makes the merged seed a *derivative* database (ODbL share-alike applies to all of it) or a *collective* one (it does not). Parked deliberately; see the pre-launch checklist (§14).

---

## 9. i18n & RTL

Resolved in [ITA-12](https://linear.app/itaysidis/issue/ITA-12).

- **Languages (V0): Hebrew + English only.** Architecture stays open to a third locale as a drop-in.
- **Initial language: server-side auto-detect** from `Accept-Language` at SSR time (Hebrew if the browser prefers it, else English; English is the ultimate fallback). Done server-side so first paint carries correct language **and** direction — no flash-of-wrong-direction.
- **Persistence: cookie only** (long-lived ~1 year), read server-side for first paint, set on switch. Works across all tiers incl. anonymous. Once set, the cookie overrides auto-detect. No per-`User` field for app language in V0 (the `User.language` in §4 exists for the **email** channel; a `User.languagePreference` for the app is a cheap later add).
- **RTL/LTR mechanism:** root `dir` bound to the active (server-computed) locale + Radix **`DirectionProvider`** + **Tailwind logical-property utilities** (`ms/me`, `ps/pe`, `start/end`, `text-start/end`) throughout `packages/ui`. Reserve `rtl:`/`ltr:` variants for the few genuinely directional glyphs. Since shadcn components are owned in-repo, tidy stray physical `left/right` classes to logical ones as each component is adopted.
- **Bidi in user content:** bake `dir="auto"` into every user-text component (Message body, Profile bio, when-note, Posting text, display names) so each string resolves its own direction regardless of UI language.
- **Library:** **i18next / react-i18next** with per-locale JSON (`en.json`, `he.json`) in `packages/i18n` — interpolation, Hebrew plurals, namespacing, solid SSR + server-side locale resolution.

---

## 10. Notifications (email only)

Resolved in [ITA-13](https://linear.app/itaysidis/issue/ITA-13).

- **In-app Convex realtime is the always-on baseline** (free, every event). **Email is the only out-of-app channel.** **SMS stays OTP-only** (no notification SMS). Web push deferred.
- **Event taxonomy = {new conversation, new message}** only. Under the introducer model, a first message *is* the request and a reply *is* the acceptance — there are no request/accept/decline events.
- **Delivery rules:**
  - New conversation → **immediate email, always.**
  - New message → **immediate email, coalesced per-conversation** (no further email for that conversation until the recipient opens it; counter resets on open).
  - **No digests.**
- **User control:** a single **global email-notifications toggle** on the User, **default on**, with a plain "you may miss stay requests" warning, plus a "manage notifications" link in every email footer. No per-event/per-posting granularity.
- **Email content = teaser, not snippet:** sender first name + photo, event type ("wants to stay" / "replied"), Posting Location, prominent deep-link into the conversation. **No message body** in the email (keeps content out of an undeletable surface per §11 privacy posture, and forces the reply back into the moderated in-app space). Templates localized to the **recipient's** language (`User.language`), RTL-aware.
- **Sending infra:** **Resend** via `@convex-dev/resend` (durable, queued, retryable sends from a Convex mutation). Free tier for build/early launch; **budget Resend Pro ($20/mo) for the campaign spike** — the free plan's **100-emails/day** cap (not the 3,000/mo) is the binding constraint at peak.
- **Day-one build task (not launch-week):** register + warm a dedicated sending domain (`mail.<domain>`) with SPF/DKIM/DMARC.

---

## 11. Legal & privacy guardrails

Two lawyer sign-offs are required pre-launch (see §14). The research below is defensible background, **not** legal advice.

### Election-law posture ([ITA-7](https://linear.app/itaysidis/issue/ITA-7) · [research](../research/election-law-free-lodging.md))

**GO-WITH-CONDITIONS, no deal-breaker.** Free, vote-choice-blind lodging-matching rides Knesset Elections Law §122's free-*transportation* carve-out **by analogy** (lodging isn't textually named — a residual gap only counsel can close). Precedent: "Fly&Vote" already runs flights + lodging coordination non-partisan, unchallenged. Party-financing law (§10ג "active election body") does not reach a pure lodging-matching platform on its enumerated-category text. The analogy only holds if the product is **impersonal/platform-wide** (no matching on political affiliation or voting intent) and carries **no candidate/party content** — these are load-bearing design constraints, not options.

**ToS guardrails to hard-code** (the vote-choice-blind framing made binding):
- Hosting/being hosted must **never** be conditioned on how/whether a guest votes, or on any political affiliation of either party — a binding user representation.
- A signup/post-time certification: "I am not offering/accepting this stay in exchange for, or conditioned on, any commitment about how or whether anyone votes."
- **No political content** anywhere (profiles, postings, messaging): no candidate/party mentions, no campaign material — enforceable via content policy with removal/ban rights (§12).
- No collecting/requesting/filtering by voting intention or party preference.
- Statement that the platform is unaffiliated with any party/candidate and accepts no party/candidate payment or in-kind support.
- Right to suspend any account a reasonable person would read as organized campaign-style turnout activity.

**Introducer/liability clauses** (modeled on CouchSurfing/Airbnb/Waze Carpool): not-a-party-to-the-arrangement framing; no identity/suitability/safety guarantee; "AS IS"/"AS AVAILABLE"; a nominal capped aggregate liability; indirect/consequential-damages carve-out; member-vs-member dispute release; user indemnification (extended to election-law claims). **Caveat for counsel:** Israeli Consumer Protection Law §2(ב1) may void bodily-injury liability waivers if the platform is found to be an "עוסק" — do not rely on a blanket bodily-injury cap without a lawyer's read. Hebrew ToS is the binding text; English is a convenience translation. Keep a working notice-and-response process for reports (manages the "had notice, did nothing" liability theory).

### Privacy / data-protection posture ([ITA-8](https://linear.app/itaysidis/issue/ITA-8) · [research](../research/privacy-compliance-v0.md))

**GDPR-lite is enough.** Post-Amendment-13, the data (social identity + verified phone + Location) sits below Israeli database-registration/notification thresholds; OTP texts are exempt from the §30A spam law; EU adequacy is intact (EU→Israel transfers need no extra safeguards). Concrete build requirements:

- **Publish a plain-language privacy notice** covering: controller identity/contact; what's collected (name, email, photo, maybe employer; verified phone; Location); why; legal basis (consent); who it's shared with (matched counterpart, Convex processor, Twilio, OAuth IdPs — no sale/marketing); **retention window**; access/correction/deletion rights and how to exercise them; whether data is mandatory/voluntary + consequence; complaint routes (Israeli PPA; EU users' home authority); registration status. This single artifact satisfies both Israel's §11 notice duty and GDPR Art. 13.
- **Un-bundled consent** — a separate, not-pre-ticked checkbox at account creation, **not** baked into the "Sign in with Google" click. Record `consentedAt` + policy version on the User (§4).
- **Auto post-election deletion** — a scheduled **Convex cron** that purges/anonymizes phone, Location, employer, and profile data on a fixed, published date: **~45 days post-election (publish the exact date, e.g. "~11 Dec 2026")**. Reports + ModerationActions are purged in the same wipe (no durable ban list). Consent-record stubs may be decoupled and kept minimally longer to defend a claim.
- **Phone gated behind authz'd queries** — never expose `phoneNumber` via a general/public Convex query. Use `internalQuery` for server-only reads; public queries hand-pick returned fields (return `{name, location}`, never the raw user doc) and enforce shape with return validators.
- **Choose the Convex EU West (Ireland) region at project creation** — immutable later; keeps EU-user data EU-hosted.
- **Self-service "view my data / delete my account"** (even a support-email flow is acceptable at V0) for Art. 15/17 + Israeli §13/§14 rights.
- Don't `console.log` phone numbers or full user objects (dashboard log retention).

---

## 12. Moderation / admin

Resolved in [ITA-18](https://linear.app/itaysidis/issue/ITA-18). Solo operator, best-effort — report handling is explicitly allowed to be slow for a one-time event.

- **A minimal gated `/admin` Reports list — pull-only. No notifications, no SLA.** The operator checks it when they check it.
- **Report** gains `status: open | closed` + on-close `resolution: actioned | dismissed | duplicate` (no `reviewing` state).
- **Three operator actions:**
  - **Remove Posting** → sets `Posting.status = removed`.
  - **Ban User** → sets `User.status = banned` + `bannedAt`; rejects sign-in, blocks messaging, and **cascades** all their Postings to `removed`.
  - **Dismiss.**
- Every operator action writes an append-only **ModerationAction** (§4) — handles proactive actions with no Report and one-Report-many-actions.
- **Report ↔ Block stay independent.** The Report confirmation offers an opt-in "block them too" checkbox **defaulted off** (no auto-block, no reverse prompt).
- Reports + moderation records are **purged in the ~45-day post-election wipe** — no durable ban list survives.

---

## 13. Visual design — downstream handoff (not part of this spec)

The **structure** (screens, IA, flows, responsive behavior, gating) is fixed by [ITA-14](https://linear.app/itaysidis/issue/ITA-14) and the prototype. The **visual system** (palette, type, component theming, light/dark, RTL-proofing on top of shadcn/ui + Tailwind) is a **separate design effort** and does not block the build's data/logic layers.

A ready-to-fire handoff prompt for that Claude Design session is prepared at [`docs/design/v0-visual-design-prompt.md`](../design/v0-visual-design-prompt.md). It is scoped visual-only: reskin the fixed IA, produce a token system + 2–3 distinct treatments + Hebrew RTL renders. Tone target: calm, trustworthy, unhurried civic mutual-aid — explicitly **no** political colors/party palettes/flags. Fire it in parallel with backend build; the builder can develop against unstyled/default shadcn until it lands.

---

## 14. Pre-launch checklist

**Build-time (start early):**
- [ ] Create the Convex project in **EU West (Ireland)** (immutable — must be right at creation).
- [ ] Pin `better-auth ≥ 1.4.9` + `@convex-dev/better-auth ≥ 0.10.9`; prototype the phone-link flow against Convex dev.
- [ ] Register + warm the `mail.<domain>` sending domain (SPF/DKIM/DMARC) — day-one, not launch-week.
- [ ] Seed the flat Location vocabulary (all 1310 gov.il localities + OSM `name:en` overlay) into `data/localities/`.
- [ ] **Resolve seed licensing + attribution** — data.gov.il's licence and its attribution requirement, and whether the OSM `name:en` overlay makes the merged seed a derivative database under ODbL share-alike. The old string `"Neighborhood data © OpenStreetMap contributors, ODbL"` must not ship ([ITA-39](https://linear.app/itaysidis/issue/ITA-39)).
- [ ] Build the post-election deletion Convex cron with the published date wired in.
- [ ] Fire the visual-design handoff (§13) in parallel.

**Pre-launch gates (blocking):**
- [ ] **Lawyer sign-off #1 — election law:** confirm the §122 transportation→lodging analogy and the ToS guardrails; ideally locate the AG's guidance for the 26th Knesset cycle and/or an informal Central Elections Committee inquiry. Have counsel on call for election season.
- [ ] **Lawyer sign-off #2 — privacy:** confirm the "no registration/notification/DPO" conclusion, the bilingual privacy-notice text, and the liability-cap limits under Consumer Protection Law §2(ב1).
- [ ] Publish bilingual (he/en) ToS + privacy notice; Hebrew binding.
- [ ] Load-test against Convex Professional's S256 ceilings (256 concurrent mutations, 10k sessions); keep Business ($2,500/mo min) as a contingency line if the app goes viral.
- [ ] Flip Cloudflare Workers to the $5/mo Standard plan and Resend to Pro ahead of the peak.

**Budget envelope:** ~$0 during build; at peak ≈ Convex Pro $25/dev + Resend Pro $20 + Workers $5 ≈ **~$50/mo**, plus Twilio per-OTP and legal fees.

---

## 15. Source index

**Map:** [electo-couch V0 build-ready spec (wayfinder map) — ITA-6](https://linear.app/itaysidis/issue/ITA-6)

**Domain:** [`CONTEXT.md`](../../CONTEXT.md) · [ADR-0001 polymorphic Posting](../adr/0001-single-polymorphic-posting.md) · [ADR-0002 location vs time](../adr/0002-structured-location-freetext-time.md) · [ADR-0003 three-tier access](../adr/0003-three-tier-access-model.md)

**Decision tickets:** [ITA-7 election law](https://linear.app/itaysidis/issue/ITA-7) · [ITA-8 privacy](https://linear.app/itaysidis/issue/ITA-8) · [ITA-9 auth provider](https://linear.app/itaysidis/issue/ITA-9) · [ITA-10 hosting/scaling](https://linear.app/itaysidis/issue/ITA-10) · [ITA-11 domain model](https://linear.app/itaysidis/issue/ITA-11) · [ITA-12 languages/RTL](https://linear.app/itaysidis/issue/ITA-12) · [ITA-13 notifications](https://linear.app/itaysidis/issue/ITA-13) · [ITA-14 screens/flows](https://linear.app/itaysidis/issue/ITA-14) · [~~ITA-16 neighborhood data~~](https://linear.app/itaysidis/issue/ITA-16) (superseded) · [ITA-39 single-tier Location vocabulary](https://linear.app/itaysidis/issue/ITA-39) · [ITA-17 phone linking](https://linear.app/itaysidis/issue/ITA-17) · [ITA-18 moderation](https://linear.app/itaysidis/issue/ITA-18)

**Research:** [election law](../research/election-law-free-lodging.md) · [privacy](../research/privacy-compliance-v0.md) · [auth provider](../research/auth-provider-comparison.md) · [Better Auth phone linking](../research/better-auth-phone-account-linking.md) · [hosting & Convex scaling](../research/2026-07-18-hosting-cloudflare-vs-flyio-and-convex-scaling.md) · [neighborhood data](../research/city-neighborhood-reference-data-source.md)

**Prototype:** [clickable screens](https://claude.ai/code/artifact/a10591b7-4f0c-4656-87ad-b1739a7bb164) · source on `prototype/ita-14-core-screens` · [visual-design handoff prompt](../design/v0-visual-design-prompt.md)
