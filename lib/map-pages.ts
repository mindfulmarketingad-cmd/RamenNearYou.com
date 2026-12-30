import { isOpenPastTen } from './hours'
import { indexableListingPages, listingPath } from './listing-pages'
import { getBrothTypes, type Restaurant } from './restaurants'
import { STATE_CODE_TO_NAME, STATE_SLUG_TO_CODE } from './state-lookups'
import { stateAnchorId } from './state-top-ramen'
import { US_STATE_NEIGHBORS } from './us-neighbors'

export const MAP_SITE_ORIGIN = 'https://www.ramennearyou.com'
export const MAP_TITLE_MAX = 60
export const MAP_BRAND_SUFFIX = ' | Ramen Near You'
export const MAP_HUB_PATH = '/map'
export const MAP_HUB_TITLE = 'Ramen Restaurant Map | Find Ramen by State'
export const MAP_HUB_H1 = 'Ramen Restaurant Map'
export const MAP_HUB_DESCRIPTION =
  'Ramen restaurant map of the United States. Open a state map to see real shop pins, city filters, ratings, and listing pages.'

export type MapFaq = { q: string; a: string }

export type MapPin = {
  name: string
  href: string
  city: string
  citySlug: string
  stateCode: string
  lat: number
  lng: number
  rating: number | null
  reviewCount: number
  hours: Record<string, string[]> | null
  vegan: boolean
  priceRange?: string
  phone?: string
  website?: string
  text?: string
}

export type MapCityCount = { city: string; citySlug: string; count: number }

export type StateMapRecord = {
  slug: string
  name: string
  code: string
  listings: Restaurant[]
  pins: MapPin[]
  cities: MapCityCount[]
  hoursCount: number
  lateCount: number
  veganCount: number
  ratedCount: number
  brothCounts: Record<string, number>
  centroid: { lat: number; lng: number } | null
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function hashSlug(slug: string): number {
  let h = 0
  for (let i = 0; i < slug.length; i++) h = (h * 33 + slug.charCodeAt(i)) >>> 0
  return h
}

function pick<T>(slug: string, options: T[], offset = 0): T {
  return options[(hashSlug(slug) + offset) % options.length]
}

function listJoin(items: string[]): string {
  if (items.length === 0) return ''
  if (items.length === 1) return items[0]
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

function cityWord(count: number): string {
  return count === 1 ? 'city' : 'cities'
}

function shopWord(count: number): string {
  return count === 1 ? 'restaurant' : 'restaurants'
}

function toPin(r: Restaurant): MapPin | null {
  if (r.latitude == null || r.longitude == null) return null
  if (!Number.isFinite(r.latitude) || !Number.isFinite(r.longitude)) return null
  return {
    name: r.name,
    href: listingPath(r),
    city: r.city,
    citySlug: r.citySlug,
    stateCode: r.stateCode,
    lat: r.latitude,
    lng: r.longitude,
    rating: r.rating,
    reviewCount: r.reviewCount ?? 0,
    hours: r.hours,
    vegan: Boolean(r.amenities?.veganOptions),
    priceRange: r.priceRange || undefined,
    phone: r.phone || undefined,
    website: r.website || undefined,
    text: `${r.name} ${r.description ?? ''} ${r.subtypes ?? ''}`,
  }
}

function cityCounts(listings: Restaurant[]): MapCityCount[] {
  const map = new Map<string, MapCityCount>()
  for (const r of listings) {
    const key = r.citySlug
    const entry = map.get(key)
    if (entry) entry.count++
    else map.set(key, { city: r.city, citySlug: r.citySlug, count: 1 })
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.city.localeCompare(b.city))
}

function centroidOf(pins: MapPin[]): { lat: number; lng: number } | null {
  if (pins.length === 0) return null
  const lat = pins.reduce((sum, pin) => sum + pin.lat, 0) / pins.length
  const lng = pins.reduce((sum, pin) => sum + pin.lng, 0) / pins.length
  return { lat, lng }
}

let cache: StateMapRecord[] | null = null

export function getStateMapRecords(): StateMapRecord[] {
  if (cache) return cache
  const byState = new Map<string, Restaurant[]>()
  for (const r of indexableListingPages()) {
    const list = byState.get(r.stateSlug)
    if (list) list.push(r)
    else byState.set(r.stateSlug, [r])
  }

  cache = [...byState.entries()]
    .map(([slug, listings]) => {
      const sorted = [...listings].sort(
        (a, b) => a.city.localeCompare(b.city) || (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name),
      )
      const pins = sorted.map(toPin).filter((pin): pin is MapPin => pin != null)
      const brothCounts: Record<string, number> = {}
      let hoursCount = 0
      let lateCount = 0
      let veganCount = 0
      let ratedCount = 0
      for (const r of sorted) {
        if (r.hours && Object.keys(r.hours).length > 0) hoursCount++
        if (isOpenPastTen(r.hours)) lateCount++
        if (r.amenities?.veganOptions) veganCount++
        if (r.rating != null) ratedCount++
        for (const type of getBrothTypes(r)) {
          if (type === 'Vegan') continue
          brothCounts[type] = (brothCounts[type] ?? 0) + 1
        }
      }
      const code = sorted[0]?.stateCode ?? STATE_SLUG_TO_CODE[slug] ?? ''
      return {
        slug,
        name: STATE_CODE_TO_NAME[code] ?? sorted[0]?.state ?? slug,
        code,
        listings: sorted,
        pins,
        cities: cityCounts(sorted),
        hoursCount,
        lateCount,
        veganCount,
        ratedCount,
        brothCounts,
        centroid: centroidOf(pins),
      }
    })
    .filter((record) => record.listings.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name))

  return cache
}

export function getStateMapRecord(slug: string): StateMapRecord | null {
  return getStateMapRecords().find((record) => record.slug === slug) ?? null
}

export function stateMapPath(slug: string): string {
  return `${MAP_HUB_PATH}/${slug}`
}

export function stateMapCanonical(slug: string): string {
  return `${MAP_SITE_ORIGIN}${stateMapPath(slug)}`
}

export function stateMapH1(stateName: string): string {
  return `Map of Ramen Restaurants in ${stateName}`
}

export function stateMapTitle(stateName: string): string {
  const core = stateMapH1(stateName)
  const branded = `${core}${MAP_BRAND_SUFFIX}`
  return branded.length <= MAP_TITLE_MAX ? branded : core
}

export function notableBroths(record: StateMapRecord): Array<{ type: string; count: number }> {
  return Object.entries(record.brothCounts)
    .filter(([, count]) => count >= 2)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([type, count]) => ({ type, count }))
}

