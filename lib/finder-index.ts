// Build-time only. Turns scraped listings into the rows the homepage
// searches in the browser (lib/search-places.ts).

import { restaurants, type Restaurant } from './restaurants'
import { staticFilterKeys } from './restaurant-filters'
import { ramenTier } from './ramen-relevance'
import { normalize, rank, type SearchPlace } from './search-places'

export type FinderPlace = SearchPlace & {
  blurb?: string
  nb?: string
  /** Google star counts, when the scrape included them. Not review text. */
  rs?: Record<string, number>
}

function lateAnyDay(hours: Restaurant['hours']): boolean {
  if (!hours) return false
  const blob = Object.values(hours).flat().join(' ').toUpperCase()
  if (blob.includes('OPEN 24')) return true
  // 10pm or later counts as late night. A 9pm close is a normal dinner service.
  return /\b(10|11|12)(?::\d{2})?\s*PM\b|\b(12|1|2)(?::\d{2})?\s*AM\b/.test(blob)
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
    if (r.amenities?.vegetarianOptions) keys.add('vegetarian')
    if (r.amenities?.veganOptions) keys.add('vegan')
    if (r.priceRange === '$$') keys.add('price-2')
    if (r.priceRange === '$') keys.add('budget')
    const row: FinderPlace = {
      n: r.name,
      h: '/',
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
