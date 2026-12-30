// First-person lines that claim the site visited, tasted, or surveyed a
// restaurant. City guides and "best of" lists that use this voice are
// removed from the index. Cooking explainers stay unless they use one of
// the strong phrases.

const STRONG_VISIT =
  /personally visited|first-hand|\btried every\b|\bwe drove\b|\bwe ate\b|\bcalled every\b/i

const SOFT_VISIT =
  /\b(we|i)(?:'ve| have)?\s+(tried|tasted|ate|eaten|ordered|visited|drove|called)\b/i

const VISIT_CATEGORIES = new Set([
  'Best Of',
  'City Guides',
  'Restaurant Review',
  'Reviews',
  'Delivery',
  'Chain Locations',
  'Late Night',
])

export function claimsUnverifiedVisit(
  text: string | null | undefined,
  category?: string,
): boolean {
  if (!text) return false
  if (STRONG_VISIT.test(text)) return true
  if (!SOFT_VISIT.test(text)) return false
  return !!category && VISIT_CATEGORIES.has(category)
}
