// SERVER-ONLY. Which programmatic pages are too thin to index.
//
// Thin pages stay built and live (no 404s, no redirects); they just get
// <meta name="robots" content="noindex, follow"> and are left out of the
// sitemaps, so Google stops ranking a large block of near-empty directory
// pages in and out (the Sep–Nov 2026 Search Console impression swings).
//
// Rules (data-based, evaluated at build time):
//   - /find/{city}-{st}: fewer than MIN_FIND_LISTINGS open ramen, noodle or
//     Japanese spots (cityRamenCount). City pages use this count only — a
//     keep-list hit does not put a thin city back in the index.
//   - /find/pho-restaurants-{city}-{st}: fewer than MIN_FIND_LISTINGS
//     restaurants on the page.
//   - /find/{modifier}-{city}-{st}: noindex when the modifier applies no
//     filter (ramen-spots-near-me-in-*, ramen-shop-in-*, …), when the
//     filtered list is the same set as the city page or has fewer than
//     MIN_FIND_LISTINGS matches, or when another modifier with the same
//     filter earned more pre-drop clicks (michelin-star uses the same
//     top-rated filter as best-ramen). Otherwise indexable if the page
//     earned a pre-drop Google click (lib/pre-drop-clicks.json) or is in a
//     keep list.
//   - Dataset listings (/{city}/{state}/{slug}): permanently closed, or no
//     description and (no rating, fewer than MIN_LISTING_REVIEWS reviews, or
//     no photo), or not a ramen, noodle or Japanese place at all (Dec 2026).
// Exception for listings, pho, and neighborhood pages: lib/google-traffic-keep.json
// (Vercel Web Analytics) or lib/gsc-clicks-keep.json (4+ Search Console clicks,
// May to Dec 2026) stays indexable. Modifier pages still have to clear the
// filter rules above.
import keep from './google-traffic-keep.json'
import gscKeep from './gsc-clicks-keep.json'
import preDrop from './pre-drop-clicks.json'
import { ramenTier } from './ramen-relevance'
import type { Restaurant } from './restaurants'
import { getRestaurantsByCity } from './restaurants'
import { getSupplementListings } from './places-supplements'
import { resolveFindCity } from './find-city'
import { FIND_MODIFIERS, matchModifier, type FindModifier, type ModifierFilter } from './find-modifiers'
import { restaurantMatchesModifier } from './modifier-match'
import { matchNeighborhood, getNeighborhoodRestaurants } from './neighborhoods'
import { matchPhoCity } from './pho'

export const MIN_FIND_LISTINGS = 3
export const MIN_LISTING_REVIEWS = 20

/** Metadata `robots` value for a thin page. */
export const NOINDEX_ROBOTS = { index: false, follow: true } as const

const KEEP = new Set<string>([...keep.paths, ...gscKeep.paths])
const PRE_DROP = new Set<string>(preDrop.paths)

function filterKey(f: ModifierFilter): string {
  return JSON.stringify({
    bowls: f.initialBowls ?? [],
    flags: f.initialFlags ?? [],
    prices: f.initialPrices ?? [],
    query: f.initialQuery ?? '',
  })
}

function hasRealFilter(f: ModifierFilter): boolean {
  return !!(f.initialBowls?.length || f.initialFlags?.length || f.initialPrices?.length || f.initialQuery)
}

// When two modifiers apply the same filter, only the one that earned more
// pre-drop clicks is a distinct page. The other lists the same restaurants.
const CANONICAL_PREFIX = new Map<string, string>()
{
  const clicksByPrefix = new Map<string, number>()
  for (const path of PRE_DROP) {
    const mod = matchModifier(path.startsWith('/find/') ? path.slice('/find/'.length) : path)
    if (!mod) continue
    clicksByPrefix.set(mod.modifier.prefix, (clicksByPrefix.get(mod.modifier.prefix) ?? 0) + 1)
  }
  const best = new Map<string, { prefix: string; clicks: number; order: number }>()
  FIND_MODIFIERS.forEach((m, order) => {
    if (!hasRealFilter(m.filter)) return
    const key = filterKey(m.filter)
    const clicks = clicksByPrefix.get(m.prefix) ?? 0
    const cur = best.get(key)
    if (!cur || clicks > cur.clicks || (clicks === cur.clicks && order < cur.order)) {
      best.set(key, { prefix: m.prefix, clicks, order })
    }
  })
  for (const [key, v] of best) CANONICAL_PREFIX.set(key, v.prefix)
}

