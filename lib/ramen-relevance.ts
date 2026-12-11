// How closely a listing matches what a "ramen near me" searcher wants.
//   2: a ramen shop (ramen named in its name, categories or description)
//   1: noodles or Japanese food that usually has ramen on the menu
//   0: something else (Korean BBQ, Thai, bubble tea, buffets, ...)
// Used to rank city pages ramen-first and to keep off-topic listing pages out
// of Google's index (lib/thin-pages.ts).
type Rankable = {
  name: string
  subtypes?: unknown
  description?: string | null
  rating?: number | null
  reviewCount?: number | null
}

const RAMEN = /ramen|tsukemen|mazemen|tantanmen|ramyeon/i
const NOODLE_OR_JAPANESE = /noodle|udon|soba|izakaya|japanese|\bpho\b|phở|hand[- ]pulled|lamian/i

function haystack(r: Rankable): string {
  const sub = typeof r.subtypes === 'string' ? r.subtypes : Array.isArray(r.subtypes) ? r.subtypes.join(' ') : ''
  return `${r.name} ${sub} ${r.description ?? ''}`
}

export function ramenTier(r: Rankable): 0 | 1 | 2 {
  const text = haystack(r)
  if (RAMEN.test(text)) return 2
  if (NOODLE_OR_JAPANESE.test(text)) return 1
  return 0
}

/** Rating pulled toward 4.2 until a place has enough reviews to trust it, so a
 *  5.0 from 3 reviews does not outrank a 4.6 from 900. */
export function weightedRating(r: Rankable): number {
  const n = r.reviewCount ?? 0
  const rating = r.rating ?? 0
  if (!rating) return 0
  return (rating * n + 4.2 * 20) / (n + 20)
}

/** Sort comparator: ramen shops first, then by review-weighted rating. */
export function compareForRamen(a: Rankable, b: Rankable): number {
  return ramenTier(b) - ramenTier(a) || weightedRating(b) - weightedRating(a) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0)
}
