import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  luckyPlaceKey,
  milesFromKm,
  nearbyLuckyPool,
  pickLuckyFromPool,
  rankNearbyPlaces,
} from './lucky-pick'
import type { SearchPlace } from './search-places'

function place(partial: Partial<SearchPlace> & Pick<SearchPlace, 'n' | 'c' | 's' | 'la' | 'lo'>): SearchPlace {
  return {
    h: '/',
    r: 4.6,
    rc: 200,
    k: [],
    x: 2,
    ...partial,
  }
}

/** Rough north offset: 1 degree latitude ≈ 69 miles. */
function northOf(lat: number, miles: number): number {
  return lat + miles / 69
}

const ATLANTA = { lat: 33.78, lng: -84.38 }

function atlantaShop(id: number, miles: number): SearchPlace {
  return place({
    n: `Atlanta Shop ${id}`,
    c: 'Atlanta',
    s: 'GA',
    z: '30309',
    la: northOf(ATLANTA.lat, miles),
    lo: ATLANTA.lng,
  })
}

describe('nearby lucky pool', () => {
  it('picks from the closest local shops and ignores a shop hundreds of miles away', () => {
    const shops = [
      ...Array.from({ length: 24 }, (_, i) => atlantaShop(i, 0.4 + i * 0.8)),
      place({ n: 'Far Chicago Bowl', c: 'Chicago', s: 'IL', z: '60611', la: 41.89, lo: -87.62 }),
    ]
    const ranked = rankNearbyPlaces(shops, ATLANTA)
    const pool = nearbyLuckyPool(ranked)
    assert.equal(pool.length, 20)
    assert.ok(pool.every((row) => milesFromKm(row.d) <= 25))
    assert.ok(pool.every((row) => row.c === 'Atlanta'))
    assert.ok(!pool.some((row) => row.n === 'Far Chicago Bowl'))
    const farthest = milesFromKm(pool[pool.length - 1].d)
    const chicago = ranked.find((row) => row.n === 'Far Chicago Bowl')
    assert.ok(chicago)
    assert.ok(milesFromKm(chicago.d) > 500)
    assert.ok(farthest < 25)
  })

  it('uses the closest 10 shops when fewer than 10 sit within 25 miles', () => {
    const shops = [
      atlantaShop(0, 4),
      atlantaShop(1, 8),
      atlantaShop(2, 12),
      atlantaShop(3, 16),
      atlantaShop(4, 20),
      atlantaShop(5, 24),
      atlantaShop(6, 28),
      atlantaShop(7, 32),
      atlantaShop(8, 36),
      atlantaShop(9, 40),
      atlantaShop(10, 48),
      place({ n: 'Far Chicago Bowl', c: 'Chicago', s: 'IL', la: 41.89, lo: -87.62 }),
    ]
    const pool = nearbyLuckyPool(rankNearbyPlaces(shops, ATLANTA))
    assert.equal(pool.length, 10)
    assert.deepEqual(pool.map((row) => row.n), shops.slice(0, 10).map((row) => row.n))
    assert.ok(!pool.some((row) => row.n === 'Far Chicago Bowl'))
    assert.ok(milesFromKm(pool[9].d) < 50)
  })

  it('handles a tiny local pool without inventing extra shops', () => {
    const shops = [atlantaShop(0, 1.2), atlantaShop(1, 3.4)]
    const pool = nearbyLuckyPool(rankNearbyPlaces(shops, ATLANTA))
    assert.equal(pool.length, 2)
    assert.deepEqual(pool.map((row) => row.n), ['Atlanta Shop 0', 'Atlanta Shop 1'])
  })
})

describe('lucky re-spin', () => {
  const pool = [atlantaShop(0, 1), atlantaShop(1, 2), atlantaShop(2, 3)]

  it('avoids the shop just shown on the next spin', () => {
    const first = pickLuckyFromPool(pool, [], luckyPlaceKey, () => 0)
    assert.ok(first)
    const second = pickLuckyFromPool(pool, first.seen, luckyPlaceKey, () => 0, luckyPlaceKey(first.pick))
    assert.ok(second)
    assert.notEqual(luckyPlaceKey(second.pick), luckyPlaceKey(first.pick))
  })

  it('cycles the nearby pool before repeating, and still skips the last shop', () => {
    let seen = new Set<string>()
    let last: string | null = null
    const shown: string[] = []
    for (let i = 0; i < 3; i++) {
      const next = pickLuckyFromPool(pool, seen, luckyPlaceKey, () => 0, last)
      assert.ok(next)
      shown.push(luckyPlaceKey(next.pick))
      seen = next.seen
      last = luckyPlaceKey(next.pick)
    }
    assert.equal(new Set(shown).size, 3)
    const again = pickLuckyFromPool(pool, seen, luckyPlaceKey, () => 0, last)
    assert.ok(again)
    assert.notEqual(luckyPlaceKey(again.pick), last)
  })

  it('returns the only shop when the pool has one listing', () => {
    const only = [atlantaShop(0, 1)]
    const first = pickLuckyFromPool(only, [], luckyPlaceKey, () => 0.9)
    assert.ok(first)
    assert.equal(first.pick.n, 'Atlanta Shop 0')
    const second = pickLuckyFromPool(only, first.seen, luckyPlaceKey, () => 0.1, luckyPlaceKey(first.pick))
    assert.ok(second)
    assert.equal(second.pick.n, 'Atlanta Shop 0')
  })

  it('returns null for an empty pool', () => {
    assert.equal(pickLuckyFromPool([], [], luckyPlaceKey), null)
  })
})
