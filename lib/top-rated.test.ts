import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { isTopRatedHighlight, TOP_RATED_MIN } from './top-rated'

describe('top-rated card highlight', () => {
  it('uses 4.5 as the highlight threshold', () => {
    assert.equal(TOP_RATED_MIN, 4.5)
  })

  it('does not highlight 4.4 or missing ratings', () => {
    assert.equal(isTopRatedHighlight(4.4), false)
    assert.equal(isTopRatedHighlight(4.49), false)
    assert.equal(isTopRatedHighlight(null), false)
    assert.equal(isTopRatedHighlight(undefined), false)
  })

  it('highlights 4.5 and 4.8', () => {
    assert.equal(isTopRatedHighlight(4.5), true)
    assert.equal(isTopRatedHighlight(4.8), true)
    assert.equal(isTopRatedHighlight(5), true)
  })
})
