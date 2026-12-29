import { restaurants, type Restaurant } from './restaurants'
import { ramenTier, weightedRating } from './ramen-relevance'
import { STATE_CODE_TO_NAME, STATE_CODE_TO_SLUG } from './state-lookups'
import { listingHrefForRestaurant } from './listing-pages'

export const STATE_TOP_LIMIT = 10

const US_STATE_CODES = new Set(
  Object.keys(STATE_CODE_TO_NAME).filter((code) => code !== 'QC'),
)

const RAMEN_SIGNAL = /ramen|ramyeon|tsukemen|mazemen|tantanmen/i
const NON_RESTAURANT = /construction|contractor|picture frame|real estate|insurance agency|\battorney\b|dentist|church|storage facility|car dealer|auto repair/i

export type StateTopShop = {
  name: string
  city: string
  rating: number
  reviewCount: number
  href: string | null
}

export type StateTopGroup = {
  code: string
  name: string
  slug: string
  listed: number
  shops: StateTopShop[]
}

export function stateAnchorId(slug: string): string {
  return `state-${slug}`
}

export function stateTopHeading(stateName: string, count: number): string {
  if (count === 1) return `Top Ramen Restaurant in ${stateName}`
  if (count < STATE_TOP_LIMIT) return `Top ${count} Ramen Restaurants in ${stateName}`
  return `Top ${STATE_TOP_LIMIT} Ramen Restaurants in ${stateName}`
}

function isRankableShop(r: Restaurant): boolean {
  if (!US_STATE_CODES.has(r.stateCode)) return false
  if (r.businessStatus === 'CLOSED_PERMANENTLY') return false
  if (!r.name?.trim() || !r.city?.trim()) return false
  if (ramenTier(r) !== 2) return false
  // Descriptions in this dataset are often auto-filled, so require a ramen
  // signal in the name or Google categories and drop obvious non-restaurants.
  if (NON_RESTAURANT.test(`${r.name} ${r.subtypes ?? ''}`)) return false
  if (!RAMEN_SIGNAL.test(r.name) && !RAMEN_SIGNAL.test(r.subtypes ?? '')) return false
  return typeof r.rating === 'number' && Number.isFinite(r.rating)
}

/** Higher Bayesian score first; review count and name break remaining ties. */
export function compareStateTop(a: Restaurant, b: Restaurant): number {
  return (
    weightedRating(b) - weightedRating(a) ||
    (b.reviewCount ?? 0) - (a.reviewCount ?? 0) ||
    a.name.localeCompare(b.name)
  )
}

export function rankStateShops(list: Restaurant[], limit = STATE_TOP_LIMIT): StateTopShop[] {
  return [...list]
    .filter(isRankableShop)
    .sort(compareStateTop)
    .slice(0, limit)
    .map((r) => ({
      name: r.name,
      city: r.city,
      rating: r.rating as number,
      reviewCount: r.reviewCount ?? 0,
      href: listingHrefForRestaurant(r),
    }))
}

/** Top ramen shops per US state (and DC) from the live directory dataset. */
export function getStateTopRamen(limit = STATE_TOP_LIMIT): StateTopGroup[] {
  const byState = new Map<string, Restaurant[]>()
  for (const r of restaurants) {
    if (!isRankableShop(r)) continue
    const list = byState.get(r.stateCode)
    if (list) list.push(r)
    else byState.set(r.stateCode, [r])
  }

  return [...byState.entries()]
    .map(([code, list]) => ({
      code,
      name: STATE_CODE_TO_NAME[code] ?? list[0]?.state ?? code,
      slug: STATE_CODE_TO_SLUG[code] ?? list[0]?.stateSlug ?? code.toLowerCase(),
      listed: list.length,
      shops: rankStateShops(list, limit),
    }))
    .filter((group) => group.shops.length > 0)
    .sort((a, b) => a.name.localeCompare(b.name))
}
