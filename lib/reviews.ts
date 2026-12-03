import { restaurants, type Restaurant } from './restaurants'

// ---------------------------------------------------------------------------
// Globally-unique review slugs
// Restaurant slugs are NOT globally unique (385 collisions), so the flat
// /reviews/[restaurant] route needs a deterministic, collision-free slug.
//   unique slug            -> slug
//   collision              -> slug-city
//   still colliding         -> slug-city-2, slug-city-3, ...
// Assignment walks the array in its stable JSON order, so it is identical on
// every build.
// ---------------------------------------------------------------------------

const slugCounts = new Map<string, number>()
for (const r of restaurants) slugCounts.set(r.slug, (slugCounts.get(r.slug) ?? 0) + 1)

const _used = new Set<string>()
const _byReviewSlug = new Map<string, Restaurant>()
const _reviewSlugFor = new Map<Restaurant, string>()

for (const r of restaurants) {
  const base = slugCounts.get(r.slug) === 1 ? r.slug : `${r.slug}-${r.citySlug}`
  let cand = base
  let i = 2
  while (_used.has(cand)) {
    cand = `${base}-${i}`
    i++
  }
  _used.add(cand)
  _byReviewSlug.set(cand, r)
  _reviewSlugFor.set(r, cand)
}

export function getReviewSlug(r: Restaurant): string {
  return _reviewSlugFor.get(r) ?? r.slug
}

export function getRestaurantByReviewSlug(slug: string): Restaurant | null {
  return _byReviewSlug.get(slug) ?? null
}

export function allReviewSlugs(): string[] {
  return Array.from(_byReviewSlug.keys())
}

// Every restaurant gets a review page. Kept as one function so the static
// params, the /reviews index, and lookups all stay in sync.
let _reviewRestaurants: Restaurant[] | null = null
export function getReviewRestaurants(): Restaurant[] {
  if (!_reviewRestaurants) {
    _reviewRestaurants = [...restaurants]
      .sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || b.reviewCount - a.reviewCount)
  }
  return _reviewRestaurants
}

const _reviewSlugSet = new Set(getReviewRestaurants().map((r) => getReviewSlug(r)))
export function hasReviewPage(slug: string): boolean {
  return _reviewSlugSet.has(slug)
}

// ---------------------------------------------------------------------------
// Related-review suggestions — every /reviews/[restaurant] page links out to
// a handful of others (same city first, then same state, then top-rated
// overall) so no review page is an orphan reachable only via the sitemap.
// ---------------------------------------------------------------------------

let _byCity: Map<string, Restaurant[]> | null = null
let _byState: Map<string, Restaurant[]> | null = null

function relatedIndexes() {
  if (!_byCity || !_byState) {
    _byCity = new Map()
    _byState = new Map()
    for (const r of getReviewRestaurants()) {
      const cityKey = `${r.citySlug}|${r.stateSlug}`
      if (!_byCity.has(cityKey)) _byCity.set(cityKey, [])
      _byCity.get(cityKey)!.push(r)
      if (!_byState.has(r.stateSlug)) _byState.set(r.stateSlug, [])
      _byState.get(r.stateSlug)!.push(r)
    }
  }
  return { byCity: _byCity, byState: _byState }
}

export function getRelatedReviewRestaurants(r: Restaurant, limit = 6): Restaurant[] {
  const { byCity, byState } = relatedIndexes()
  const picked: Restaurant[] = []
  const seen = new Set<string>([getReviewSlug(r)])

  function addFrom(pool: Restaurant[] | undefined) {
    if (!pool) return
    for (const cand of pool) {
      if (picked.length >= limit) return
      const slug = getReviewSlug(cand)
      if (seen.has(slug)) continue
      seen.add(slug)
      picked.push(cand)
    }
  }

  addFrom(byCity.get(`${r.citySlug}|${r.stateSlug}`))
  if (picked.length < limit) addFrom(byState.get(r.stateSlug))
  if (picked.length < limit) addFrom(getReviewRestaurants())
  return picked
}

// Public rating notes only. RamenNearYou does not generate diner quotes,
// author names, dates, or aspect scores. Older builds did; that text was
// removed because it was not a real review.

export type ReviewAspect = 'Taste' | 'Noodle Size' | 'Bowl Size' | 'Broth' | 'Value'

