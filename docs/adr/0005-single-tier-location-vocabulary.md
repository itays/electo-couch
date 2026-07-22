# Location is one flat tier, seeded from the full gov.il locality list

A Posting ties to exactly one **Location**, drawn from a controlled vocabulary of
**all 1310 Israeli localities** published by the Population & Immigration
Authority on data.gov.il and keyed on `סמל_ישוב`. There is no `City` tier and no
`Neighborhood` tier. Browse filters on Location, multi-select.

This replaces the two-tier `City → Neighborhood` vocabulary seeded from
OpenStreetMap (12 cities / 450 neighborhoods) that ITA-16 chose and ITA-21 had
half-built.

**Why one tier.** Israelis vote at a polling station assigned from their
registered address in the Population Registry. A guest flying in from abroad is
therefore *constrained* to their registered locality — they are not choosing a
neighborhood, they are choosing nothing at all. Locality is the granularity the
product actually matches on, and a second tier below it was precision the
introducer model never used.

**Why the whole list, uncurated.** `israel_cities.json` is the registry's own
code list, so it is exactly the vocabulary the constraint above is expressed in.
Curating it down to the localities likely to have hosts would leave a guest
registered in a small town with no selectable home — they would either mis-tag
themselves to a nearby city (poisoning the filter for everyone) or silently not
post. Worse, any hand-drawn line through Israeli localities is a **political**
line: it would mean deciding by hand whether Ariel, Beitar Illit and Hebron are
in, on a product whose entire legal posture rests on vote-choice-blind
neutrality. Deferring wholesale to the state's own list removes the editorial
judgement. The cost of carrying 1310 rows instead of 80 is roughly 60KB.

**Why gov.il is the spine but not the display name.** The dataset's `english`
column is CBS academic romanization in ALL-CAPS — `PETAH TIQWA`, `BENE BERAQ`,
`RISHON LEZIYYON`, `ZEFAT` — with 15 names hard-truncated at 20 characters and 4
empty. The primary audience is the diaspora, typing in English; shipping that
column means search silently fails for exactly the users the product exists for.
So gov.il is authoritative for the identity and the Hebrew name, **OpenStreetMap
`name:en` overlays real English**, title-cased romanization is the fallback, and
the raw romanization is retained as a *search alias* so both "Safed" and "Zefat"
find צפת. This is the one thing the OSM pipeline built for ITA-16/ITA-21 is kept
for.

**Why the term is `Location` and not `City`.** Of the 1310 rows, about 56 are
municipalities; the rest are kibbutzim, moshavim, regional-council villages,
Bedouin encampments and youth villages. `City` would make the glossary say
something false about 95% of its own rows, and this repo propagates glossary
terms verbatim into downstream tickets and code. `Locality` was the most accurate
candidate; `Location` was chosen for plainness, and `CONTEXT.md` carries a tight
definition — a row in the vocabulary, explicitly not an address, coordinate or
area — to hold the line the old "avoid: location" note used to hold.

**The cost, accepted.** One flat tier fragments Gush Dan into ~15 separate
islands: a guest filtering to תל אביב - יפו no longer sees the Givatayim couch
fifteen minutes away, where the old city tier would have surfaced all 73 Tel Aviv
neighborhoods at once. **Browse multi-select** is the mitigation — a strict
superset of single-select, at no data cost. A distance radius would be the better
answer but needs per-locality lat/lon plus new UI, and is ruled out of V0 on
scope at ~14 weeks to election day.

**Still open:** the licensing and attribution of the *merged* seed. What data.gov.il
publishes this resource under, and whether overlaying OSM `name:en` onto a
gov.il-derived database makes the result a derivative database (ODbL share-alike
applies to the whole seed) or a collective database (it does not), are both
unanswered. The existing string `"Neighborhood data © OpenStreetMap contributors,
ODbL"` no longer describes the artifact and must not ship. Parked deliberately as
fog on the map; belongs on the pre-launch checklist (spec §14).

Decision: ITA-39, superseding ITA-16. Keying is unchanged — see
`0004-vocabulary-keyed-by-own-slug.md`. Implemented in ITA-21.
