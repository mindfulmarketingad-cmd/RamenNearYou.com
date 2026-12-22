/** Place an in-feed ad after every `every` items, capped at `maxAds`.
 *  Never after the last item (avoids sitting on a "Show more" or CTA).
 *  On short lists, place a single ad after the 3rd item when there is a 4th.
 *  When a filter-bar ad already sits above the list (`afterFilterAd`), skip
 *  that early break; still allow up to `maxAds` in-feed units (every 4–6
 *  listings, about one mobile screen apart) so a long page stays at ~3–4 ads. */
export function shouldPlaceListAd(
  indexZero: number,
  total: number,
  every = 5,
  maxAds = 2,
  afterFilterAd = false,
) {
  const n = indexZero + 1
  if (n >= total) return false
  if (afterFilterAd) {
    return n % every === 0 && n / every <= maxAds
  }
  if (total <= every) return n === 3 && total > 3
  return n % every === 0 && n / every <= maxAds
}

/** Closest-first finder grid: first unit after a full 3-column row pair
 *  (6 cards), or after 3 cards on a short 4–6 card list, then every 6,
 *  capped at 3. Never after the last visible card so the unit does not
 *  sit on Show more, and never mid-row on desktop. */
export const FINDER_LIST_AD_FIRST = 6
export const FINDER_LIST_AD_EVERY = 6
export const FINDER_LIST_AD_MAX = 3
export const FINDER_LIST_AD_SHORT = 3

export function finderListAdSlot(
  indexZero: number,
  total: number,
  first = FINDER_LIST_AD_FIRST,
  every = FINDER_LIST_AD_EVERY,
  maxAds = FINDER_LIST_AD_MAX,
): number | null {
  const n = indexZero + 1
  if (total <= FINDER_LIST_AD_SHORT || n >= total) return null
  if (total <= first) return n === FINDER_LIST_AD_SHORT ? 0 : null
  if (n === first) return 0
  if (n > first && (n - first) % every === 0) {
    const slot = (n - first) / every
    if (slot > 0 && slot < maxAds) return slot
  }
  return null
}
