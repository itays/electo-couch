import { expect, test } from 'vitest'

import { buildNeighborhoods, buildSeed } from './transform'

import type { City } from '@electo-couch/types'
import type { OverpassElement } from './overpass'

const telAviv: City = {
  slug: 'tel-aviv-yafo',
  nameHe: 'תל אביב-יפו',
  nameEn: 'Tel Aviv-Yafo',
  osmRelationId: 1382494,
}

const node = (
  id: number,
  tags: Record<string, string>,
  lat = 32.0568,
  lon = 34.7669,
): OverpassElement => ({ type: 'node', id, lat, lon, tags })

test('a bilingual OSM node becomes a Neighborhood in its city vocabulary', () => {
  const florentin = node(3245789, {
    place: 'suburb',
    name: 'פלורנטין',
    'name:he': 'פלורנטין',
    'name:en': 'Florentin',
  })

  expect(buildNeighborhoods(telAviv, [florentin])).toEqual([
    {
      slug: 'tel-aviv-yafo-florentin',
      citySlug: 'tel-aviv-yafo',
      nameHe: 'פלורנטין',
      nameEn: 'Florentin',
      osmType: 'node',
      osmId: 3245789,
      lat: 32.0568,
      lon: 34.7669,
    },
  ])
})

test('a neighborhood mapped as an area is seeded from its centre point', () => {
  // OSM Israel maps many neighborhoods — Florentin, Neve Tzedek, Kerem
  // HaTeimanim — only as ways or relations. Harvesting nodes alone would leave
  // the best-known parts of Tel Aviv out of the vocabulary entirely.
  const florentin: OverpassElement = {
    type: 'way',
    id: 817274798,
    center: { lat: 32.0553, lon: 34.7688 },
    tags: {
      place: 'suburb',
      'name:he': 'פלורנטין',
      'name:en': 'Florentin',
    },
  }

  expect(buildNeighborhoods(telAviv, [florentin])).toEqual([
    {
      slug: 'tel-aviv-yafo-florentin',
      citySlug: 'tel-aviv-yafo',
      nameHe: 'פלורנטין',
      nameEn: 'Florentin',
      osmType: 'way',
      osmId: 817274798,
      lat: 32.0553,
      lon: 34.7688,
    },
  ])
})

test('a node missing either display language is dropped, not half-seeded', () => {
  const hebrewOnly = node(1, {
    place: 'suburb',
    name: 'כרם התימנים',
    'name:he': 'כרם התימנים',
  })
  const englishOnly = node(2, { place: 'neighbourhood', 'name:en': 'Sarona' })
  const blankHebrew = node(3, {
    place: 'quarter',
    'name:he': '  ',
    'name:en': 'Neve Tzedek',
  })

  expect(
    buildNeighborhoods(telAviv, [hebrewOnly, englishOnly, blankHebrew]),
  ).toEqual([])
})

test('slugs are url-safe kebab-case derived from the English name', () => {
  const nodes = [
    ["Neve Sha'anan", 'tel-aviv-yafo-neve-shaanan'],
    ['Ramat Aviv Gimel', 'tel-aviv-yafo-ramat-aviv-gimel'],
    ['Kiryat Shalom (Salame)', 'tel-aviv-yafo-kiryat-shalom-salame'],
    ['Bavli — North', 'tel-aviv-yafo-bavli-north'],
    ['Nachalat Yitzchak ', 'tel-aviv-yafo-nachalat-yitzchak'],
  ] as const

  const seeded = buildNeighborhoods(
    telAviv,
    nodes.map(([nameEn], i) =>
      node(i, { place: 'suburb', 'name:he': 'שכונה', 'name:en': nameEn }),
    ),
  )

  expect(seeded.map((n) => n.slug)).toEqual(nodes.map(([, slug]) => slug))
})

test('the same neighborhood mapped twice in OSM is seeded once', () => {
  // OSM commonly carries both a `place=suburb` and a `place=neighbourhood`
  // node for one area; the vocabulary must offer the filter a single entry.
  const asSuburb = node(11, {
    place: 'suburb',
    'name:he': 'נווה צדק',
    'name:en': 'Neve Tzedek',
  })
  const asNeighbourhood = node(12, {
    place: 'neighbourhood',
    'name:he': 'נווה צדק',
    'name:en': 'Neve Tzedek',
  })

  const seeded = buildNeighborhoods(telAviv, [asSuburb, asNeighbourhood])

  expect(seeded).toHaveLength(1)
  expect(seeded[0]?.osmId).toBe(11)
})

const givatayim: City = {
  slug: 'givatayim',
  nameHe: 'גבעתיים',
  nameEn: 'Givatayim',
  osmRelationId: 1382923,
}

