import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { listingMatchesPlusFilter, listingMatchesPlusFilters, type PlusFilterListing } from './plus-filters'

const shop: PlusFilterListing = {
  name: 'Shio Ramen House',
  description: 'A spicy miso bowl and vegan options.',
  subtypes: 'Ramen restaurant',
  rating: 4.6,
  reviewCount: 220,
  priceRange: '$$',
  phone: '+1 404-555-0100',
  website: 'https://example.com',
  hours: { Monday: ['Open 24 hours'] },
  veganOptions: true,
}

describe('plus filters', () => {
  it('matches rating, price, reviews, contact fields, and real listing keywords', () => {
    assert.equal(listingMatchesPlusFilter(shop, 'rating-45'), true)
    assert.equal(listingMatchesPlusFilter(shop, 'price-2'), true)
    assert.equal(listingMatchesPlusFilter(shop, 'reviews-200'), true)
    assert.equal(listingMatchesPlusFilter(shop, 'has-website'), true)
    assert.equal(listingMatchesPlusFilter(shop, 'has-phone'), true)
    assert.equal(listingMatchesPlusFilter(shop, 'shio'), true)
    assert.equal(listingMatchesPlusFilter(shop, 'spicy'), true)
    assert.equal(listingMatchesPlusFilter(shop, 'vegan'), true)
    assert.equal(listingMatchesPlusFilter(shop, 'tonkotsu'), false)
  })

  it('requires every selected filter', () => {
    assert.equal(listingMatchesPlusFilters(shop, ['rating-40', 'has-phone', 'miso']), true)
    assert.equal(listingMatchesPlusFilters(shop, ['rating-40', 'shoyu']), false)
  })

  it('does not invent broth matches from unrelated names', () => {
    const plain: PlusFilterListing = { name: 'Neighborhood Noodles', description: 'Bowls and sides.' }
    assert.equal(listingMatchesPlusFilter(plain, 'tonkotsu'), false)
    assert.equal(listingMatchesPlusFilter(plain, 'shoyu'), false)
    assert.equal(listingMatchesPlusFilter(plain, 'shio'), false)
  })
})