export function topRatedListing(record: StateMapRecord): Restaurant | null {
  const rated = record.listings.filter((r) => r.rating != null)
  if (rated.length === 0) return null
  return [...rated].sort(
    (a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0) || a.name.localeCompare(b.name),
  )[0]
}

export function mostReviewedListing(record: StateMapRecord): Restaurant | null {
  const reviewed = record.listings.filter((r) => (r.reviewCount ?? 0) > 0)
  if (reviewed.length === 0) return null
  return [...reviewed].sort(
    (a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0) || (b.rating ?? 0) - (a.rating ?? 0) || a.name.localeCompare(b.name),
  )[0]
}

export function neighboringMapStates(slug: string): StateMapRecord[] {
  const live = new Map(getStateMapRecords().map((record) => [record.slug, record]))
  return (US_STATE_NEIGHBORS[slug] ?? [])
    .map((neighbor) => live.get(neighbor))
    .filter((record): record is StateMapRecord => record != null)
}

export function stateHubAnchor(slug: string): string {
  return `/#${stateAnchorId(slug)}`
}

function topCityPhrase(record: StateMapRecord, limit = 3): string {
  return listJoin(
    record.cities.slice(0, limit).map((city) => `${city.city} (${city.count})`),
  )
}

function brothPhrase(record: StateMapRecord): string | null {
  const broths = notableBroths(record)
  if (broths.length === 0) return null
  return listJoin(broths.slice(0, 3).map((item) => `${item.type} (${item.count} listings)`))
}

export function stateMapMetaDescription(record: StateMapRecord): string {
  const top = record.cities[0]
  const late =
    record.lateCount > 0
      ? ` ${record.lateCount} stay open past 10 PM on at least one day.`
      : ''
  const cityBit = top ? ` ${top.city} has ${top.count} of them.` : ''
  const text = `Map of ramen restaurants in ${record.name}: ${record.pins.length} mapped ${shopWord(record.pins.length)} in ${record.cities.length} ${cityWord(record.cities.length)}.${cityBit}${late} Open a pin for the listing page.`
  return text.replace(/\s+/g, ' ').trim().slice(0, 160)
}

function fitIntro(paragraphs: string[], extras: string[]): string {
  const used = [...paragraphs]
  let text = used.join('\n\n')
  let extraIndex = 0
  while (wordCount(text) < 120 && extraIndex < extras.length) {
    used[used.length - 1] = `${used[used.length - 1]} ${extras[extraIndex]}`
    extraIndex++
    text = used.join('\n\n')
  }
  while (wordCount(text) > 200 && used.length > 1) {
    used.pop()
    text = used.join('\n\n')
  }
  return text
}

