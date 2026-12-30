import { hasListingCoords } from './listing-location'

export type DirectionsTarget = {
  lat?: number | null
  lng?: number | null
  address?: string | null
  name?: string | null
}

function destinationValue(target: DirectionsTarget): string | null {
  if (hasListingCoords(target.lat, target.lng)) {
    return `${target.lat},${target.lng}`
  }
  const address = target.address?.trim() ?? ''
  return address || null
}

/** Universal Google Maps directions URL. Works without JavaScript and on Android. */
export function googleDirectionsUrl(target: DirectionsTarget): string | null {
  const destination = destinationValue(target)
  if (!destination) return null
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(destination)}`
}

/** Apple Maps directions URL for iPhone and iPad. */
export function appleDirectionsUrl(target: DirectionsTarget): string | null {
  const destination = destinationValue(target)
  if (!destination) return null
  const params = new URLSearchParams({ daddr: destination })
  const name = target.name?.trim()
  if (name) params.set('q', name)
  return `https://maps.apple.com/?${params}`
}

export function isAppleTouchDevice(nav: {
  userAgent?: string
  platform?: string
  maxTouchPoints?: number
}): boolean {
  const ua = nav.userAgent ?? ''
  if (/iPad|iPhone|iPod/.test(ua)) return true
  return nav.platform === 'MacIntel' && (nav.maxTouchPoints ?? 0) > 1
}

export function isMobileDirectionsDevice(nav: {
  userAgent?: string
  platform?: string
  maxTouchPoints?: number
}): boolean {
  if (isAppleTouchDevice(nav)) return true
  return /Android|Mobile|webOS|BlackBerry|IEMobile|Opera Mini/i.test(nav.userAgent ?? '')
}

export function directionsDataAttrs(target: DirectionsTarget): Record<string, string> {
  const attrs: Record<string, string> = { 'data-directions': '' }
  if (hasListingCoords(target.lat, target.lng)) {
    attrs['data-lat'] = String(target.lat)
    attrs['data-lng'] = String(target.lng)
  }
  const address = target.address?.trim()
  if (address) attrs['data-address'] = address
  const name = target.name?.trim()
  if (name) attrs['data-name'] = name
  return attrs
}
