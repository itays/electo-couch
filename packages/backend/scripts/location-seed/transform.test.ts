import { describe, expect, test } from 'vitest'

import { buildLocations } from './transform'

import type { GovIlLocality, OsmNameOverlay } from './transform'

describe('Location seed identity', () => {
  test('keeps the existing slug when an English display name changes', () => {
    const localities = localityFixture()
    const first = buildLocations(localities, [overlay('Old Town')])
    const refreshed = buildLocations(
      localities,
      [overlay('Corrected Town')],
      first,
    )

    expect(
      refreshed.find((location) => location.govIlCode === 1),
    ).toMatchObject({
      nameEn: 'Corrected Town',
      slug: 'old-town',
    })
  })

  test('uses the curated CBS English name for gov.il code 1347', () => {
    const localities = localityFixture()
    localities[0] = { id: 1347, hebrew: 'קצר א-סר', english: '' }

    expect(
      buildLocations(localities, []).find(
        (location) => location.govIlCode === 1347,
      ),
    ).toMatchObject({
      nameEn: 'Qasr A-Sir',
      slug: 'qasr-a-sir',
    })
  })
})

function localityFixture(): GovIlLocality[] {
  return Array.from({ length: 1310 }, (_, index) => ({
    id: index + 1,
    hebrew: `יישוב ${index + 1}`,
    english: `PLACE ${index + 1}`,
  }))
}

function overlay(nameEn: string): OsmNameOverlay {
  return { nameHe: 'יישוב 1', nameEn, osmId: 1 }
}