export function stateMapIntro(record: StateMapRecord): string {
  const n = record.listings.length
  const mapped = record.pins.length
  const cities = record.cities.length
  const top = topCityPhrase(record)
  const broths = brothPhrase(record)
  const lead = pick(record.slug, [
    `This map of ramen restaurants in ${record.name} plots ${mapped} ${shopWord(mapped)} from the RamenNearYou directory.`,
    `Use this map of ramen restaurants in ${record.name} to see where ${mapped} listed ${shopWord(mapped)} sit across the state.`,
    `The map of ramen restaurants in ${record.name} below uses the same listing data as the rest of this site, with ${mapped} ${shopWord(mapped)} that have coordinates.`,
  ])
  const coverage = pick(
    record.slug,
    [
      `Those shops are spread across ${cities} ${cityWord(cities)}. ${top ? `${top} ${record.cities.length === 1 ? 'is' : 'lead'} the count.` : ''}`.trim(),
      `${record.name} currently has listings in ${cities} ${cityWord(cities)}. The largest groups are ${top || 'listed below'}.`,
      `City coverage is ${cities} ${cityWord(cities)}. ${top ? `The biggest clusters are ${top}.` : ''}`.trim(),
    ],
    1,
  )
  const styleBits: string[] = []
  if (broths) {
    styleBits.push(`Where the listing text or categories name a style, the directory currently tags ${broths}.`)
  }
  if (record.veganCount > 0) {
    styleBits.push(`${record.veganCount} ${shopWord(record.veganCount)} list vegan options.`)
  }
  if (styleBits.length === 0) {
    styleBits.push(`Style tags are thin in the current ${record.name} data, so this page sticks to names, cities, ratings, and hours.`)
  }
  const hoursBit =
    record.hoursCount > 0
      ? `${record.hoursCount} of ${n} listings include hours. ${
          record.lateCount > 0
            ? `${record.lateCount} stay open past 10 PM on at least one day, based on the posted hours.`
            : `None of the posted hours stay open past 10 PM.`
        }`
      : `Hours are missing for the current ${record.name} listings, so the map does not offer an hours filter.`
  const ratingBit =
    record.ratedCount > 0
      ? `${record.ratedCount} listings include a Google rating. Pins and the list show that rating only when the listing has one.`
      : `Ratings are missing for these listings, so pins show the shop name and city only.`
  const how = pick(
    record.slug,
    [
      `Filter by city to narrow the pins, or use Open now when hours are posted. Each pin and each name in the list opens the restaurant page, with address, hours, and directions.`,
      `Use the city filter to focus the map. Open a pin for the shop name, city, and rating when we have it, then follow the listing link for the full page.`,
      `The list under the map is plain HTML, so you can scan every ${record.name} listing even if the map tiles are slow to load. Names link to the individual restaurant pages.`,
    ],
    2,
  )
  const related = `The homepage still carries the ${record.name} top-rated list. Nearby state maps, when those states have listings, are linked after the directory list.`

  return fitIntro(
    [
      `${lead} ${coverage}`,
      `${styleBits.join(' ')} ${hoursBit} ${ratingBit}`,
      `${how} ${related}`,
    ],
    [
      `Every pin uses the latitude and longitude stored on the listing.`,
      `No shop is added to this map unless it already has a live listing page.`,
      `Counts on this page come from the current directory and will change after the next data update.`,
    ],
  )
}

