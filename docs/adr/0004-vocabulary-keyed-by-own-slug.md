# The seeded vocabulary is keyed by our own slug, never by the Convex `_id`

Every City and Neighborhood row carries a **`slug` we mint** — `tel-aviv-yafo`,
`tel-aviv-yafo-florentin` — and that slug is the primary key everything else
references. A Posting stores `neighborhoodSlug`; a Neighborhood names its city
with `citySlug`. The Convex `_id` on these two tables is an implementation
detail of the last import and **must never be referenced from another table**.

**Why:** the vocabulary is build-time reference data, not app data (spec §8). It
is re-derived from OpenStreetMap by a script and loaded with
`convex import --replace`, which drops and recreates the rows — every row gets a
fresh `_id` on every re-seed. If a Posting held a `v.id('neighborhoods')`, a
routine correction to the seed would orphan every Posting in the directory. A
slug we control survives re-derivation by construction. It also makes the frozen
files in `data/neighborhoods/` self-describing (a reviewer reads a diff, not a
join), and gives Browse a URL-shaped filter value for free.

**The cost:** Convex enforces nothing here — no foreign key, no uniqueness on
`slug`. Two defences carry it instead. The pipeline refuses to emit a seed with
a duplicate slug, and it fails loudly when a curation entry goes stale rather
than quietly re-admitting or dropping a place. And because the launch list is
frozen before the event, the realistic edit between re-seeds is *adding* a
neighborhood, which orphans nothing. A rename upstream that changes an English
name would change its slug — so a rename must be handled as a curated addition
plus an exclusion, not by re-running blind.

Source assessment: `docs/research/city-neighborhood-reference-data-source.md`
(ITA-16). Implemented in ITA-21.
