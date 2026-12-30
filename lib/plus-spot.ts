import type { SavedSpot } from './plus-storage'

export function listingSpotKey(href: string, name: string): string {
  return href && href !== '/' ? href : name
}

export function savedSpotFromListing(input: {
  name: string
  href: string
  city: string
  stateCode: string
  lat?: number | null
  lng?: number | null
}): SavedSpot {
  return {
    key: listingSpotKey(input.href, input.name),
    name: input.name,
    href: input.href,
    city: input.city,
    stateCode: input.stateCode,
    lat: input.lat ?? null,
    lng: input.lng ?? null,
    savedAt: new Date().toISOString(),
  }
}
