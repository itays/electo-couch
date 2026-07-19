# Location is a controlled vocabulary; availability is free text

A Posting's **Neighborhood** comes from a controlled, seeded `City → Neighborhood` vocabulary (stable ids, Hebrew + English names), but its availability is a single **free-text when-note** with no structured dates. This asymmetry is deliberate.

**Why location is structured:** the core browse UX is *filter by neighborhood*, and i18n/RTL (Hebrew) is a hard requirement. Free-text locations fragment the filter ("Florentin" vs "florentine" vs "פלורנטין") and break cross-language matching. A controlled vocabulary is the only thing that makes neighborhood filtering and bilingual display reliable. (Data source evaluated separately — OpenStreetMap + Wikidata; see `docs/research/city-neighborhood-reference-data-source.md`.)

**Why time is *not* structured:** the app is an introducer, not a booking engine, so a date range powers no hard constraint — there is no availability calendar and no double-booking to prevent; people settle exact nights in chat. The event also collapses the date space (everyone means a few nights around 27 Oct), so a structured range carries almost no information, and free text sidesteps he/en date-formatting. The accepted cost: no "filter hosts by my exact dates" — judged low-value given scarce supply, and cheap to add later if needed.
