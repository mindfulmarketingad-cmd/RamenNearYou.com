import type { FinderPlace } from './finder-index'
import { googleDirectionsUrl } from './directions'

export function placeKey(p: { n: string; c: string; s: string; z?: string; la: number }): string {
  return `${p.n}|${p.c}|${p.s}|${p.z ?? ''}|${p.la}`
}

export function shopAddress(place: FinderPlace): string {
  return place.a || `${place.c}, ${place.s}`
}

export function directionsUrl(place: FinderPlace): string {
  return googleDirectionsUrl({
    lat: place.la,
    lng: place.lo,
    address: shopAddress(place),
    name: place.n,
  }) ?? `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(shopAddress(place))}`
}

export function googleMapsUrl(place: FinderPlace): string {
  if (place.pid) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place.n)}&query_place_id=${encodeURIComponent(place.pid)}`
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${place.n} ${shopAddress(place)}`)}`
}

export function googleReviewsUrl(place: FinderPlace): string {
  if (place.pid) {
    return `https://search.google.com/local/reviews?placeid=${encodeURIComponent(place.pid)}`
  }
  return `https://www.google.com/search?q=${encodeURIComponent(`${place.n} ${place.c} reviews`)}`
}

export function shareSpotText(place: FinderPlace): string {
  return `${place.n}\n${shopAddress(place)}\n${googleMapsUrl(place)}`
}

export async function copyText(value: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    try {
      const el = document.createElement('textarea')
      el.value = value
      el.setAttribute('readonly', '')
      el.style.position = 'fixed'
      el.style.left = '-9999px'
      document.body.appendChild(el)
      el.select()
      const ok = document.execCommand('copy')
      document.body.removeChild(el)
      return ok
    } catch {
      return false
    }
  }
}