export interface GeneratedReview {
  author: string
  rating: number
  date: string
  body: string
  aspects: { label: ReviewAspect; value: string }[]
}

/** Always empty. Kept so older call sites cannot render invented quotes. */
export function generateReviews(_r: Restaurant): GeneratedReview[] {
  return []
}

export interface ReviewSummary {
  paragraph: string
  pros: string[]
  cons: string[]
}

export function generateReviewSummary(r: Restaurant, _reviews?: GeneratedReview[]): ReviewSummary {
  const sentences: string[] = []
  const pros: string[] = []
  const cons: string[] = []

  if (r.businessStatus === 'CLOSED_PERMANENTLY') {
    sentences.push(`${r.name} is marked permanently closed in this directory.`)
    cons.push('Marked permanently closed')
  }

  if (r.rating != null && (r.reviewCount ?? 0) > 0) {
    sentences.push(
      `${r.name} in ${r.city}, ${r.stateCode} has a public Google rating of ${r.rating.toFixed(1)} from ${r.reviewCount.toLocaleString()} reviews. RamenNearYou displays that rating and does not write or rewrite diner quotes.`
    )
    pros.push(`${r.rating.toFixed(1)} Google stars from ${r.reviewCount.toLocaleString()} reviews`)
  } else {
    sentences.push(`${r.name} does not have a public star rating on file.`)
    cons.push('No public star rating on file')
  }

  const dist = r.reviewsPerScore
  if (dist) {
    const total = Object.values(dist).reduce((sum, n) => sum + Number(n), 0)
    const five = Number(dist['5'] ?? 0)
    if (total > 0) {
      const pct = Math.round((five / total) * 100)
      sentences.push(`${pct}% of the scored public ratings are 5 stars (${five.toLocaleString()} of ${total.toLocaleString()}).`)
    }
  }

  if (r.priceRange) {
    sentences.push(`The price range on file is ${r.priceRange}.`)
    pros.push(`Price range on file: ${r.priceRange}`)
  }
  if (r.phone) pros.push(`Phone listed: ${r.phone}`)
  else cons.push('No phone number on file')
  if (r.hours && Object.keys(r.hours).length > 0) pros.push('Hours are posted on the listing')
  else cons.push('Hours are not on file')
  if (r.website) pros.push('Website listed')
  else cons.push('No website on file')

  const flags: string[] = []
  if (r.amenities.dineIn) flags.push('dine-in')
  if (r.amenities.takeout) flags.push('takeout')
  if (r.amenities.delivery) flags.push('delivery')
  if (r.amenities.veganOptions) flags.push('vegan options')
  else if (r.amenities.vegetarianOptions) flags.push('vegetarian options')
  if (r.amenities.alcohol) flags.push('alcohol service')
  if (r.amenities.parking) flags.push('parking')
  if (flags.length) {
    sentences.push(`Listing flags: ${flags.join(', ')}.`)
    pros.push(`Listing flags ${flags.slice(0, 3).join(', ')}`)
  }

  sentences.push('Read the original reviews on Google. A star average here is not a RamenNearYou review.')

  return {
    paragraph: sentences.join(' '),
    pros: pros.slice(0, 5),
    cons: cons.slice(0, 5),
  }
}

// Link out to the restaurant's Google reviews (by Place ID when available).
export function googleReviewsUrl(r: Restaurant): string {
  if (r.placeId) {
    return `https://search.google.com/local/reviews?placeid=${encodeURIComponent(r.placeId)}`
  }
  if (r.googleMapsLink) return r.googleMapsLink
  return `https://www.google.com/search?q=${encodeURIComponent(r.name + ' ' + r.city + ' reviews')}`
}

// Google's photo gallery for the business — mirrors googleReviewsUrl above,
// using the same local/ panel so the two buttons behave consistently. Falls
// back to the Maps listing, then to a Google Images search for the shop.
export function googlePhotosUrl(r: Restaurant): string {
  if (r.placeId) {
    return `https://search.google.com/local/photos?placeid=${encodeURIComponent(r.placeId)}`
  }
  if (r.googleMapsLink) return r.googleMapsLink
  return `https://www.google.com/search?tbm=isch&q=${encodeURIComponent(`${r.name} ${r.city} ${r.stateCode}`)}`
}
