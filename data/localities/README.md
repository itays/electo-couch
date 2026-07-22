# Location seed data

Static, frozen seed file(s) for the **Location** controlled vocabulary (spec §8).
Produced by a **one-time build step**, never a runtime dependency — the app must
not call data.gov.il or Overpass while serving.

One flat tier: there is no City or Neighborhood table. See
[ADR-0005](../../docs/adr/0005-single-tier-location-vocabulary.md) for why the
two-tier model was collapsed, and
[ADR-0004](../../docs/adr/0004-vocabulary-keyed-by-own-slug.md) for why rows key
off our own `slug` rather than the Convex `_id`.

Pipeline: fetch the full data.gov.il locality list (all 1310 rows, keyed on
`סמל_ישוב`) → overlay OpenStreetMap `name:en` for real English display names →
fall back to title-cased CBS transliteration, then to the Hebrew name → mint
slugs, disambiguating collisions with the gov.il code → freeze here.

The gov.il `english` column is **not** a display name — it is ALL-CAPS CBS
romanization (`PETAH TIQWA`, `BENE BERAQ`), with some names truncated at 20
characters and a few empty. It is retained only as a search alias, so that both
"Safed" and "Zefat" find צפת.

**Attribution: unresolved — do not ship the old string.** `"Neighborhood data ©
OpenStreetMap contributors, ODbL"` no longer describes this artifact. Open: what
licence data.gov.il publishes the locality resource under, and whether the OSM
overlay makes the merged seed a *derivative* database (ODbL share-alike applies
to all of it) or a *collective* one. Tracked on the pre-launch checklist
(spec §14).

Populated by ITA-21.
