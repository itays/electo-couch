# V0 visual design — handoff prompt

Ready-to-paste prompt for a future Claude Design session that produces the **shadcn/ui + Tailwind** visual system for electo-couch V0. Not needed until that session starts — the structural work (screens, flows, IA) is already resolved via [Core screens & user flows for V0](https://linear.app/itaysidis/issue/ITA-14/core-screens-and-user-flows-for-v0) and is **not** up for revisiting here; this prompt is scoped to visual design only.

## Context for whoever fires this

The structural prototype lives at `prototype/ita-14-core-screens.html` on the throwaway branch `prototype/ita-14-core-screens` (functional HTML/CSS/JS, plain divs — not shadcn, not Tailwind). It is the ground truth for information architecture, copy, gating logic, and responsive behavior. This prompt asks Claude Design to reskin that IA in the real component system, not to redesign it.

---

## The prompt

```
Design the visual system for electo-couch V0 — a free, CouchSurfing-style web app connecting
Israelis flying in for the Oct 27 2026 election with locals offering a place to crash. Build it
with shadcn/ui components on Tailwind CSS. This is a visual-design pass on top of an already-
decided structure — do not change the information architecture, navigation, or flows described
below; generate the look, not the layout logic.

TECH TARGET
- shadcn/ui (Radix primitives + Tailwind) as the component library, Tailwind CSS for styling.
- Responsive web, two breakpoints already fixed structurally: a mobile layout (bottom tab bar)
  below ~880px, and a desktop layout (top nav, wider grids, split-pane inbox) at and above it.
- Full RTL support: Hebrew is a first-class language, not an afterthought. Every screen must work
  mirrored (logical properties, not hardcoded left/right) with Hebrew type that doesn't feel like
  a translated afterthought.
- Both light and dark mode.

TONE
This is a civic-mutual-aid tool for a specific, high-stakes week, not a consumer social app and
not a government site. It needs to read as: calm, trustworthy, unhurried — the opposite of a
dating-app or marketplace hustle. It handles safety-sensitive actions (phone verification, report,
block) so those moments need to feel serious without feeling alarming. It is explicitly
vote-choice-blind — no political colors, party palettes, flags, or campaign-style graphics
anywhere in the system; the palette should read as neutral civic/community, not partisan.

STRUCTURE — LOCKED, DO NOT REDESIGN
- Bottom tab bar on mobile / top nav on desktop, four destinations: Browse, Inbox, Post, Me.
- Three access tiers gate what's visible: Anonymous (landing page only), Authenticated (full
  browse, no posting/messaging), Verified (phone-verified, can post and message). Verification
  is lazy — triggered the first time an Authenticated user tries to post or message, via a sheet/
  modal, not upfront during onboarding.
- Browse is the "Two tabs" shape: Offers and Requests as top-level tabs (not a combined feed, not
  a city-first drill-down), each with a city + neighborhood filter above the list. Mobile: single
  column list. Desktop: two-column card grid.
- One shared posting form for both Offers and Requests, switched by a segmented control at the
  top; the fields below it change based on that choice (offer: sleeps count, pets/smoking/
  accessible toggles, hosting-preference — anyone/women only/men only; request: party size).
  Every posting also carries a neighborhood picker and a free-text "when" note (no date picker —
  deliberately unstructured).
- Posting detail → profile (avatar, verified badge, bio, their other postings, report/block
  actions) → chat, anchored 1:1 to the posting it's about.
- Inbox: list of conversations on mobile; a two-pane list+thread split view on desktop.
- Report opens a reason-coded form (spam/scam, felt unsafe, political content, other) plus free
  text. Block is a separate, lighter confirmation — no operator involved, no reason required.
- Settings (under Me): email-notification toggle, language switcher, sign out.
- Language switcher is a compact toggle in the top bar, present on every screen including the
  anonymous landing page.

WHAT TO DELIVER
1. A token system: color palette (with semantic roles — background, surface, border, primary
   accent, and the muted "gate" color used for the verification/trust-floor moments), type scale
   using a shadcn-compatible font pairing, radius and shadow scale — expressed as Tailwind theme
   config / CSS variables compatible with shadcn's theming approach, for both light and dark mode.
2. Two or three structurally-identical but visually distinct treatments of the same core screens
   (landing, browse, posting detail, the post form, a chat thread) — vary palette, type
   personality, density, and card styling, not the underlying layout — built from real shadcn
   components (Card, Tabs, Sheet/Dialog, Badge, Avatar, Form primitives, etc).
3. Hebrew RTL renders of at least the landing page and browse screen for each treatment, to prove
   the system holds up mirrored.
4. Call out any shadcn component that needs a custom variant to support this product (e.g. a
   verification-gate callout, a kind-pill for offer/request, a when-note display style).

REFERENCE
The functional structural prototype (plain HTML, not shadcn — layout/flow reference only) is at
`prototype/ita-14-core-screens.html` on the `prototype/ita-14-core-screens` branch. Use it to see
exact copy, states, and behavior; do not carry over its visual styling.
```

## Notes for whoever fires this later

- If shadcn's default theming (CSS variables + `tailwind.config`) has changed by the time this runs, adjust the "WHAT TO DELIVER §1" ask to match the current shadcn convention rather than following this verbatim.
- This is deliberately scoped as a **visual-only** prototype question (see the `/prototype` skill's UI branch) — pick 2–3 radically different visual treatments of the same fixed structure, not 2–3 different structures.
