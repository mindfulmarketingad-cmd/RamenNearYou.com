/** Cards at or above this Google rating get the yellow highlight treatment. */
export const TOP_RATED_MIN = 4.5

/** True when a shop's public rating is 4.5 stars or higher. */
export function isTopRatedHighlight(rating: number | null | undefined): boolean {
  return typeof rating === 'number' && Number.isFinite(rating) && rating >= TOP_RATED_MIN
}