test('a curated exclusion keeps a mapped place out of the vocabulary', () => {
  const seed = buildSeed({
    cities: [telAviv],
    elementsByCitySlug: {
      'tel-aviv-yafo': [
        node(21, {
          place: 'suburb',
          'name:he': 'פלורנטין',
          'name:en': 'Florentin',
        }),
        node(22, {
          place: 'suburb',
          'name:he': 'נמל תל אביב',
          'name:en': 'Tel Aviv Port',
        }),
      ],
    },
    curation: {
      exclude: {
        'tel-aviv-yafo-tel-aviv-port': 'leisure district, nobody lives there',
      },
      add: [],
    },
  })

  expect(seed.neighborhoods.map((n) => n.slug)).toEqual([
    'tel-aviv-yafo-florentin',
  ])
})

test('a gap-filled neighborhood joins the city OSM under-covers', () => {
  const seed = buildSeed({
    cities: [telAviv, givatayim],
    elementsByCitySlug: { 'tel-aviv-yafo': [], givatayim: [] },
    curation: {
      exclude: {},
      add: [
        {
          slug: 'givatayim-borochov',
          citySlug: 'givatayim',
          nameHe: 'בורוכוב',
          nameEn: 'Borochov',
          wikidataQid: 'Q2740861',
        },
      ],
    },
  })

  expect(seed.neighborhoods).toEqual([
    {
      slug: 'givatayim-borochov',
      citySlug: 'givatayim',
      nameHe: 'בורוכוב',
      nameEn: 'Borochov',
      wikidataQid: 'Q2740861',
    },
  ])
})

test('one OSM area claimed by two cities is a build error until curated', () => {
  // A way is harvested by any city whose boundary it overlaps, so a
  // neighborhood straddling a municipal line lands in both — Jaffa's Ajami
  // shows up under Bat Yam. Only a human knows which side owns it.
  const ajami = {
    type: 'way' as const,
    id: 816911092,
    center: { lat: 32.0466, lon: 34.7531 },
    tags: { place: 'suburb', 'name:he': 'עג׳מי', 'name:en': 'Ajami' },
  }
  const batYam = { slug: 'bat-yam', nameHe: 'בת ים', nameEn: 'Bat Yam' }
  const claimedByBoth = {
    cities: [telAviv, batYam],
    elementsByCitySlug: {
      'tel-aviv-yafo': [ajami],
      'bat-yam': [ajami],
    },
  }

  expect(() =>
    buildSeed({ ...claimedByBoth, curation: { exclude: {}, add: [] } }),
  ).toThrow('816911092')

  // Curating the wrong side away settles it.
  const seed = buildSeed({
    ...claimedByBoth,
    curation: { exclude: { 'bat-yam-ajami': 'Ajami is in Jaffa' }, add: [] },
  })

  expect(seed.neighborhoods.map((n) => n.slug)).toEqual(['tel-aviv-yafo-ajami'])
})

test('an exclusion that no longer matches anything is a build error', () => {
  // Otherwise a rename upstream quietly readmits a place we deliberately cut.
  expect(() =>
    buildSeed({
      cities: [telAviv],
      elementsByCitySlug: { 'tel-aviv-yafo': [] },
      curation: {
        exclude: { 'tel-aviv-yafo-tel-aviv-port': 'leisure district' },
        add: [],
      },
    }),
  ).toThrow('tel-aviv-yafo-tel-aviv-port')
})

test('a gap-fill that OSM has since caught up on is a build error', () => {
  // Convex has no unique constraint, so a slug collision would import as two
  // rows sharing a primary key — the vocabulary must never leave here with one.
  expect(() =>
    buildSeed({
      cities: [telAviv],
      elementsByCitySlug: {
        'tel-aviv-yafo': [
          node(31, {
            place: 'suburb',
            'name:he': 'פלורנטין',
            'name:en': 'Florentin',
          }),
        ],
      },
      curation: {
        exclude: {},
        add: [
          {
            slug: 'tel-aviv-yafo-florentin',
            citySlug: 'tel-aviv-yafo',
            nameHe: 'פלורנטין',
            nameEn: 'Florentin',
            wikidataQid: 'Q2708499',
          },
        ],
      },
    }),
  ).toThrow('tel-aviv-yafo-florentin')
})

test('a gap-fill for a city not on the launch list is a build error', () => {
  expect(() =>
    buildSeed({
      cities: [telAviv],
      elementsByCitySlug: { 'tel-aviv-yafo': [] },
      curation: {
        exclude: {},
        add: [
          {
            slug: 'eilat-shahamon',
            citySlug: 'eilat',
            nameHe: 'שחמון',
            nameEn: 'Shahamon',
          },
        ],
      },
    }),
  ).toThrow('eilat')
})
