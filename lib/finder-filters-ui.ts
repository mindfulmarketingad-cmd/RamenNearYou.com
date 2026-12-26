/** UI helpers for the /nearme filter hide/show toggle. */

export const FINDER_FILTERS_PANEL_ID = 'nearme-filter-controls'
export const FINDER_FILTERS_HIDDEN_KEY = 'rny-nearme-filters-hidden'

export function countActiveFinderFilters(opts: {
  chipsOn: readonly string[]
  appliedFilters: readonly string[]
  minRating: number | null
  filterQuery: string
  filterNameWords?: readonly string[]
}): number {
  const keys = new Set<string>()
  for (const key of opts.chipsOn) keys.add(key)
  for (const key of opts.appliedFilters) keys.add(key)
  if ((opts.minRating ?? 0) >= 4.5) keys.add('rating-45')
  else if (opts.minRating != null && opts.minRating > 0) keys.add('min-rating')

  let count = keys.size
  const query = opts.filterQuery.trim()
  if (!query) return count

  const nameWords = opts.filterNameWords ?? []
  if (nameWords.length > 0 || count === 0) count += 1
  return count
}

export function finderFiltersToggleLabel(hidden: boolean, activeCount: number): string {
  if (!hidden) return 'Hide filters'
  if (activeCount > 0) return `Show filters (${activeCount})`
  return 'Show filters'
}

export function readFinderFiltersHidden(raw: string | null): boolean {
  return raw === '1'
}

export function writeFinderFiltersHidden(hidden: boolean): string {
  return hidden ? '1' : '0'
}
