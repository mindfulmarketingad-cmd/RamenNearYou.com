import { isOpenNow, isOpenNowAt } from './hours'

export type PlusFilterListing = {
  name: string
  description?: string | null
  subtypes?: string | null
  text?: string | null
  rating?: number | null
  reviewCount?: number | null
  priceRange?: string | null
  phone?: string | null
  website?: string | null
  hours?: Record<string, string[]> | null
  veganOptions?: boolean
  lat?: number | null
  lng?: number | null
}

export type PlusFilterId =
  | 'open-now'
  | 'rating-40'
  | 'rating-45'
  | 'price-1'
  | 'price-2'
  | 'price-3'
  | 'reviews-100'
  | 'reviews-200'
  | 'has-website'
  | 'has-phone'
  | 'tonkotsu'
  | 'shoyu'
  | 'miso'
  | 'shio'
  | 'vegan'
  | 'spicy'

export type PlusFilterDef = { id: PlusFilterId; label: string }

/** Filters backed by fields that exist on the listing dataset. */
export const PLUS_FILTERS: PlusFilterDef[] = [
  { id: 'open-now', label: 'Open now' },
  { id: 'rating-40', label: '4.0+ stars' },
  { id: 'rating-45', label: '4.5+ stars' },
  { id: 'price-1', label: '$' },
  { id: 'price-2', label: '$$' },
  { id: 'price-3', label: '$$$+' },
  { id: 'reviews-100', label: '100+ reviews' },
  { id: 'reviews-200', label: '200+ reviews' },
  { id: 'has-website', label: 'Has website' },
  { id: 'has-phone', label: 'Has phone' },
  { id: 'tonkotsu', label: 'Tonkotsu' },
  { id: 'shoyu', label: 'Shoyu' },
  { id: 'miso', label: 'Miso' },
  { id: 'shio', label: 'Shio' },
  { id: 'vegan', label: 'Vegan' },
  { id: 'spicy', label: 'Spicy' },
]

function haystack(listing: PlusFilterListing): string {
  return `${listing.name} ${listing.description ?? ''} ${listing.subtypes ?? ''} ${listing.text ?? ''}`.toLowerCase()
}

function hasTerm(listing: PlusFilterListing, term: string): boolean {
  return haystack(listing).includes(term)
}

function openNow(listing: PlusFilterListing): boolean {
  if (listing.lat != null && listing.lng != null) {
    return isOpenNowAt(listing.hours, listing.lat, listing.lng) === true
  }
  return isOpenNow(listing.hours) === true
}

export function listingMatchesPlusFilter(listing: PlusFilterListing, id: PlusFilterId): boolean {
  switch (id) {
    case 'open-now':
      return openNow(listing)
    case 'rating-40':
      return (listing.rating ?? 0) >= 4
    case 'rating-45':
      return (listing.rating ?? 0) >= 4.5
    case 'price-1':
      return listing.priceRange === '$'
    case 'price-2':
      return listing.priceRange === '$$'
    case 'price-3':
      return listing.priceRange === '$$$' || listing.priceRange === '$$$$'
    case 'reviews-100':
      return (listing.reviewCount ?? 0) >= 100
    case 'reviews-200':
      return (listing.reviewCount ?? 0) >= 200
    case 'has-website':
      return Boolean(listing.website && listing.website.trim())
    case 'has-phone':
      return Boolean(listing.phone && listing.phone.trim())
    case 'tonkotsu':
      return hasTerm(listing, 'tonkotsu')
    case 'shoyu':
      return hasTerm(listing, 'shoyu')
    case 'miso':
      return hasTerm(listing, 'miso')
    case 'shio':
      return hasTerm(listing, 'shio')
    case 'vegan':
      return listing.veganOptions === true || hasTerm(listing, 'vegan')
    case 'spicy':
      return hasTerm(listing, 'spicy')
    default:
      return false
  }
}

export function listingMatchesPlusFilters(listing: PlusFilterListing, ids: readonly PlusFilterId[]): boolean {
  for (const id of ids) {
    if (!listingMatchesPlusFilter(listing, id)) return false
  }
  return true
}

export function isPlusFilterId(value: string): value is PlusFilterId {
  return PLUS_FILTERS.some((item) => item.id === value)
}
