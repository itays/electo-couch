# City → Neighborhood reference data: where to seed it from

**Status:** research, not a decision record. If adopted, promote the recommendation below into a `docs/adr/` entry per `docs/agents/domain.md`.
**Date:** 2026-07-19
**Ticket:** ITA-16 (electo-couch V0 build-ready spec)

## Context and requirements

electo-couch's domain model makes a listing/request's location a **controlled vocabulary**: a seeded `City → Neighborhood` reference list, each entry with a stable id and localized **Hebrew + English** display names. Guests filter by neighborhood; i18n/RTL (Hebrew) is a hard V0 requirement. So the seed source must satisfy four things:

1. **Both `name:he` and `name:en`** per entry — non-negotiable, drives the whole UI.
2. **Human-recognizable neighborhood names** — "Florentin", "Rehavia", "Neve Sha'anan" — the names locals and guests actually say, *not* CBS statistical-tract codes.
3. **Reusable license** — a free civic app needs to redistribute this data inside its DB without legal friction.
4. **Enough coverage** of the handful of cities an election-arrival audience will actually crash in.

**The gist: seed from OpenStreetMap.** In Israel, neighborhoods are mapped as `place=suburb` nodes carrying `name`, `name:he` and `name:en`, the names are exactly the human-recognizable ones the model wants, and coverage of the target cities is strong (Tel Aviv alone has ~75 bilingual neighborhood nodes today). Use **Wikidata (CC0)** as a gap-filler for the few "Merkaz" cities OSM under-covers. Treat CBS statistical areas and the government/municipal open-data portals as cross-checks, not the primary source — CBS is the wrong granularity, and the government portals mostly carry city/jurisdiction boundaries rather than named neighborhoods.

## Comparison table

| Source | Carries he **+** en names? | Granularity | Coverage of target cities | License | Verdict for seeding |
|---|---|---|---|---|---|
| **OpenStreetMap** (`place=suburb`/`neighbourhood`/`quarter` nodes) | **Yes** — `name:he` + `name:en` on ~88% of Israeli neighborhood nodes (1031 of 1169 nationally); 100% in the Tel Aviv sample.[^ov-count][^ov-both][^ov-tlv] | **Human-recognizable neighborhood names** (Jaffa, Ramat Aviv, Sheinkin, Florentin). Exactly the model's target.[^ov-tlv] | Strong for Jerusalem, Tel Aviv, Haifa; uneven in some Merkaz cities per the IL community.[^osm-forum] | **ODbL 1.0** — free reuse, requires attribution + share-alike on redistributed derived DB.[^ov-copyright][^odbl] | **Primary source.** Best granularity + bilingual + coverage. |
| **Wikidata** (items `instance of` neighborhood, located in the city) | **Yes** — multilingual labels incl. he + en.[^wd-list][^wd-neveshalom] | Human-recognizable neighborhood items (each a Q-id: e.g. Ramat Aviv Gimel Q2904118).[^wd-list] | Good for well-known cities; sparser/less systematic than OSM for smaller neighborhoods. | **CC0** — public domain, no attribution obligation.[^wd-cc0] | **Gap-filler / cross-check.** Obligation-free; use where OSM is thin, or to attach a stable Q-id. |
| **Israel CBS / הלמ״ס** statistical areas 2022 | **Yes** — `Stat_Name` (he) + `Stat_EnglishName` (en) fields.[^cbs-fields] | **Wrong granularity** — statistical tracts keyed by `STAT11` codes; boundaries are census units, not the named neighborhoods people use.[^cbs-fields][^cbs-geo] | National, exhaustive, authoritative for *boundaries/population*. | Government GIS layers; open for use but effectively a cross-reference layer, not a name list. | **Do not seed names from here.** Optional demographic/boundary overlay only. |
| **gov.il / data.gov.il** + Ministry of Interior boundaries | Varies by dataset. | Mostly **city / jurisdiction (רשות מקומית) boundaries**, not named neighborhoods.[^moin][^datagov-portal] | National for cities; not a neighborhood name source. | Israeli government **open license** — free download, share & adapt with attribution.[^ogp-datagov] | Good for the **City** tier and as a canonical city id/spelling cross-check; not the Neighborhood tier. |
| **Tel Aviv-Yafo municipal open data** | he + en on many layers. | Publishes official **neighborhood / quarter (שכונות/רבעים) polygons**.[^tlv-cat][^tlv-poly] | Tel Aviv only. | CC-BY-style: free to read, analyze, download; share/adapt with credit.[^tlv-terms] | Optional authoritative cross-check **for Tel Aviv specifically**. |

