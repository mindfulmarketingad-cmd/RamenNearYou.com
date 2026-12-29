import type { Restaurant } from './restaurants'
import { hasListingCoords, listingStreetAddress } from './listing-location'

export const STAY22_AID = 'mindfulmarketingagen'
export const STAY22_CAMPAIGN = 'listing_page'
export const STAY22_EMBED_HEIGHT = 420

type StayListing = Pick<Restaurant, 'latitude' | 'longitude' | 'address' | 'name' | 'city' | 'stateCode'>

function stayParams(r: StayListing): URLSearchParams | null {
  const params = new URLSearchParams({
    aid: STAY22_AID,
    campaign: STAY22_CAMPAIGN,
  })
  if (hasListingCoords(r.latitude, r.longitude)) {
    params.set('lat', String(r.latitude))
    params.set('lng', String(r.longitude))
    return params
  }
  const address = listingStreetAddress(r)
  if (!address) return null
  params.set('address', address)
  return params
}

export function stay22EmbedUrl(r: StayListing): string | null {
  const params = stayParams(r)
  if (!params) return null
  return `https://www.stay22.com/embed/gm?${params}`
}

export function stay22AllezUrl(r: StayListing): string | null {
  const params = stayParams(r)
  if (!params) return null
  return `https://www.stay22.com/allez/roam?${params}`
}

export function stayIntro(r: StayListing): string {
  const place = `${r.city}, ${r.stateCode}`
  const address = listingStreetAddress(r)
  if (address) {
    return `${r.name} is at ${address}. If you are staying overnight in ${place}, the map below shows hotels and other places to stay near this restaurant.`
  }
  return `If you are staying overnight in ${place}, the map below shows hotels and other places to stay near ${r.name}.`
}
