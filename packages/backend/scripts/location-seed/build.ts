import { writeFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'

import { buildLocations } from './transform'

import type { GovIlLocality, OsmNameOverlay } from './transform'

const DATA_DIR = resolve(import.meta.dir, '../../../../data/localities')
const localities = (await Bun.file(
  join(DATA_DIR, 'gov-il-localities.json'),
).json()) as GovIlLocality[]
const overlaySource = (await Bun.file(
  join(DATA_DIR, 'osm-name-overlays.json'),
).json()) as {
  osmTimestamp: string
  locations: OsmNameOverlay[]
}
const locationsPath = join(DATA_DIR, 'locations.json')
const locationsFile = Bun.file(locationsPath)
const existingLocations = (await locationsFile.exists())
  ? ((await locationsFile.json()) as ReturnType<typeof buildLocations>)
  : []
const locations = buildLocations(
  localities,
  overlaySource.locations,
  existingLocations,
)

assertDisplayNames(locations)

const manifest = {
  govIlRows: localities.length,
  locationRows: locations.length,
  osmOverlayRows: overlaySource.locations.length,
  osmCoveragePercent: Number(
    ((overlaySource.locations.length / localities.length) * 100).toFixed(2),
  ),
  osmTimestamp: overlaySource.osmTimestamp,
}

await Promise.all([
  writeJson(locationsPath, locations),
  writeJson(join(DATA_DIR, 'manifest.json'), manifest),
])
await formatJson(locationsPath)

console.log(
  `Built ${locations.length} Locations (${manifest.osmCoveragePercent}% OSM English-name coverage).`,
)

function assertDisplayNames(rows: typeof locations) {
  const expected = new Map([
    [7900, 'Petah Tikva'],
    [8300, 'Rishon LeZion'],
    [6300, 'Givatayim'],
    [6400, 'Herzliya'],
    [6100, 'Bnei Brak'],
    [8000, 'Safed'],
    [7600, 'Acre'],
    [1200, 'Modiin-Maccabim-Reut'],
  ])

  for (const [govIlCode, nameEn] of expected) {
    const row = rows.find((location) => location.govIlCode === govIlCode)
    if (row?.nameEn !== nameEn) {
      throw new Error(
        `Location ${govIlCode} should render as ${nameEn}, received ${row?.nameEn ?? 'nothing'}.`,
      )
    }
  }
}

function writeJson(path: string, value: unknown) {
  return writeFile(path, `${JSON.stringify(value, null, 2)}\n`, 'utf8')
}

async function formatJson(path: string) {
  const biomePath = resolve(
    import.meta.dir,
    '../../../../node_modules/.bin/biome',
  )
  const formatter = Bun.spawn([biomePath, 'format', '--write', path], {
    stdout: 'inherit',
    stderr: 'inherit',
  })

  if ((await formatter.exited) !== 0) {
    throw new Error(`Could not format generated Location seed: ${path}`)
  }
}
