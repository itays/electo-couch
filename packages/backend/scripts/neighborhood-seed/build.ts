/**
 * Re-derives the frozen City → Neighborhood seed from OpenStreetMap.
 *
 *   bun run --filter @electo-couch/backend seed:build
 *
 * A one-time build step, not a runtime dependency (spec §8): it reads the
 * hand-curated launch list, harvests each city's `place` nodes, ways and
 * relations from Overpass,
 * and writes the result back into `data/neighborhoods/` for review. Committing
 * that output is what makes the vocabulary reproducible — the app only ever
 * reads the frozen files.
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

import { LOCATION_DATA_ATTRIBUTION } from '@electo-couch/types'

import { fetchPlaceElements } from './overpass'
import { buildSeed } from './transform'

import type { City } from '@electo-couch/types'
import type { OverpassElement } from './overpass'
import type { Curation } from './transform'

const DATA_DIR = join(import.meta.dir, '../../../../data/neighborhoods')

const read = <T>(name: string): T =>
  JSON.parse(readFileSync(join(DATA_DIR, name), 'utf8')) as T

const write = (name: string, value: unknown) =>
  writeFileSync(join(DATA_DIR, name), `${JSON.stringify(value, null, 2)}\n`)

const cities = read<City[]>('cities.json')
const curation = read<Curation>('curation.json')

const elementsByCitySlug: Record<string, OverpassElement[]> = {}
let osmTimestamp = ''

for (const city of cities) {
  if (city.osmRelationId === undefined) {
    throw new Error(`${city.slug} has no osmRelationId to harvest from`)
  }
  const harvest = await fetchPlaceElements(city.osmRelationId)
  elementsByCitySlug[city.slug] = harvest.elements
  osmTimestamp = harvest.osmTimestamp
  console.log(`${city.nameEn}: ${harvest.elements.length} place elements`)
}

const seed = buildSeed({ cities, elementsByCitySlug, curation })

write('neighborhoods.json', seed.neighborhoods)
write('manifest.json', {
  generatedAt: new Date().toISOString(),
  osmTimestamp,
  attribution: LOCATION_DATA_ATTRIBUTION,
  cityCount: seed.cities.length,
  neighborhoodCount: seed.neighborhoods.length,
  perCity: Object.fromEntries(
    seed.cities.map((city) => [
      city.slug,
      seed.neighborhoods.filter((n) => n.citySlug === city.slug).length,
    ]),
  ),
})

console.log(
  `\nSeeded ${seed.neighborhoods.length} neighborhoods across ${seed.cities.length} cities.`,
)
