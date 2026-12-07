/** Place an in-feed ad after every `every` items, capped at `maxAds`.
 *  Never after the last item (avoids sitting on a "Show more" or CTA).
 *  On short lists, place a single ad after the 3rd item when there is a 4th. */
export function shouldPlaceListAd(indexZero: number, total: number, every = 8, maxAds = 2) {
  const n = indexZero + 1
  if (n >= total) return false
  if (total < every) return n === 3 && total > 3
  return n % every === 0 && n / every <= maxAds
}
