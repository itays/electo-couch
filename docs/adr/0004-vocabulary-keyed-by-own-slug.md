# The seeded vocabulary is keyed by our own slug, never by the Convex `_id`

Every Location row carries a **`slug` we mint** — `tel-aviv-yafo`, `petah-tikva` —
and that slug is the primary key everything else references. A Posting stores
`locationSlug`. The Convex `_id` on that table is an implementation detail of the
last import and **must never be referenced from another table**.

**Why:** the vocabulary is build-time reference data, not app data (spec §8). It
is re-derived by a script and loaded with `convex import --replace`, which drops
and recreates the rows — every row gets a fresh `_id` on every re-seed. If a
Posting held a `v.id('locations')`, a routine correction to the seed would orphan
every Posting in the directory. A slug we control survives re-derivation by
construction. It also makes the frozen files in `data/localities/`
self-describing (a reviewer reads a diff, not a join), and gives Browse a
URL-shaped filter value for free.

**The cost:** Convex enforces nothing here — no foreign key, no uniqueness on
`slug`. Two defences carry it instead. The pipeline refuses to emit a seed with a
duplicate slug, and it fails loudly rather than quietly renaming or dropping a
place. And because the vocabulary is frozen before the event, the realistic edit
between re-seeds is a *name* correction, which orphans nothing as long as the
slug is held stable.

**Slug collisions are real and must be resolved at build time.** Slugs derive
from the English name, and across the 1310-row source six of them collide: the
four rows with no English at all slug to the empty string, plus `abu-qureinat`,
`khawaled`, `zohar`, `tarabin-as-sani` and `shoshannat-haamaqim`. The pipeline
disambiguates by appending the gov.il code (`abu-qureinat-1342`) and aborts on
any duplicate it has not resolved.

**`govIlCode` is the stable identity underneath the slug.** Each row keeps its
`סמל_ישוב` as a unique provenance field. It is what makes a re-seed idempotent
(match on code, not on name), it is what a name correction is anchored to, and it
is the join key if Elections Committee polling-station data is ever brought in.
The slug is the *reference* key; the gov.il code is the *identity* key. Neither
is the Convex `_id`.

Decisions: ITA-16 (original, superseded) → ITA-39 (single-tier gov.il vocabulary;
see `0005-single-tier-location-vocabulary.md`). Implemented in ITA-21.
