# Neighborhood seed data

Static, frozen seed file(s) for the City → Neighborhood controlled vocabulary
(spec §8). Produced by a **one-time build step**, never a runtime dependency —
the app must not call Overpass or Wikidata while serving.

Pipeline: Overpass query per target city (`place` ∈ {suburb, neighbourhood,
quarter}) → drop entries missing both `name:he` and `name:en` → Wikidata (CC0) as
gap-filler for under-covered Merkaz cities → hand-curate (dedupe, merge variants)
→ freeze here.

Each row keeps our own stable slug as the primary key, with `osm_id` /
`wikidata_qid` retained as provenance.

**Attribution to ship in the app:** "Neighborhood data © OpenStreetMap
contributors, ODbL" (plus a CC0 note for any Wikidata-sourced rows).

Populated by ITA-21.
