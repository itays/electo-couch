/**
 * The thin network layer of the seed pipeline. Runs at build time only — spec
 * §8 is explicit that the app never reaches Overpass while serving.
 */

const ENDPOINT = 'https://overpass-api.de/api/interpreter'

const USER_AGENT =
  'electo-couch-neighborhood-seed/1.0 (https://github.com/itays/electo-couch)'

/** Israeli neighborhoods are tagged across all three; query the lot. */
const PLACE_VALUES = ['suburb', 'neighbourhood', 'quarter'] as const

/** A `place` element as Overpass returns it under `out center`. */
export type OverpassElement = {
  type: 'node' | 'way' | 'relation'
  id: number
  /** Set on nodes. */
  lat?: number
  lon?: number
  /** Set on ways and relations, by `out center`. */
  center?: { lat: number; lon: number }
  tags: Record<string, string>
}

export type OverpassHarvest = {
  elements: OverpassElement[]
  /** The OSM base timestamp the answer was derived from — pipeline provenance. */
  osmTimestamp: string
}

/**
 * Every `place` element inside a city's administrative boundary. The area id is
 * the OSM convention: relation id offset into the area id space.
 *
 * Nodes, ways *and* relations, because Israeli mappers use all three and the
 * sets barely overlap — Tel Aviv's node layer has Ramat Aviv but not Florentin,
 * and its area layer the reverse. `out center` reduces each area to one point,
 * which is all the vocabulary stores.
 */
export async function fetchPlaceElements(
  osmRelationId: number,
): Promise<OverpassHarvest> {
  const place = `["place"~"^(${PLACE_VALUES.join('|')})$"]`
  const query = `[out:json][timeout:180];
area(${3600000000 + osmRelationId})->.city;
(node${place}(area.city);way${place}(area.city);relation${place}(area.city););
out center;`

  const body = await post(query)
  return {
    elements: body.elements,
    osmTimestamp: body.osm3s.timestamp_osm_base,
  }
}

type OverpassResponse = {
  osm3s: { timestamp_osm_base: string }
  elements: OverpassElement[]
}

/**
 * Deliberately patient: a run harvests every city in one process, so giving up
 * on the ninth city throws away the eight before it and costs the public
 * instance a whole second run. At the 90s cap this waits ~25 minutes for one
 * city before conceding, which is cheaper for everyone than starting over.
 */
const MAX_ATTEMPTS = 20

/** Comfortably past the `[timeout:180]` the query itself asks Overpass for. */
const REQUEST_TIMEOUT_MS = 200_000

/**
 * The public Overpass instance sheds load by returning 429/504 rather than
 * queueing, so a seed run has to be patient rather than fast.
 */
async function post(query: string, attempt = 1): Promise<OverpassResponse> {
  const response = await fetch(ENDPOINT, {
    method: 'POST',
    // Overpass answers 406 to an unidentified client; identify the project so
    // its operators can see who is asking and reach us if a run misbehaves.
    headers: { 'User-Agent': USER_AGENT },
    body: new URLSearchParams({ data: query }),
    // A request queued behind a busy dispatcher holds the socket open with no
    // answer and no error; without this the run hangs rather than retrying.
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  }).catch((cause: unknown) => {
    if (attempt >= MAX_ATTEMPTS) throw cause
    return null
  })
  if (response === null) return backoff(query, attempt)

  if (response.ok) {
    const text = await response.text()
    // A busy dispatcher answers 200 with an HTML error page, not JSON.
    if (!text.startsWith('{')) {
      if (attempt >= MAX_ATTEMPTS) throw new Error(`Overpass: ${text.trim()}`)
      return backoff(query, attempt)
    }
    return JSON.parse(text) as OverpassResponse
  }

  if (attempt >= MAX_ATTEMPTS) {
    throw new Error(`Overpass ${response.status}: ${await response.text()}`)
  }
  return backoff(query, attempt)
}

async function backoff(query: string, attempt: number) {
  const seconds = Math.min(90, 15 * attempt)
  console.warn(`  Overpass busy, retrying in ${seconds}s…`)
  await new Promise((resolve) => setTimeout(resolve, seconds * 1000))
  return post(query, attempt + 1)
}