export function stateMapFaqs(record: StateMapRecord): MapFaq[] {
  const n = record.listings.length
  const mapped = record.pins.length
  const topCities = record.cities.slice(0, 3)
  const topRated = topRatedListing(record)
  const mostReviewed = mostReviewedListing(record)
  const broths = notableBroths(record)
  const faqs: MapFaq[] = [
    {
      q: `How many ramen restaurants are mapped in ${record.name}?`,
      a: `${mapped} ramen ${shopWord(mapped)} in ${record.name} ${mapped === 1 ? 'is' : 'are'} on this map. The directory lists ${n} ${shopWord(n)} with live pages in ${record.cities.length} ${cityWord(record.cities.length)}.`,
    },
    {
      q: `Which cities have the most ramen restaurants in ${record.name}?`,
      a:
        topCities.length === 0
          ? `The current ${record.name} listings do not include city names.`
          : `${listJoin(topCities.map((city) => `${city.city} (${city.count})`))} ${topCities.length === 1 ? 'has' : 'have'} the most ramen listings in ${record.name} right now.`,
    },
  ]

  if (record.hoursCount > 0) {
    faqs.push({
      q: `Are any ramen restaurants in ${record.name} open late?`,
      a:
        record.lateCount > 0
          ? `${record.lateCount} ${record.name} ${shopWord(record.lateCount)} stay open past 10 PM on at least one day, according to the posted hours. ${record.hoursCount} listings include hours, so you can also use the Open now filter on this page.`
          : `None of the ${record.hoursCount} ${record.name} listings with hours stay open past 10 PM. Hours are posted for ${record.hoursCount} of ${n} shops.`,
    })
  } else {
    faqs.push({
      q: `Do the ${record.name} ramen listings include hours?`,
      a: `The current ${record.name} listings do not include hours, so this map cannot say which shops are open late or open now.`,
    })
  }

  if (broths.length > 0) {
    faqs.push({
      q: `Which ramen styles show up in ${record.name} listings?`,
      a: `The listing names, descriptions, and categories currently tag ${listJoin(broths.map((item) => `${item.type} (${item.count})`))}. Other shops may serve those styles without naming them in the listing text.`,
    })
  } else if (record.veganCount > 0) {
    faqs.push({
      q: `Do any ramen restaurants in ${record.name} list vegan options?`,
      a: `${record.veganCount} of ${n} ${record.name} listings mark vegan options. Named broth styles are rare in the current listing text for this state.`,
    })
  }

  if (topRated) {
    faqs.push({
      q: `Which ramen restaurant in ${record.name} has the highest rating on this map?`,
      a: `${topRated.name} in ${topRated.city} is listed at ${topRated.rating?.toFixed(1)}${
        topRated.reviewCount > 0 ? ` from ${topRated.reviewCount.toLocaleString('en-US')} Google reviews` : ''
      }. Ratings can change after the next data update.`,
    })
  } else if (mostReviewed) {
    faqs.push({
      q: `Which ${record.name} ramen listing has the most Google reviews?`,
      a: `${mostReviewed.name} in ${mostReviewed.city} has ${mostReviewed.reviewCount.toLocaleString('en-US')} Google reviews in the current data.`,
    })
  }

  faqs.push({
    q: `How do I open a restaurant from the ${record.name} ramen map?`,
    a: `Tap a pin to see the shop name, city, and rating when a rating is stored. The pin and the matching name in the list both open the listing page at its original city, state, and restaurant URL.`,
  })

  return faqs.slice(0, 6)
}

export function hubIntro(): string {
  const records = getStateMapRecords()
  const listings = records.reduce((sum, record) => sum + record.listings.length, 0)
  const mapped = records.reduce((sum, record) => sum + record.pins.length, 0)
  const top = [...records].sort((a, b) => b.listings.length - a.listings.length).slice(0, 3)
  return `This ramen restaurant map covers ${listings.toLocaleString('en-US')} listed shops in ${records.length} states. ${mapped.toLocaleString('en-US')} of those shops have coordinates and appear as pins. Open a state to see the local map, city filter, and listing links. The largest state maps right now are ${listJoin(top.map((record) => `${record.name} (${record.listings.length})`))}.`
}

export function hubFaqs(): MapFaq[] {
  const records = getStateMapRecords()
  const listings = records.reduce((sum, record) => sum + record.listings.length, 0)
  const mapped = records.reduce((sum, record) => sum + record.pins.length, 0)
  const top = [...records].sort((a, b) => b.listings.length - a.listings.length)[0]
  return [
    {
      q: 'What does the ramen restaurant map show?',
      a: `The hub map marks each state that has listings. Open a state map to see the individual restaurant pins, city filter, and links to listing pages. ${mapped.toLocaleString('en-US')} shops currently have coordinates.`,
    },
    {
      q: 'How many states have ramen restaurant maps?',
      a: `${records.length} states have at least one live listing, so each of those states has a /map page. States with no listings are left off the grid.`,
    },
    {
      q: 'Which state has the most ramen restaurants on the map?',
      a: top
        ? `${top.name} currently has the most listings, with ${top.listings.length} shops across ${top.cities.length} ${cityWord(top.cities.length)}.`
        : 'No state listings are available in the current directory.',
    },
    {
      q: 'Do the map pins use real restaurant locations?',
      a: `Yes. Pins use the latitude and longitude stored on each listing. The directory currently maps ${mapped.toLocaleString('en-US')} of ${listings.toLocaleString('en-US')} live listing pages.`,
    },
    {
      q: 'Can I filter a state map by city?',
      a: 'Yes. Each state map includes a city filter. When hours are posted, you can also limit the pins to shops that are open now.',
    },
  ]
}

export function hubMetaDescription(): string {
  return MAP_HUB_DESCRIPTION
}
