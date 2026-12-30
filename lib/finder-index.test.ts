import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { highlightTags, isQuickLunch } from './finder-index'
import type { Restaurant } from './restaurants'

function shop(partial: Partial<Restaurant> & Pick<Restaurant, 'name'>): Restaurant {
  return {
    slug: 'shop',
    citySlug: 'atlanta',
    stateSlug: 'georgia',
    phone: '',
    website: '',
    address: '1 Main St',
    street: '1 Main St',
    city: 'Atlanta',
    county: '',
    state: 'Georgia',
    stateCode: 'GA',
    postalCode: '30309',
    latitude: 33.75,
    longitude: -84.39,
    rating: 4.6,
    reviewCount: 100,
    reviewsPerScore: null,
    photosCount: 0,
    photo: '',
    logo: '',
    businessStatus: 'OPERATIONAL',
    hours: null,
    priceRange: '$$',
    description: '',
    menuLink: '',
    orderLinks: '',
    googleMapsLink: '',
    placeId: 'abc',
    subtypes: 'Ramen restaurant',
    amenities: {
      delivery: true,
      takeout: true,
      dineIn: true,
      outdoorSeating: false,
      alcohol: false,
      veganOptions: false,
      vegetarianOptions: true,
      acceptsReservations: false,
      wheelchairAccessible: true,
      casual: true,
      cozy: false,
      trendy: false,
      familyFriendly: false,
      parking: true,
      creditCards: true,
    },
    ...partial,
  }
}

describe('finder highlight tags and quick lunch', () => {
  it('marks casual takeout without reservations as quick lunch', () => {
    assert.equal(isQuickLunch(shop({ name: 'Counter Ramen' })), true)
    assert.equal(isQuickLunch(shop({
      name: 'Reserved Ramen',
      amenities: { ...shop({ name: 'x' }).amenities, acceptsReservations: true },
    })), false)
    assert.equal(isQuickLunch(shop({
      name: 'Takeout Counter',
      amenities: { ...shop({ name: 'x' }).amenities, dineIn: false, casual: false },
    })), true)
  })

  it('surfaces up to three real highlight tags', () => {
    const tags = highlightTags(shop({ name: 'Okiboru', subtypes: 'Ramen restaurant, Japanese restaurant' }), ['tonkotsu', 'tsukemen'])
    assert.deepEqual(tags, ['Tonkotsu', 'Tsukemen', 'Vegetarian'])
    assert.ok(tags.length <= 3)
  })
})
