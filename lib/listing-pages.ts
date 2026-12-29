import { restaurants, getRestaurantsByCity, getRestaurantsByState, type Restaurant } from './restaurants'

export const LISTING_SITE_ORIGIN = 'https://www.ramennearyou.com'
export const LISTING_TITLE_MAX = 60
export const NEARBY_LISTING_LIMIT = 8

const ASCII_SEGMENT = /^[\x21-\x7E]+$/

export type ListingSkipReason = 'no-address' | 'no-rating' | 'bad-path' | 'duplicate'

export type ListingCatalog = {
  pages: Restaurant[]
  byPath: Map<string, Restaurant>
  skipped: Array<{ path: string; reason: ListingSkipReason; name: string }>
  skippedCounts: Record<ListingSkipReason, number>
}

function asciiPathPart(value: string | undefined): boolean {
  return Boolean(value && ASCII_SEGMENT.test(value) && !value.includes('/'))
}

export function listingPath(r: Pick<Restaurant, 'citySlug' | 'stateSlug' | 'slug'>): string {
  return `/${r.citySlug}/${r.stateSlug}/${r.slug}`
}

export function listingCanonical(r: Pick<Restaurant, 'citySlug' | 'stateSlug' | 'slug'>): string {
  return `${LISTING_SITE_ORIGIN}${listingPath(r)}`
}

export function listingSkipReason(r: Restaurant): ListingSkipReason | null {
  if (!asciiPathPart(r.citySlug) || !asciiPathPart(r.stateSlug) || !asciiPathPart(r.slug)) return 'bad-path'
  if (!r.address?.trim()) return 'no-address'
  if (r.rating == null || !Number.isFinite(r.rating)) return 'no-rating'
  return null
}

export function isNoindexListing(r: Restaurant): boolean {
  return r.businessStatus === 'CLOSED_PERMANENTLY'
}

let catalog: ListingCatalog | null = null

export function getListingCatalog(): ListingCatalog {
  if (catalog) return catalog
  const pages: Restaurant[] = []
  const byPath = new Map<string, Restaurant>()
  const skipped: ListingCatalog['skipped'] = []
  const skippedCounts: Record<ListingSkipReason, number> = {
    'no-address': 0,
    'no-rating': 0,
    'bad-path': 0,
    duplicate: 0,
  }

  for (const r of restaurants) {
    const path = listingPath(r)
    const reason = listingSkipReason(r)
    if (reason) {
      skipped.push({ path, reason, name: r.name })
      skippedCounts[reason] += 1
      continue
    }
    if (byPath.has(path)) {
      skipped.push({ path, reason: 'duplicate', name: r.name })
      skippedCounts.duplicate += 1
      continue
    }
    byPath.set(path, r)
    pages.push(r)
  }

  catalog = { pages, byPath, skipped, skippedCounts }
  return catalog
}

export function getListingPage(city: string, state: string, restaurant: string): Restaurant | null {
  return getListingCatalog().byPath.get(`/${city}/${state}/${restaurant}`) ?? null
}

