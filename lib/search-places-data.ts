// SERVER-ONLY. Builds the compact venue table behind /search and /map
// (/data/search-places.json). One row per mappable venue: the same set the
// homepage map uses (DB listings, Google Places supplements, pho partners),
// plus the address, phone, place type and every time-independent filter key,
// so the browser can read a query like "tonkotsu open late near 30022" and
// filter without the 25 MB restaurants dataset.
import { restaurants, type Restaurant } from './restaurants'
import { computeMapData } from './ramen-discovery'
import { staticFilterKeys } from './restaurant-filters'
import { ramenTier } from './ramen-relevance'
import { phoRestaurants } from './pho'
import { mapPointHref } from './ramen-taxonomy'
import type { SearchPlace } from './search-places'

function typeLabel(subtypes: string | undefined | null): string | undefined {
  const first = (subtypes ?? '').split(',')[0]?.trim()
  return first || undefined
}

export async function computeSearchPlaces(): Promise<SearchPlace[]> {
  const points = await computeMapData()
  const dbBySlug = new Map<string, Restaurant>()
  for (const r of restaurants) dbBySlug.set(`${r.citySlug}/${r.stateSlug}/${r.slug}`, r)
  const phoBySlug = new Map(phoRestaurants.map(p => [p.slug, p]))

  const rows: SearchPlace[] = []
  for (const p of points) {
    if (p.latitude == null || p.longitude == null) continue
    const db = !p.supp ? dbBySlug.get(`${p.citySlug}/${p.stateSlug}/${p.slug}`) : undefined
    const pho = p.pho ? phoBySlug.get(p.slug) : undefined
    const keys = new Set<string>([...(p.bowls ?? []), ...(p.moods ?? []), ...(p.amenities ?? [])])
    if (db) for (const k of staticFilterKeys(db)) keys.add(k)
    if (p.priceRange === '$') keys.add('budget')
    if (p.priceRange === '$$$' || p.priceRange === '$$$$') keys.add('premium')
    if ((p.rating ?? 0) >= 4.3 && p.reviewCount >= 20) keys.add('top-rated')
    if (p.pho) keys.add('pho')
    const tier = db ? ramenTier(db) : p.pho ? 1 : ramenTier({ name: p.name })
    const row: SearchPlace = {
      n: p.name,
      h: mapPointHref(p),
      c: p.city,
      s: p.stateCode,
      la: p.latitude,
      lo: p.longitude,
      r: p.rating ?? null,
      rc: p.reviewCount ?? 0,
      k: [...keys],
      x: tier,
    }
    if (p.zip) row.z = p.zip
    const address = db?.address || pho?.address
    if (address) row.a = address
    const phone = db?.phone || pho?.phone
    if (phone) row.tel = phone
    const type = db ? typeLabel(db.subtypes) : p.pho ? 'Vietnamese restaurant' : 'Ramen restaurant'
    if (type) row.t = type
    if (p.priceRange) row.p = p.priceRange
    if (p.photo) row.ph = p.photo
    if (p.hours && Object.keys(p.hours).length) row.hr = p.hours
    if (p.website) row.w = p.website
    if (p.featured) row.f = 1
    rows.push(row)
  }
  return rows
}
