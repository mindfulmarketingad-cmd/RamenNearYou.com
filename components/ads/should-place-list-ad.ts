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
