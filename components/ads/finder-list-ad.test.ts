import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { finderListAdSlot } from './should-place-list-ad'

describe('finder list ads', () => {
  it('skips short lists', () => {
    assert.equal(finderListAdSlot(0, 3), null)
    assert.equal(finderListAdSlot(2, 3), null)
  })

  it('places the first unit after 3 cards when the list has 4', () => {
    assert.equal(finderListAdSlot(2, 4), 0)
    assert.equal(finderListAdSlot(3, 4), null)
  })

  it('places the first unit after 4 cards on a longer list', () => {
    assert.equal(finderListAdSlot(3, 20), 0)
    assert.equal(finderListAdSlot(2, 20), null)
  })

  it('repeats every 6 cards and caps at 3 in-feed slots', () => {
    assert.equal(finderListAdSlot(9, 20), 1)
    assert.equal(finderListAdSlot(15, 20), 2)
    assert.equal(finderListAdSlot(21, 40), null)
    assert.equal(finderListAdSlot(19, 20), null)
  })
})
