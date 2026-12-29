import type { Restaurant } from './restaurants'

/** True when the listing already has usable latitude and longitude. */
export function hasListingCoords(
  lat: number | null | undefined,
  lng: number | null | undefined,
): boolean {
  if (lat == null || lng == null) return false
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return false
  if (lat === 0 && lng === 0) return false
  return true
}

export function listingStreetAddress(r: Pick<Restaurant, 'address'>): string {
  return r.address?.trim() ?? ''
}

/** Real location already stored on the listing. Never inferred. */
export function listingHasMapLocation(
  r: Pick<Restaurant, 'latitude' | 'longitude' | 'address'>,
): boolean {
  return hasListingCoords(r.latitude, r.longitude) || Boolean(listingStreetAddress(r))
}

export function listingMapLabel(
  r: Pick<Restaurant, 'name' | 'city' | 'stateCode'>,
): string {
  return `Map of ${r.name} in ${r.city}, ${r.stateCode}`
}

/**
 * Keyless Google Maps embed. Prefer coordinates; fall back to the stored
 * street address. Returns null when the listing has neither.
 */
export function googleMapsEmbedUrl(
  r: Pick<Restaurant, 'latitude' | 'longitude' | 'address'>,
): string | null {
  if (hasListingCoords(r.latitude, r.longitude)) {
    return `https://www.google.com/maps?q=${r.latitude},${r.longitude}&z=15&output=embed`
  }
  const address = listingStreetAddress(r)
  if (!address) return null
  return `https://www.google.com/maps?q=${encodeURIComponent(address)}&z=15&output=embed`
}
