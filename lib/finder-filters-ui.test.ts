import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  countActiveFinderFilters,
  finderFiltersToggleLabel,
  readFinderFiltersHidden,
  writeFinderFiltersHidden,
} from './finder-filters-ui'

describe('finder filter hide/show', () => {
  it('labels the expanded and collapsed toggle', () => {
    assert.equal(finderFiltersToggleLabel(false, 0), 'Hide filters')
    assert.equal(finderFiltersToggleLabel(false, 2), 'Hide filters')
    assert.equal(finderFiltersToggleLabel(true, 0), 'Show filters')
    assert.equal(finderFiltersToggleLabel(true, 2), 'Show filters (2)')
  })

  it('counts chips, query filters, rating, and leftover name search', () => {
    assert.equal(countActiveFinderFilters({
      chipsOn: [],
      appliedFilters: [],
      minRating: null,
      filterQuery: '',
    }), 0)

    assert.equal(countActiveFinderFilters({
      chipsOn: ['vegan', 'open-late'],
      appliedFilters: ['vegan'],
      minRating: null,
      filterQuery: '',
    }), 2)

    assert.equal(countActiveFinderFilters({
      chipsOn: ['rating-45'],
      appliedFilters: [],
      minRating: 4.5,
      filterQuery: '',
    }), 1)

    assert.equal(countActiveFinderFilters({
      chipsOn: [],
      appliedFilters: ['vegan'],
      minRating: null,
      filterQuery: 'vegan',
    }), 1)

    assert.equal(countActiveFinderFilters({
      chipsOn: ['vegan'],
      appliedFilters: ['vegan'],
      minRating: null,
      filterQuery: 'ippudo',
      filterNameWords: ['ippudo'],
    }), 2)
  })

  it('round-trips the hidden preference without touching filter values', () => {
    assert.equal(readFinderFiltersHidden(null), false)
    assert.equal(readFinderFiltersHidden('0'), false)
    assert.equal(readFinderFiltersHidden('1'), true)
    assert.equal(writeFinderFiltersHidden(true), '1')
    assert.equal(writeFinderFiltersHidden(false), '0')
  })
})
