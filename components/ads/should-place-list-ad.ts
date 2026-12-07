/** Place an in-feed ad after every `every` items, capped at `maxAds`.
 *  Never after the last item (avoids sitting on a "Show more" or CTA).
 *  On short lists, place a single ad after the 3rd item when there is a 4th.
 *  When a filter-bar ad already sits above the list (`afterFilterAd`), skip
 *  that early break and cap at one in-feed unit so the page stays at ~3–4 ads. */
export function shouldPlaceListAd(
  indexZero: number,
  total: number,
  every = 8,
  maxAds = 2,
  afterFilterAd = false,
) {
  const n = indexZero + 1
  if (n >= total) return false
  if (afterFilterAd) {
    return n % every === 0 && n / every <= 1
  }
  if (total < every) return n === 3 && total > 3
  return n % every === 0 && n / every <= maxAds
}