## Source-by-source detail

### OpenStreetMap — the primary source

- **How Israeli neighborhoods are tagged.** The Israel OSM community's convention is to map neighborhoods (שכונות) as **`place=suburb`** point nodes with `name`, `name:he`, and `name:en`, rather than `place=neighbourhood`/`quarter`.[^osm-forum] (OSM's global hierarchy defines suburb > quarter > neighbourhood by size; Israel flattens most named neighborhoods to `suburb`.[^osm-wiki-nb]) A seed export should therefore query **all three** `place` values to be safe.
- **Bilingual coverage is real, not aspirational.** A live Overpass count (2026-07-19) of `place` in {neighbourhood, suburb, quarter} inside Israel returns **1,169 nodes**, of which **1,031 (~88%) carry both `name:he` and `name:en`**.[^ov-count][^ov-both] In the Tel Aviv bounding-box sample, **75 of 75** neighborhood nodes had both — names like Jaffa/יפו, Ramat Aviv/רמת אביב, Sheinkin/שנקין, Shabazi/שבזי, HaTikva/התקווה.[^ov-tlv] These are precisely the human-recognizable names the domain model asks for.
- **Coverage caveat.** The IL community notes coverage is uneven: "Some cities, like Jerusalem and Hadera, have a pretty complete set of neighborhoods already. Others, especially in the Merkaz, have almost no neighborhoods."[^osm-forum] For a curated V0 list of a few cities this is manageable — spot-check each target city and fill gaps from Wikidata or by hand.
- **License = ODbL 1.0.** Every Overpass/OSM response ships the notice "The data ... is made available under ODbL."[^ov-copyright] ODbL permits free reuse (including commercial) but imposes **attribution** and **share-alike** on any *Derivative Database* you publicly distribute.[^odbl] For a seed reference table baked into the app, the practical obligations are light: credit "© OpenStreetMap contributors" and be prepared to offer the derived list under ODbL if asked. This is the standard, well-trodden OSM reuse path.

### Wikidata — obligation-free gap-filler

