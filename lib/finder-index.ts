// Build-time only. Turns scraped listings into the rows the homepage
// searches in the browser (lib/search-places.ts).

import { restaurants, type Restaurant } from './restaurants'
import { listingHrefForRestaurant } from './listing-pages'
import { staticFilterKeys } from './restaurant-filters'
import { ramenTier } from './ramen-relevance'
import { isOpenPastTen } from './hours'
import { normalize, rank, type SearchPlace } from './search-places'

export type FinderPlace = SearchPlace & {
  blurb?: string
  nb?: string
  /** Google star counts, when the scrape included them. Not review text. */
  rs?: Record<string, number>
  /** Google Place ID, used for reviews and Maps links. */
  pid?: string
  /** Restaurant menu URL when the scrape included one. */
  menu?: string
  /** Amenity / service labels for the detail drawer and compare view. */
  am?: string[]
  /** Two or three highlight tags for result cards. */
  tg?: string[]
}

function lateAnyDay(hours: Restaurant['hours']): boolean {
  return isOpenPastTen(hours)
}

/** Takeout plus a casual, reservation-light room — the closest stand-in for a fast lunch. */
export function isQuickLunch(r: Restaurant): boolean {
  const a = r.amenities
  if (!a?.takeout) return false
  if (!a.dineIn) return true
  return Boolean(a.casual) && !a.acceptsReservations
}

const AMENITY_LABELS: Array<[keyof Restaurant['amenities'], string]> = [
  ['dineIn', 'Dine-in'],
  ['takeout', 'Takeout'],
  ['delivery', 'Delivery'],
  ['parking', 'Parking'],
  ['vegetarianOptions', 'Vegetarian options'],
  ['veganOptions', 'Vegan options'],
  ['outdoorSeating', 'Outdoor seating'],
  ['wheelchairAccessible', 'Wheelchair accessible'],
  ['acceptsReservations', 'Reservations'],
  ['alcohol', 'Serves alcohol'],
  ['familyFriendly', 'Family-friendly'],
  ['casual', 'Casual'],
]

export function amenityLabels(r: Restaurant): string[] {
  const a = r.amenities
  if (!a) return []
  return AMENITY_LABELS.filter(([key]) => a[key]).map(([, label]) => label)
}

export function highlightTags(r: Restaurant, keys: Iterable<string>): string[] {
  const keySet = keys instanceof Set ? keys : new Set(keys)
  const tags: string[] = []
  const push = (label: string) => {
    if (!label || tags.includes(label) || tags.length >= 3) return
    tags.push(label)
  }
  if (keySet.has('tonkotsu')) push('Tonkotsu')
  if (keySet.has('spicy-miso')) push('Spicy')
  if (keySet.has('miso')) push('Miso')
  if (keySet.has('shoyu')) push('Shoyu')
  if (keySet.has('tsukemen')) push('Tsukemen')
  if (r.amenities?.veganOptions) push('Vegan options')
  else if (r.amenities?.vegetarianOptions) push('Vegetarian')
  if (r.amenities?.outdoorSeating) push('Outdoor seating')
  if (r.amenities?.takeout) push('Takeout')
  if (r.amenities?.delivery) push('Delivery')
  if (r.amenities?.parking) push('Parking')
  const subtype = (r.subtypes ?? '').split(',')[0]?.trim()
  if (subtype && !/^ramen restaurant$/i.test(subtype)) push(subtype)
  return tags
}

function haystack(r: Restaurant): string {
  return normalize(`${r.name} ${r.subtypes ?? ''} ${r.county ?? ''} ${(r.description ?? '').slice(0, 80)}`)
}

let cached: FinderPlace[] | null = null

export function buildFinderIndex(): FinderPlace[] {
  if (cached) return cached
  const rows: FinderPlace[] = []
  for (const r of restaurants) {
    if (r.businessStatus === 'CLOSED_PERMANENTLY') continue
    if (r.latitude == null || r.longitude == null || !r.name) continue
    const keys = new Set(staticFilterKeys(r))
    if (lateAnyDay(r.hours)) keys.add('open-late')
    // Mood matching treats every takeout shop as quick lunch. The finder chip
    // uses the tighter casual / reservation-light definition instead.
    keys.delete('quick-lunch')
    if (isQuickLunch(r)) keys.add('quick-lunch')
    if (r.amenities?.vegetarianOptions) keys.add('vegetarian')
    if (r.amenities?.veganOptions) keys.add('vegan')
    if (r.priceRange === '$$') keys.add('price-2')
    if (r.priceRange === '$') keys.add('budget')
    const row: FinderPlace = {
      n: r.name,
      h: listingHrefForRestaurant(r) ?? '/',
      c: r.city,
      s: r.stateCode,
      la: Math.round(r.latitude * 1e5) / 1e5,
      lo: Math.round(r.longitude * 1e5) / 1e5,
      r: r.rating,
      rc: r.reviewCount ?? 0,
      k: [...keys],
      x: ramenTier(r),
      q: haystack(r),
    }
    if (r.postalCode) row.z = r.postalCode
    if (r.address) row.a = r.address
    if (r.phone) row.tel = r.phone
    if (r.website) row.w = r.website
    if (r.photo) row.ph = r.photo
    if (r.priceRange) row.p = r.priceRange
    if (r.hours && Object.keys(r.hours).length) row.hr = r.hours
    const type = (r.subtypes ?? '').split(',')[0]?.trim()
    if (type) row.t = type
    if (r.county) row.nb = r.county
    const blurb = (r.description || '').replace(/\s+/g, ' ').trim()
    if (blurb) row.blurb = blurb
    if (r.reviewsPerScore && Object.keys(r.reviewsPerScore).length) row.rs = r.reviewsPerScore
    if (r.placeId) row.pid = r.placeId
    if (r.menuLink) row.menu = r.menuLink
    const amenities = amenityLabels(r)
    if (amenities.length) row.am = amenities
    const tags = highlightTags(r, keys)
    if (tags.length) row.tg = tags
    rows.push(row)
  }
  cached = rows
  return rows
}

export function curateHome(places: FinderPlace[], limit = 9): FinderPlace[] {
  const ranked = rank(places, null, 'rating')
  const preferred = ranked.filter((p) => p.x >= 1)
  const pool = preferred.length >= limit ? preferred : ranked
  const out: FinderPlace[] = []
  const perCity = new Map<string, number>()
  for (const place of pool) {
    const key = `${place.c}|${place.s}`
    const used = perCity.get(key) ?? 0
    if (used >= 2) continue
    perCity.set(key, used + 1)
    out.push(place)
    if (out.length >= limit) break
  }
  return out
}

export type CityChip = { label: string; query: string; count: number }

export function popularCities(places: FinderPlace[], limit = 12): CityChip[] {
  const map = new Map<string, CityChip>()
  for (const place of places) {
    const key = `${place.c}|${place.s}`
    const existing = map.get(key)
    if (existing) existing.count += 1
    else map.set(key, { label: `${place.c}, ${place.s}`, query: `${place.c}, ${place.s}`, count: 1 })
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).slice(0, limit)
}
