'use client'

// City searches (/search?q=Seattle, WA, "ramen in seattle"): the results get
// a city H1 and a short lead on top, and a facts section from that city's own
// listings underneath. Search URLs stay noindex,follow (vercel.json); the
// indexed page for each city is its /find/{city}-{st} guide, which this links
// to, so a city never has two indexed pages competing.
import Link from 'next/link'
import { ArrowRight } from 'lucide-react'
import { distanceKm, milesLabel, placeMatches, weighted, type City, type Ranked } from '@/lib/search-places'
import { STATE_CODE_TO_NAME } from '@/lib/state-lookups'

export type CityPages = Record<string, [string, 0 | 1]>

export function cityTitle(city: City): string {
  return `Ramen Restaurants in ${city.name}, ${STATE_CODE_TO_NAME[city.state] ?? city.state}`
}

// Highest review-weighted Google rating, ramen shops first, so the lead never
// names a BBQ or sushi place as the city's top ramen spot.
function top(results: Ranked[]): Ranked | null {
  for (const tier of [2, 1, 0]) {
    let best: Ranked | null = null
    for (const p of results) if (p.x === tier && p.r != null && p.rc >= 10 && (!best || weighted(p) > weighted(best))) best = p
    if (best) return best
  }
  return null
}

export function CityLead({ city, results, pages }: { city: City; results: Ranked[]; pages: CityPages | null }) {
  const page = pages?.[city.key]?.[0] ?? null
  const shops = results.filter(p => p.x === 2).length
  const best = top(results)
  return (
    <div className="mb-5">
      <h1 className="font-serif text-2xl sm:text-3xl font-bold text-ink leading-tight">{cityTitle(city)}</h1>
      <p className="mt-2 text-sm text-ink-soft leading-relaxed">
        {results.length.toLocaleString()} ramen, noodle and Japanese {results.length === 1 ? 'spot' : 'spots'} in and around {city.name}, {city.state}
        {shops > 0 ? `, ${shops === results.length ? 'all' : shops} of them ramen ${shops === 1 ? 'shop' : 'shops'}` : ''}.
        {best && <> {best.n} is the top-rated {best.x === 2 ? 'ramen shop' : 'spot'} on Google here, at {best.r!.toFixed(1)} from {best.rc.toLocaleString()} reviews.</>}
      </p>
      {page && (
        <Link href={page} className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-ink hover:underline">
          Full {city.name} ramen guide <ArrowRight className="w-4 h-4" />
        </Link>
      )}
    </div>
  )
}

export function CityFacts({ city, results, cities, pages }: { city: City; results: Ranked[]; cities: City[]; pages: CityPages | null }) {
  const rated = results.filter(p => p.r != null && p.rc > 0)
  const avg = rated.length ? rated.reduce((s, p) => s + (p.r ?? 0), 0) / rated.length : null
  const count = (k: string) => results.filter(p => placeMatches(p, k)).length
  const cheap = results.filter(p => p.p === '$').length
  const facts: Array<[string, string]> = [
    ['Places listed', results.length.toLocaleString()],
    ['Ramen shops', results.filter(p => p.x === 2).length.toLocaleString()],
    ...(avg != null ? [['Average Google rating', `${avg.toFixed(1)} of 5`] as [string, string]] : []),
    ['Open late', count('open-late').toLocaleString()],
    ['Vegan options', count('vegan').toLocaleString()],
    ['Delivery', count('delivers').toLocaleString()],
    ...(cheap ? [['Priced $', cheap.toLocaleString()] as [string, string]] : []),
  ]
  const nearby = cities
    .filter(c => c.key !== city.key && pages?.[c.key]?.[1])
    .map(c => ({ c, km: distanceKm(city.lat, city.lng, c.lat, c.lng) }))
    .filter(x => x.km <= 60)
    .sort((a, b) => a.km - b.km)
    .slice(0, 8)
  const page = pages?.[city.key]?.[0] ?? null
  return (
    <section className="mt-10 pt-6 border-t border-line/10" aria-label={`About ramen in ${city.name}`}>
      <h2 className="font-serif text-xl font-bold text-ink mb-3">Ramen in {city.name} at a glance</h2>
      <dl className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {facts.map(([k, v]) => (
          <div key={k} className="rounded-xl bg-surface border border-line/10 px-3 py-2.5">
            <dt className="text-[11px] uppercase tracking-wide text-ink-soft">{k}</dt>
            <dd className="text-lg font-semibold text-ink">{v}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-3 text-xs text-ink-soft">Counts cover the places in these results, from listing data and public Google ratings. Hours change, so check before you go.</p>
      {page && (
        <p className="mt-4 text-sm text-ink-soft">
          The <Link href={page} className="text-brand-ink font-semibold hover:underline">{city.name} ramen guide</Link> ranks every spot, with a map, filters and answers to common questions.
        </p>
      )}
      {nearby.length > 0 && (
        <div className="mt-6">
          <h2 className="font-serif text-lg font-bold text-ink mb-2">Ramen in nearby cities</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-2">
            {nearby.map(({ c, km }) => (
              <li key={c.key} className="text-sm">
                <Link href={pages![c.key][0]} className="text-brand-ink hover:underline">{c.name}, {c.state}</Link>
                <span className="text-ink-soft text-xs"> · {milesLabel(km)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}
