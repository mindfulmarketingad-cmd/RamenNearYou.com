// SERVER-ONLY. Small static files behind the Google-style homepage:
//  - /data/home-top.json: the nationwide "top-rated ramen" carousel shown
//    before the visitor's location is known, plus the "I'm Feeling Lucky" pool.
//  - /data/home-suggest.json: cities and venue names for the search box's
//    suggestions, loaded only when someone focuses the box.
import { computeSearchPlaces } from './search-places-data'
import type { SearchPlace } from './search-places'

export type HomeCard = {
  h: string; n: string; c: string; s: string
  r: number | null; rc: number; ph?: string
  hr?: Record<string, string[]>
}

function weighted(p: SearchPlace) {
  const n = p.rc ?? 0
  return ((p.r ?? 0) * n + 4.2 * 50) / (n + 50)
}

export async function computeHomeTop() {
  const places = await computeSearchPlaces()
  const pool = places
    .filter(p => p.x === 2 && p.ph && (p.r ?? 0) >= 4.5 && p.rc >= 300)
    .sort((a, b) => weighted(b) - weighted(a))
  // One per city so the nationwide row reads as a tour, not one city's list.
  const seen = new Set<string>()
  const top: HomeCard[] = []
  for (const p of pool) {
    const key = `${p.c}|${p.s}`
    if (seen.has(key)) continue
    seen.add(key)
    top.push({ h: p.h, n: p.n, c: p.c, s: p.s, r: p.r, rc: p.rc, ph: p.ph, hr: p.hr })
    if (top.length >= 20) break
  }
  const lucky = places
    .filter(p => p.x === 2 && (p.r ?? 0) >= 4.4 && p.rc >= 100)
    .map(p => p.h)
  return { top, lucky }
}

export async function computeHomeSuggest() {
  const places = await computeSearchPlaces()
  const cities = new Map<string, { n: string; s: string; k: number }>()
  for (const p of places) {
    const key = `${p.c}|${p.s}`
    const c = cities.get(key)
    if (c) c.k++
    else cities.set(key, { n: p.c, s: p.s, k: 1 })
  }
  return {
    // [city, state, ramen spots]
    c: [...cities.values()].sort((a, b) => b.k - a.k).map(c => [c.n, c.s, c.k] as const),
    // [name, href, city, state] for ramen-relevant venues, best known first
    v: places
      .filter(p => p.x >= 1)
      .sort((a, b) => b.rc - a.rc)
      .map(p => [p.n, p.h, p.c, p.s] as const),
  }
}
