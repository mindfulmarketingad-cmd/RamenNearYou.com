// SERVER-ONLY. Previously published city listicles restored on 2026-12-30:
// city pages within the earlier directory's page budget, plus eligible city
// pages that still appeared in Google Search Console.
import restoredSlugs from './restored-city-slugs.json'
import { matchCityListicle, type CityListicle } from './city-listicles'
import { getRestaurantsByCity, type Restaurant } from './restaurants'
import { getStateMapRecords, stateMapPath } from './map-pages'

export type CityGuide = CityListicle & { slug: string; href: string; h1: string; ranked: Restaurant[] }

let cache: Map<string, CityGuide> | null = null

function load(): Map<string, CityGuide> {
  if (cache) return cache
  cache = new Map()
  for (const slug of restoredSlugs) {
    const city = matchCityListicle(slug)
    if (!city) continue
    const seen = new Set<string>()
    const ranked = getRestaurantsByCity(city.citySlug, city.stateSlug)
      .filter((r) => r.businessStatus !== 'CLOSED_PERMANENTLY')
      .filter((r) => {
        if (seen.has(r.slug)) return false
        seen.add(r.slug)
        return true
      })
      .sort((a, b) =>
        Number(a.businessStatus === 'CLOSED_TEMPORARILY') - Number(b.businessStatus === 'CLOSED_TEMPORARILY') ||
        (b.rating ?? 0) - (a.rating ?? 0) ||
        (b.reviewCount ?? 0) - (a.reviewCount ?? 0))
    const top5 = ranked.slice(0, 5)
    cache.set(slug, {
      ...city,
      top5,
      totalCount: ranked.length,
      ranked,
      slug,
      href: `/blog/${slug}`,
      h1: `Best Ramen in ${city.cityName}, ${city.stateCode}`,
    })
  }
  return cache
}

export function getCityGuides(): CityGuide[] {
  return [...load().values()]
}

export function getCityGuide(slug: string): CityGuide | undefined {
  return load().get(slug)
}

export function isCityGuidePath(path: string): boolean {
  if (!path.startsWith('/blog/best-ramen-restaurants-')) return false
  return load().has(path.slice('/blog/'.length).replace(/\/$/, ''))
}

export function cityGuideTitle(city: CityGuide): string {
  const full = `${city.h1} | Top-Rated Ramen Restaurants`
  if (full.length <= 65) return full
  const short = `${city.h1} | Ratings and Hours`
  return short.length <= 65 ? short : city.h1
}

export function cityGuideDescription(city: CityGuide): string {
  const base = `Compare the best ramen in ${city.cityName}, ${city.stateCode}: top-rated restaurants with Google ratings, addresses, and hours.`
  const names = city.top5.slice(0, 2).map((r) => r.name).join(' and ')
  const withNames = `Compare the best ramen in ${city.cityName}, ${city.stateCode}, including ${names}. See ratings, addresses, and hours.`
  return withNames.length <= 160 ? withNames : base
}

export function relatedCityGuides(city: CityGuide, limit = 6): CityGuide[] {
  const all = getCityGuides().filter((c) => c.slug !== city.slug)
  const same = all.filter((c) => c.stateCode === city.stateCode)
  const home = city.top5[0]
  const distance = (c: CityGuide) => {
    const r = c.top5[0]
    if (!home || !r || home.latitude == null || home.longitude == null || r.latitude == null || r.longitude == null) return Infinity
    const x = (r.longitude - home.longitude) * Math.cos(home.latitude * Math.PI / 180)
    const y = r.latitude - home.latitude
    return x * x + y * y
  }
  same.sort((a, b) => distance(a) - distance(b))
  const picked = same.slice(0, limit)
  if (picked.length < limit) {
    const others = all.filter((c) => c.stateCode !== city.stateCode).sort((a, b) => distance(a) - distance(b))
    picked.push(...others.slice(0, limit - picked.length))
  }
  return picked
}

export function cityGuideMapHref(city: CityGuide): string | null {
  const state = getStateMapRecords().find((s) => s.code === city.stateCode)
  return state ? stateMapPath(state.slug) : null
}

export function cityGuidesByState(): Array<{ state: string; guides: CityGuide[] }> {
  const groups = new Map<string, CityGuide[]>()
  for (const g of getCityGuides()) {
    if (!groups.has(g.stateName)) groups.set(g.stateName, [])
    groups.get(g.stateName)!.push(g)
  }
  return [...groups.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([state, guides]) => ({ state, guides: guides.sort((a, b) => a.cityName.localeCompare(b.cityName)) }))
}
