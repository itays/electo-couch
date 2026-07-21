# Neighborhood seed data

The frozen City → Neighborhood controlled vocabulary (spec §8) that every
Posting ties to and Browse filters on. Produced by a **one-time build step**,
never a runtime dependency — the app must not call Overpass or Wikidata while
serving.

## The files

| File | Role |
| --- | --- |
| `cities.json` | **Hand-curated input, and the City tier of the seed.** The launch list: slug, he/en names, and the OSM relation whose area gets harvested. |
| `curation.json` | **Hand-curated input.** The judgement calls OSM cannot supply — `exclude` (slug → why it does not belong) and `add` (rows OSM is missing, gap-filled from Wikidata). |
| `neighborhoods.json` | **Generated output.** Do not hand-edit; change `curation.json` and re-run. |
| `manifest.json` | **Generated provenance.** When it was built, the OSM base timestamp it came from, and the counts. |

`cities.json` and `neighborhoods.json` are `convex import`-ready: their fields
match the `cities` / `neighborhoods` validators in
`packages/backend/convex/schema.ts` exactly.

## Re-deriving

```bash
bun run --filter @electo-couch/backend seed:build   # Overpass → neighborhoods.json
bun run --filter @electo-couch/backend seed:load    # the frozen files → Convex
```

`seed:build` queries Overpass for `place` ∈ {suburb, neighbourhood, quarter}
nodes inside each city's administrative boundary, drops anything missing
`name:he` or `name:en`, de-duplicates the areas OSM maps twice, applies
`curation.json`, and writes the result sorted by slug so a re-run produces a
reviewable diff. It fails loudly when a curation entry goes stale — an exclusion
matching nothing, or a gap-fill OSM has since caught up on. The public Overpass
instance sheds load aggressively, so the script backs off and retries and a full
run can take several minutes.

`seed:load` replaces both tables outright (`convex import --replace`). That is
safe because nothing in the app writes them, and because a Posting references a
Neighborhood by its **slug**, not by the Convex `_id` a re-import re-mints.

## Provenance and attribution

Each row keeps our own stable slug as the primary key, with `osmId` /
`wikidataQid` retained as provenance.

**Attribution to ship in the app** is exported as `LOCATION_DATA_ATTRIBUTION`
from `@electo-couch/types`: "Neighborhood data © OpenStreetMap contributors,
ODbL. Gap-filled entries from Wikidata (CC0)." ODbL obliges attribution on the
OSM-derived rows; the Wikidata rows are CC0 and carry no obligation, but are
credited anyway.

Why OSM and not CBS or the municipal portals:
[`docs/research/city-neighborhood-reference-data-source.md`](../../docs/research/city-neighborhood-reference-data-source.md)
(ITA-16). Built by ITA-21.