export function isListingPagePath(path: string): boolean {
  const bare = path.split(/[?#]/)[0] || ''
  return getListingCatalog().byPath.has(bare)
}

export function listingHrefForRestaurant(r: Restaurant | null | undefined): string | null {
  if (!r) return null
  const path = listingPath(r)
  return getListingCatalog().byPath.has(path) ? path : null
}

export function indexableListingPages(): Restaurant[] {
  return getListingCatalog().pages.filter((r) => !isNoindexListing(r))
}

export function listingTitle(r: Restaurant): string {
  const core = `${r.name} - Ramen in ${r.city}, ${r.stateCode}`
  const branded = `${core} | RamenNearYou`
  if (branded.length <= LISTING_TITLE_MAX) return branded
  if (core.length <= LISTING_TITLE_MAX) return core
  const short = `${r.name} - ${r.city}, ${r.stateCode}`
  if (short.length <= LISTING_TITLE_MAX) return short
  if (r.name.length <= LISTING_TITLE_MAX) return r.name
  return r.name.slice(0, LISTING_TITLE_MAX).trim()
}

export function listingH1(r: Restaurant): string {
  const title = listingTitle(r)
  return title.replace(/ \| RamenNearYou$/, '')
}

export function listingMetaDescription(r: Restaurant): string {
  const parts: string[] = [`${r.name} is a ramen restaurant at ${r.address}.`]
  if (r.rating != null) {
    const reviews = r.reviewCount > 0 ? ` from ${r.reviewCount.toLocaleString('en-US')} Google reviews` : ''
    parts.push(`Rated ${r.rating.toFixed(1)}${reviews}.`)
  }
  if (r.phone) parts.push(r.phone + '.')
  if (r.hours && Object.keys(r.hours).length > 0) parts.push('Hours, directions, and nearby ramen shops.')
  else parts.push('Directions and nearby ramen shops.')
  return parts.join(' ').replace(/\s+/g, ' ').trim().slice(0, 160)
}

function haversineKm(a: Restaurant, b: Restaurant): number {
  if (a.latitude == null || a.longitude == null || b.latitude == null || b.longitude == null) {
    return Number.POSITIVE_INFINITY
  }
  const toRad = (n: number) => (n * Math.PI) / 180
  const dLat = toRad(b.latitude - a.latitude)
  const dLon = toRad(b.longitude - a.longitude)
  const lat1 = toRad(a.latitude)
  const lat2 = toRad(b.latitude)
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLon / 2) ** 2
  return 6371 * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

export function nearbyListingPages(r: Restaurant, limit = NEARBY_LISTING_LIMIT): Restaurant[] {
  const live = (item: Restaurant) => {
    if (item.slug === r.slug && item.citySlug === r.citySlug && item.stateSlug === r.stateSlug) return false
    if (isNoindexListing(item)) return false
    return getListingCatalog().byPath.has(listingPath(item))
  }

  const sameCity = getRestaurantsByCity(r.citySlug, r.stateSlug)
    .filter(live)
    .sort((a, b) => haversineKm(r, a) - haversineKm(r, b) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0))

  const picked: Restaurant[] = []
  const seen = new Set<string>([listingPath(r)])
  for (const item of sameCity) {
    const path = listingPath(item)
    if (seen.has(path)) continue
    seen.add(path)
    picked.push(item)
    if (picked.length >= limit) return picked
  }

  const sameState = getRestaurantsByState(r.stateSlug)
    .filter(live)
    .sort((a, b) => haversineKm(r, a) - haversineKm(r, b) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0))

  for (const item of sameState) {
    const path = listingPath(item)
    if (seen.has(path)) continue
    seen.add(path)
    picked.push(item)
    if (picked.length >= limit) break
  }
  return picked
}

export function firstHttpUrl(raw: unknown): string {
  if (!raw) return ''
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (entry && typeof entry === 'object' && typeof (entry as { url?: unknown }).url === 'string') {
        return (entry as { url: string }).url
      }
      if (typeof entry === 'string' && /^https?:\/\//i.test(entry)) return entry
    }
    return ''
  }
  if (typeof raw !== 'string') return ''
  const match = raw.match(/https?:\/\/[^\s,]+/)
  return match ? match[0] : ''
}

export function listingDirectionsUrl(r: Restaurant): string {
  if (r.googleMapsLink?.trim()) return r.googleMapsLink.trim()
  if (r.latitude != null && r.longitude != null) {
    return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${r.latitude},${r.longitude}`)}`
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.name} ${r.address}`)}`
}

export function listingMapUrl(r: Restaurant): string {
  if (r.latitude != null && r.longitude != null) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.latitude},${r.longitude}`)}`
  }
  return listingDirectionsUrl(r)
}