- Neighborhoods exist as first-class items (e.g. the "neighborhoods of Tel Aviv" grouping, and individual items like Ramat Aviv Gimel, Neve Sha'alom) with **multilingual labels including Hebrew and English**, queryable by SPARQL via `instance of (P31)` + `located in` and `rdfs:label`/label service.[^wd-list][^wd-neveshalom]
- **All structured data is CC0** (public domain) — no attribution, no share-alike.[^wd-cc0] That makes Wikidata the cleanest legal option where its coverage suffices, and a friction-free way to attach a **stable external id (Q-number)** to each neighborhood.
- Weakness: less systematic/complete than OSM for the long tail of smaller neighborhoods, so it's a complement rather than the base layer.

### Israel CBS (הלמ״ס) statistical areas — right names, wrong unit

- The CBS "statistical areas 2022" GIS layer is bilingual: it exposes `Stat_Name` (Hebrew) and `Stat_EnglishName` (English), alongside the settlement (`SHEM_YISHUV`) and the tract key `STAT11`.[^cbs-fields] CBS is the authority for boundaries and census population.
- But statistical areas are **census tracts identified by numeric codes**, not the vernacular neighborhood names guests filter by — a single recognizable neighborhood may span several tracts, or a tract may bundle areas no local would group together.[^cbs-fields][^cbs-geo] This is exactly the "official-data-vs-what-people-say" gap the ticket calls out. Use CBS only if you later want a demographic or boundary overlay keyed to your neighborhoods.

### Government & municipal portals — city tier and cross-checks

- **data.gov.il / Ministry of Interior**: Israel's open-data commitment publishes datasets "under an open usage license," free to download, share, and adapt with credit.[^ogp-datagov] The Interior ministry maintains the authoritative **jurisdictional-boundary** layer for local authorities.[^moin] This is a solid canonical source for the **City** tier (official spelling + a stable municipal id), but it is not a neighborhood-name source.
- **Tel Aviv-Yafo open data** is the exception that publishes actual named **neighborhood/quarter polygons** with he/en, under CC-BY-style terms ("free to read, analyze and download," share/adapt with attribution).[^tlv-cat][^tlv-poly][^tlv-terms] Worth using as an authoritative cross-check for Tel Aviv, but there's no equivalent single portal spanning all target cities — which is why OSM (uniform national schema) beats stitching together per-municipality portals.

## Granularity fit — the key finding

The domain model wants "Florentin / Rehavia," and there is a real gap between that and official data:

- **CBS = codes, not names.** Statistical tracts are the most authoritative geometry but are keyed to `STAT11` numbers; their `Stat_Name`/`Stat_EnglishName` values are census labels, not the neighborhood names in daily use. **Rejected as the name source** for exactly the reason the ticket flags.
- **OSM = the vernacular layer.** Because OSM neighborhoods are contributed by locals, the `name`/`name:en` values *are* the human-recognizable names (Florentin, Sheinkin, Ramat Aviv, Jaffa). This is the single best match for "names locals/guests actually use," and it already ships he + en.
- **Wikidata = same vernacular names**, obligation-free, but thinner coverage.

## Recommendation

**Seed the Neighborhood tier from OpenStreetMap (`place` ∈ {suburb, neighbourhood, quarter}, `name:he` + `name:en`), curated per target city, with Wikidata (CC0) filling gaps. Seed the City tier from OSM/gov.il city names, hand-curated to the launch list.**

### Why this combination
- OSM is the only source that is simultaneously **bilingual, human-recognizable, and broadly covered** across the target cities.
- Wikidata's **CC0** cleanly fills the few Merkaz cities OSM under-covers and gives each neighborhood a stable Q-id with zero license obligation.
- CBS and the government/municipal portals stay as optional **cross-checks / overlays** (boundaries, population, canonical city ids), not the name source.

### Extraction method (one-time seed, not a live dependency)
1. Run a single **Overpass** query per target city (bounded by the city's admin area or bbox), pulling nodes with `place`∈{suburb,neighbourhood,quarter} and their `name`, `name:he`, `name:en`, plus `@id` and lat/lon.
2. Drop entries missing `name:he` or `name:en`; hand-fix or fill the rest from Wikidata.
3. Curate: remove non-residential/duplicate points, merge obvious variants, sanity-check against the Tel Aviv municipal layer (for TLV) and Wikidata lists.
4. Freeze the result into a static seed file (JSON/SQL). **The app does not call Overpass at runtime** — this is build-time reference data.
5. Record attribution: "Neighborhood data © OpenStreetMap contributors, ODbL" (+ note CC0 for any Wikidata-sourced rows).

### Suggested data shape

```
City        { id, name_he, name_en, slug }                      // stable id = slug, e.g. "tel-aviv-yafo"
Neighborhood{ id, city_id, name_he, name_en, slug,
              osm_id?, wikidata_qid?, lat?, lon? }               // stable id = slug; osm_id/qid = provenance
```

Use your own stable slug/UUID as the primary key (the model's "stable id"), and keep `osm_id` / `wikidata_qid` as provenance so the seed can be re-derived or reconciled later.

### Rough V0 launch list

The audience is Israelis flying in for the election, landing at Ben Gurion (central, in Gush Dan). Weight the list toward Gush Dan metro (where most hosts and returning-diaspora ties are) plus the four named anchors.

| Tier | Cities | Rough neighborhood count (OSM/Wikidata order-of-magnitude) |
|---|---|---|
| **Anchors (required)** | Tel Aviv-Yafo, Jerusalem, Haifa, Be'er Sheva | ~75 / ~60 / ~35 / ~20 → **~190** |
| **High-traffic add (Gush Dan + metro)** | Ramat Gan, Givatayim, Herzliya, Petah Tikva, Rishon LeZion, Bat Yam / Holon, Netanya | ~15–35 each → **~120–150** |

- **V0 minimum:** the 4 anchors → ~**190 neighborhoods across 4 cities**.
- **Recommended V0:** ~**10–12 cities, ~300–350 neighborhoods** — enough to cover where an election-arrival crowd will realistically crash without ballooning curation effort. (Counts are order-of-magnitude from live OSM/Wikidata; finalize during extraction.)

## Answers to the ticket's four report questions

- **Recommended source:** OpenStreetMap `place=suburb/neighbourhood/quarter` nodes as the base, Wikidata (CC0) as gap-filler; gov.il/OSM for the City tier; CBS + Tel Aviv municipal portal as optional cross-checks.
- **Licensing verdict:** OSM = **ODbL 1.0** (free reuse; attribution + share-alike on redistributed derived DB — light, standard obligations for a seed list). Wikidata = **CC0** (no obligations). Both are compatible with a free civic app.
- **he/en names available:** **Yes.** OSM carries `name:he` + `name:en` on ~88% of Israeli neighborhood nodes (100% in the Tel Aviv sample); Wikidata carries he + en labels; CBS carries `Stat_Name` + `Stat_EnglishName` (but as statistical, not vernacular, names).
- **File written:** `/Users/itaysidis/Projects/electo-couch/docs/research/city-neighborhood-reference-data-source.md` (this file).

---

## Sources

[^ov-count]: Overpass API live query (2026-07-19), `place`∈{neighbourhood,suburb,quarter} within Israel (`ISO3166-1=IL`): total = **1,169** nodes. Endpoint: `https://overpass-api.de/api/interpreter`.
[^ov-both]: Same query filtered to nodes having **both** `name:he` and `name:en`: **1,031** nodes (~88%). Overpass API, 2026-07-19.
[^ov-tlv]: Overpass query over the Tel Aviv bounding box (32.03,34.74,32.13,34.82), `place`∈{neighbourhood,suburb,quarter}: **75** nodes, **75** with both `name:he`+`name:en`; sample: Jaffa/יפו, Ramat Aviv/רמת אביב, Sheinkin/שנקין, Shabazi/שבזי, HaTikva/התקווה — all `place=suburb`. 2026-07-19.
[^ov-copyright]: Overpass API response metadata: "The data included in this document is from www.openstreetmap.org. The data is made available under ODbL." (`osm3s.copyright`), 2026-07-19.
[^osm-forum]: OpenStreetMap Community Forum, "Neighborhoods" (Israel category): convention is `place=suburb` with `name`/`name:he`/`name:en`; "Some cities, like Jerusalem and Hadera, have a pretty complete set of neighborhoods already. Others, especially in the Merkaz, have almost no neighborhoods." https://community.openstreetmap.org/t/neighborhoods/62450
[^osm-wiki-nb]: OpenStreetMap Wiki, `Tag:place=neighbourhood`: hierarchy suburb > quarter > neighbourhood by size; `name=*` recommended. https://wiki.openstreetmap.org/wiki/Tag:place%3Dneighbourhood
[^odbl]: Open Data Commons Open Database License (ODbL) v1.0 — free to share/create/adapt; conditions: attribute, share-alike, keep open. https://opendatacommons.org/licenses/odbl/1-0/
[^wd-list]: Wikidata, "neighborhoods of Tel Aviv" (Q2916214) and member items e.g. Ramat Aviv Gimel (Q2904118), Tel Baruch (Q2777744) — items with multilingual (he/en) labels. https://www.wikidata.org/wiki/Q2916214
[^wd-neveshalom]: Wikidata, Neve Sha'anan / Neve Shalom (Q6966107) — neighborhood item with Hebrew and English Wikipedia sitelinks/labels. https://www.wikidata.org/wiki/Q6966107
[^wd-cc0]: Wikidata footer / licensing: "All structured data from the main, Property, Lexeme, and EntitySchema namespaces is available under the Creative Commons CC0 License." https://www.wikidata.org/wiki/Wikidata:Licensing
[^cbs-fields]: Israel CBS statistical areas 2022 GIS layer (published via ArcGIS Hub / IsraelData) — fields include `STAT11` (tract code), `Stat_Name` (Hebrew), `Stat_EnglishName` (English), `SHEM_YISHUV` (settlement), population fields. https://hub.arcgis.com/datasets/IsraelData::statistical-areas-2022/about
[^cbs-geo]: Israel Central Bureau of Statistics, geographic layers / GIS (שכבות גאוגרפיות): statistical-area polygons for census data. https://www.cbs.gov.il/he/Pages/geo-layers.aspx
[^moin]: Israel Ministry of Interior open-data portal — jurisdictional boundaries and geographic layers (גבולות שיפוט ושכבות גיאוגרפיות) for local authorities. https://gvulot-shiput-statutory-moinil.opendata.arcgis.com/
[^datagov-portal]: data.gov.il — central government open-data portal (CKAN), datasets from ministries and some local authorities. https://data.gov.il/
[^ogp-datagov]: Open Government Partnership, Israel commitment "Data.Gov (IL0018)": government undertakes to publish databases on data.gov.il "in formats enabling free downloading and processing, under an open usage license." https://www.opengovpartnership.org/members/israel/commitments/IL0018/
[^tlv-cat]: Tel Aviv-Yafo Open Data portal — categories incl. population distribution by neighborhood and GIS spatial layers. https://opendata.tel-aviv.gov.il/en/Pages/Category.aspx
[^tlv-poly]: Tel Aviv neighborhood polygon data (municipal GIS; also mirrored e.g. Kaggle "Tel Aviv neighborhood polygons"). https://opendata.tel-aviv.gov.il/
[^tlv-terms]: Tel Aviv-Yafo Open Data — terms/FAQ: data free to read, analyze and download; users may share and adapt with appropriate credit (CC-BY-style). https://opendata.tel-aviv.gov.il/en/pages/faq.aspx
