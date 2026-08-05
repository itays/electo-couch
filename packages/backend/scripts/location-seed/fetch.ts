import { mkdir, writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import { compactOsmNames } from './transform'

import type { GovIlLocality, OsmElement } from './transform'

const DATASTORE_URL = 'https://data.gov.il/api/3/action/datastore_search'
const RESOURCE_ID = '5c78e9fa-c2e2-4771-93ff-7f400a12f7ba'
const OVERPASS_ENDPOINTS = [
  'https://overpass.kumi.systems/api/interpreter',
  'https://overpass-api.de/api/interpreter',
]
const DATA_DIR = resolve(import.meta.dir, '../../../../data/localities')

const govResponse = await fetch(
  `${DATASTORE_URL}?${new URLSearchParams({
    resource_id: RESOURCE_ID,
    limit: '2000',
  })}`,
)
if (!govResponse.ok) {
  throw new Error(`data.gov.il returned HTTP ${govResponse.status}.`)
}

const govBody = (await govResponse.json()) as {
  result?: { records?: Record<string, unknown>[] }
}
const localities = (govBody.result?.records ?? []).map(toGovIlLocality)
const overpass = await fetchOsmPlaces()
const overlays = compactOsmNames(localities, overpass.elements)

await mkdir(DATA_DIR, { recursive: true })
await Promise.all([
  writeJson(join(DATA_DIR, 'gov-il-localities.json'), localities),
  writeJson(join(DATA_DIR, 'osm-name-overlays.json'), {
    osmTimestamp: overpass.osmTimestamp,
    locations: overlays,
  }),
])

console.log(
  `Fetched ${localities.length} gov.il rows and ${overlays.length} OSM name overlays.`,
)

function toGovIlLocality(record: Record<string, unknown>): GovIlLocality {
  const id = Number(record.סמל_ישוב ?? record.שורה)
  const hebrew = String(record.שם_ישוב ?? record.שם_ישוב_למ_ס ?? '').trim()
  const english = String(record.שם_ישוב_לועזי ?? '').trim()

  return { id, hebrew, english }
}

async function fetchOsmPlaces(): Promise<{
  osmTimestamp: string
  elements: OsmElement[]
}> {
  // The bbox covers every registry Location, including rows outside Israel's
  // OSM administrative boundary. Exact Hebrew-name matching to the gov.il
  // spine is what decides which returned nodes are kept.
  const query = `[out:json][timeout:180];node["place"]["name:he"]["name:en"](29.3,34.2,33.5,35.95);out tags;`
  let lastError: unknown

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          'User-Agent':
            'electo-couch-location-seed/1.0 (https://github.com/itays/electo-couch)',
        },
        body: new URLSearchParams({ data: query }),
        signal: AbortSignal.timeout(240_000),
      })
      if (!response.ok) {
        throw new Error(`Overpass returned HTTP ${response.status}.`)
      }

      const body = (await response.json()) as {
        osm3s?: { timestamp_osm_base?: string }
        elements?: OsmElement[]
      }
      const osmTimestamp = body.osm3s?.timestamp_osm_base
      if (!osmTimestamp || !body.elements) {
        throw new Error('Overpass returned an incomplete response.')
      }

      return { osmTimestamp, elements: body.elements }
    } catch (error) {
      lastError = error
    }
  }

  throw lastError
}

function writeJson(path: string, value: unknown) {
  return writeFile(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
}
