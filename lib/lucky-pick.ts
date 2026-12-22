// Nearby "I'm Feeling Lucky" pool: pick from the closest local shops, never
// from a nationwide fallback hundreds of miles away.

import { distanceKm, type LatLng, type SearchPlace } from './search-places'

/** Dense metros: stay inside this radius when enough shops are nearby. */
export const LUCKY_RADIUS_MILES = 25
/** Cap the dense pool so a random pick stays among the closest shops. */
export const LUCKY_DENSE_MAX = 20
/** Sparse areas: still pick among this many closest shops. */
export const LUCKY_SPARSE_COUNT = 10

const MILES_PER_KM = 0.621371

export function milesFromKm(km: number): number {
  return km * MILES_PER_KM
}

export type LuckyRanked<T extends SearchPlace = SearchPlace> = T & { d: number }

export function luckyPlaceKey(place: { n: string; c: string; s: string; z?: string; la: number }): string {
  return `${place.n}|${place.c}|${place.s}|${place.z ?? ''}|${place.la}`
}

export function rankNearbyPlaces<T extends SearchPlace>(places: T[], center: LatLng): LuckyRanked<T>[] {
  return places
    .map((place) => ({ ...place, d: distanceKm(center.lat, center.lng, place.la, place.lo) }))
    .sort((a, b) => a.d - b.d)
}

/** Closest ~15–20 shops within ~25 miles, or the closest 10 in a sparser area. */
export function nearbyLuckyPool<T extends { d: number | null }>(rankedClosestFirst: T[]): T[] {
  const located = rankedClosestFirst.filter((place): place is T & { d: number } => typeof place.d === 'number')
  const local = located.filter((place) => milesFromKm(place.d) <= LUCKY_RADIUS_MILES)
  if (local.length >= LUCKY_SPARSE_COUNT) return local.slice(0, LUCKY_DENSE_MAX)
  return located.slice(0, LUCKY_SPARSE_COUNT)
}

export function pickLuckyFromPool<T>(
  pool: T[],
  seenKeys: Iterable<string>,
  keyOf: (item: T) => string,
  random: () => number = Math.random,
  lastKey: string | null = null,
): { pick: T; seen: Set<string> } | null {
  if (!pool.length) return null
  const seen = new Set(seenKeys)
  let remaining = pool.filter((item) => !seen.has(keyOf(item)))
  if (!remaining.length) {
    seen.clear()
    remaining = pool.length > 1 && lastKey
      ? pool.filter((item) => keyOf(item) !== lastKey)
      : [...pool]
    if (!remaining.length) remaining = [...pool]
  }
  const index = Math.min(remaining.length - 1, Math.max(0, Math.floor(random() * remaining.length)))
  const pick = remaining[index]
  seen.add(keyOf(pick))
  return { pick, seen }
}