function modifierIsThin(param: string, modifier: FindModifier, rest: string): boolean {
  const city = resolveFindCity(rest)
  if (!city || !city.known) return false
  if (!hasRealFilter(modifier.filter)) return true
  if (CANONICAL_PREFIX.get(filterKey(modifier.filter)) !== modifier.prefix) return true
  const db = getRestaurantsByCity(city.citySlug, city.stateSlug)
  // A filter that matches nobody falls through to the unfiltered supplement
  // list (see modifier-city-find-page.tsx), which is the city page again.
  if (db.length === 0) return true
  const matched = db.filter((r) => restaurantMatchesModifier(r, modifier.filter))
  if (matched.length < MIN_FIND_LISTINGS || matched.length === db.length) return true
  const path = `/find/${param}`
  // A page moved from a duplicate city record keeps its old URL's history.
  const twin = path.endsWith('-new-york-ny') ? path.replace(/-new-york-ny$/, '-new-york-city-ny') : null
  return !PRE_DROP.has(path) && !KEEP.has(path) && !(twin && (PRE_DROP.has(twin) || KEEP.has(twin)))
}

function computeFindThin(param: string): boolean {
  const path = `/find/${param}`
  const pho = matchPhoCity(param)
  if (pho) return !KEEP.has(path) && pho.listings.length < MIN_FIND_LISTINGS
  const hood = matchNeighborhood(param)
  if (hood) return !KEEP.has(path) && getNeighborhoodRestaurants(hood).length < MIN_FIND_LISTINGS
  const mod = matchModifier(param)
  if (mod) return modifierIsThin(param, mod.modifier, mod.rest)
  const city = resolveFindCity(param)
  if (!city || !city.known) return false
  return cityRamenCount(city.citySlug, city.stateSlug, city.stateCode) < MIN_FIND_LISTINGS
}

/** Open ramen, noodle or Japanese spots a city page lists (Dec 19 2026). A
 *  city page needs MIN_FIND_LISTINGS of these to be indexed, so a "ramen in
 *  X" page that only lists sushi bars, teriyaki or bubble tea stays out of
 *  the index. Places-only cities (capitals, major cities) count their Places
 *  rows, which come from a ramen search. */
export function cityRamenCount(citySlug: string, stateSlug: string, stateCode: string): number {
  const db = getRestaurantsByCity(citySlug, stateSlug)
  if (db.length === 0) return getSupplementListings(citySlug, stateCode).length
  return db.filter((r) => r.businessStatus !== 'CLOSED_PERMANENTLY' && ramenTier(r) > 0).length
}

const findCache = new Map<string, boolean>()

/** Whether /find/{param} (a /find/[cityState] page) should be noindexed. */
export function isThinFindPage(param: string): boolean {
  let v = findCache.get(param)
  if (v === undefined) {
    v = computeFindThin(param)
    findCache.set(param, v)
  }
  return v
}

/** Whether a dataset listing page should be noindexed. */
export function isThinListing(r: Restaurant): boolean {
  if (KEEP.has(`/${r.citySlug}/${r.stateSlug}/${r.slug}`)) return false
  if (r.businessStatus === 'CLOSED_PERMANENTLY') return true
  if (ramenTier(r) === 0) return true
  const hasDescription = !!r.description?.trim()
  if (hasDescription) return false
  return r.rating == null || (r.reviewCount ?? 0) < MIN_LISTING_REVIEWS || !r.photo
}
