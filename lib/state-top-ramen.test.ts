import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { weightedRating } from './ramen-relevance'
import type { Restaurant } from './restaurants'
import {
  compareStateTop,
  getStateTopRamen,
  rankStateShops,
  stateAnchorId,
  stateTopHeading,
} from './state-top-ramen'

function shop(partial: Partial<Restaurant> & Pick<Restaurant, 'name' | 'city' | 'stateCode'>): Restaurant {
  return {
    slug: partial.name.toLowerCase().replace(/\s+/g, '-'),
    citySlug: partial.city.toLowerCase().replace(/\s+/g, '-'),
    stateSlug: 'california',
    phone: '',
    website: '',
    address: '',
    street: '',
    county: '',
    state: 'California',
    postalCode: '',
    latitude: 34,
    longitude: -118,
    rating: 4.5,
    reviewCount: 100,
    reviewsPerScore: null,
    photosCount: 0,
    photo: '',
    logo: '',
    businessStatus: 'OPERATIONAL',
    hours: null,
    priceRange: '',
    description: 'Ramen shop',
    menuLink: '',
    orderLinks: '',
    googleMapsLink: '',
    placeId: '',
    subtypes: 'Ramen restaurant',
    amenities: {
      delivery: false, takeout: true, dineIn: true, outdoorSeating: false,
      alcohol: false, veganOptions: false, vegetarianOptions: false,
      acceptsReservations: false, wheelchairAccessible: false,
      casual: true, cozy: false, trendy: false, familyFriendly: false,
      parking: false, creditCards: true,
    },
    ...partial,
  }
}

describe('state top ramen ranking', () => {
  it('lets a well-reviewed 4.8 beat a 5.0 with one review', () => {
    const sparse = shop({ name: 'Tiny Perfect Bowl', city: 'Oakland', stateCode: 'CA', rating: 5, reviewCount: 1 })
    const proven = shop({ name: 'Neighborhood Favorite', city: 'Los Angeles', stateCode: 'CA', rating: 4.8, reviewCount: 1200 })
    assert.ok(weightedRating(proven) > weightedRating(sparse))
    assert.ok(compareStateTop(proven, sparse) < 0)
    assert.deepEqual(
      rankStateShops([sparse, proven]).map((row) => row.name),
      ['Neighborhood Favorite', 'Tiny Perfect Bowl'],
    )
  })

  it('drops permanently closed shops, unrated shops, and non-ramen listings', () => {
    const ranked = rankStateShops([
      shop({ name: 'Open Ramen', city: 'San Diego', stateCode: 'CA', rating: 4.6, reviewCount: 400 }),
      shop({ name: 'Closed Ramen', city: 'San Diego', stateCode: 'CA', rating: 4.9, reviewCount: 900, businessStatus: 'CLOSED_PERMANENTLY' }),
      shop({ name: 'Unrated Ramen', city: 'San Diego', stateCode: 'CA', rating: null, reviewCount: 50 }),
      shop({ name: 'Sushi Palace', city: 'San Diego', stateCode: 'CA', rating: 4.9, reviewCount: 2000, subtypes: 'Sushi restaurant', description: 'Sushi and grill' }),
      shop({ name: 'American Buildings J&S', city: 'Sacramento', stateCode: 'CA', rating: 5, reviewCount: 164, subtypes: 'Construction company, Contractor', description: "One of Sacramento's highest-rated ramen spots" }),
    ])
    assert.deepEqual(ranked.map((row) => row.name), ['Open Ramen'])
  })

  it('does not pad a short state list', () => {
    const ranked = rankStateShops([
      shop({ name: 'One', city: 'Louisville', stateCode: 'KY', state: 'Kentucky', rating: 4.7, reviewCount: 900 }),
      shop({ name: 'Two', city: 'Lexington', stateCode: 'KY', state: 'Kentucky', rating: 4.4, reviewCount: 200 }),
    ])
    assert.equal(ranked.length, 2)
    assert.equal(stateTopHeading('Kentucky', ranked.length), 'Top 2 Ramen Restaurants in Kentucky')
    assert.equal(stateTopHeading('North Dakota', 1), 'Top Ramen Restaurant in North Dakota')
    assert.equal(stateTopHeading('California', 10), 'Top 10 Ramen Restaurants in California')
    assert.equal(stateAnchorId('new-york'), 'state-new-york')
  })

  it('builds A–Z groups from the live dataset without inventing states', () => {
    const groups = getStateTopRamen()
    assert.ok(groups.length > 0)
    assert.deepEqual(groups.map((g) => g.name), [...groups.map((g) => g.name)].sort((a, b) => a.localeCompare(b)))
    assert.ok(groups.every((g) => g.shops.length > 0 && g.shops.length <= 10))
    assert.ok(groups.every((g) => g.shops.length === Math.min(10, g.listed)))
    assert.ok(groups.some((g) => g.code === 'DC'))
    assert.ok(!groups.some((g) => g.code === 'QC'))
    const california = groups.find((g) => g.code === 'CA')
    assert.ok(california)
    assert.equal(california?.shops.length, 10)
    assert.ok((california?.shops[0]?.reviewCount ?? 0) > 1)
  })
})
