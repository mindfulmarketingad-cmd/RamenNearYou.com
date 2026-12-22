import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { finderListAdSlot } from './should-place-list-ad'

describe('finder list ads', () => {
  it('skips short lists', () => {
    assert.equal(finderListAdSlot(0, 3), null)
    assert.equal(finderListAdSlot(2, 3), null)
  })

  it('places the first unit after 3 cards on a short 4–6 card list', () => {
    assert.equal(finderListAdSlot(2, 4), 0)
    assert.equal(finderListAdSlot(3, 4), null)
    assert.equal(finderListAdSlot(2, 6), 0)
    assert.equal(finderListAdSlot(5, 6), null)
  })

  it('places the first unit after 6 cards so a 3-column row stays intact', () => {
    assert.equal(finderListAdSlot(5, 20), 0)
    assert.equal(finderListAdSlot(4, 20), null)
    assert.equal(finderListAdSlot(2, 20), null)
  })

  it('repeats every 6 cards and caps at 3 in-feed slots', () => {
    assert.equal(finderListAdSlot(11, 20), 1)
    assert.equal(finderListAdSlot(17, 20), 2)
    assert.equal(finderListAdSlot(23, 40), null)
    assert.equal(finderListAdSlot(19, 20), null)
  })
})
