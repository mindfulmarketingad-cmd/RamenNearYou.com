import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { BROTH, isOpenAt, milesBetween, searchSpots, usOffsetMinutes, type Spot } from './finder'

function spot(partial: Partial<Spot> & Pick<Spot, 'id' | 'name' | 'city' | 'stateCode'>): Spot {
  return {
    state: partial.state ?? partial.stateCode,
    neighborhood: '',
    zip: '',
    street: '1 Main St',
    lat: 33.75,
    lng: -84.39,
    rating: 4.5,
    reviews: 100,
    phone: '',
    website: '',
    photo: '',
    price: '$$',
    hours: null,
    broth: 0,
    blurb: '',
    closedTemp: false,
    ...partial,
  }
}

const spots: Spot[] = [
  spot({ id: 0, name: 'Okiboru Tsukemen & Ramen', city: 'Atlanta', state: 'Georgia', stateCode: 'GA', zip: '30309', neighborhood: 'Colonial Homes', lat: 33.816, lng: -84.39, rating: 4.8, reviews: 1099, broth: BROTH.tonkotsu, hours: { Monday: ['11:30AM-3PM', '5-9PM'] } }),
  spot({ id: 1, name: 'E Ramen +', city: 'Atlanta', state: 'Georgia', stateCode: 'GA', zip: '30309', neighborhood: 'Midtown Atlanta', lat: 33.79, lng: -84.38, rating: 4.6, reviews: 200, broth: BROTH.miso }),
  spot({ id: 2, name: 'JINYA Ramen Bar', city: 'Chicago', state: 'Illinois', stateCode: 'IL', zip: '60611', lat: 41.89, lng: -87.62, rating: 4.4, reviews: 800, broth: BROTH.spicy | BROTH.tonkotsu }),
  spot({ id: 3, name: 'New York Ramen', city: 'New York', state: 'New York', stateCode: 'NY', zip: '10003', lat: 40.73, lng: -73.99, rating: 4.2, reviews: 50 }),
  spot({ id: 4, name: 'Hood Noodles', city: 'Decatur', state: 'Georgia', stateCode: 'GA', zip: '30030', neighborhood: 'Oakhurst', lat: 33.77, lng: -84.29, rating: 4.9, reviews: 20 }),
]

const base = { origin: null, sort: 'rating' as const, minRating: 0, openNow: false, tags: 0, now: Date.parse('2026-01-05T17:00:00Z') }

describe('finder search', () => {
  it('matches a city and state', () => {
    const { ranked, summary } = searchSpots(spots, { ...base, text: 'Atlanta, GA' })
    assert.deepEqual(ranked.map((r) => r.spot.id), [0, 1])
    assert.equal(summary, 'Atlanta, GA')
  })

  it('treats New York as a city, not only the state', () => {
    const { ranked } = searchSpots(spots, { ...base, text: 'New York' })
    assert.deepEqual(ranked.map((r) => r.spot.id), [3])
  })

  it('matches a state name when it is not a city', () => {
    const { ranked } = searchSpots(spots, { ...base, text: 'Illinois' })
    assert.deepEqual(ranked.map((r) => r.spot.id), [2])
  })

  it('matches a ZIP and includes a nearby shop', () => {
    const { ranked, origin } = searchSpots(spots, { ...base, text: '30309', sort: 'closest' })
    assert.ok(origin)
    assert.ok(ranked.some((r) => r.spot.id === 0))
    assert.ok(ranked.some((r) => r.spot.id === 4))
    assert.ok((ranked[0].miles ?? 99) <= (ranked[1].miles ?? 99))
  })

  it('matches a restaurant name', () => {
    const { ranked } = searchSpots(spots, { ...base, text: 'okiboru' })
    assert.equal(ranked[0]?.spot.id, 0)
  })

  it('matches a neighborhood', () => {
    const { ranked } = searchSpots(spots, { ...base, text: 'Oakhurst' })
    assert.equal(ranked[0]?.spot.id, 4)
  })

  it('filters by minimum rating and broth', () => {
    const { ranked } = searchSpots(spots, { ...base, text: 'Georgia', minRating: 4.7, tags: BROTH.tonkotsu })
    assert.deepEqual(ranked.map((r) => r.spot.id), [0])
  })

  it('filters to spots open at a known instant', () => {
    const open = searchSpots(spots, { ...base, text: 'Atlanta', openNow: true, now: Date.parse('2026-01-05T17:00:00Z') })
    assert.deepEqual(open.ranked.map((r) => r.spot.id), [0])
    const closed = searchSpots(spots, { ...base, text: 'Atlanta', openNow: true, now: Date.parse('2026-01-05T21:00:00Z') })
    assert.equal(closed.ranked.length, 0)
  })

  it('sorts by distance from an origin', () => {
    const { ranked } = searchSpots(spots, { ...base, text: '', origin: { lat: 33.816, lng: -84.39 }, sort: 'closest' })
    assert.equal(ranked[0]?.spot.id, 0)
    assert.ok((ranked[0].miles ?? 1) < 0.2)
  })
})

describe('hours timezone', () => {
  it('uses Eastern time for Atlanta in January', () => {
    assert.equal(usOffsetMinutes(33.75, -84.39, Date.parse('2026-01-05T17:00:00Z')), -5 * 60)
    const atlanta = spots[0]
    assert.equal(isOpenAt(atlanta, Date.parse('2026-01-05T17:00:00Z')), true)
    assert.equal(milesBetween(33.816, -84.39, 33.816, -84.39), 0)
  })
})
