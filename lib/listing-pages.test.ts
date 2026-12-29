import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { restaurants } from './restaurants'
import {
  getListingCatalog,
  getListingPage,
  indexableListingPages,
  listingH1,
  listingMetaDescription,
  listingPath,
  listingSkipReason,
  listingTitle,
  nearbyListingPages,
  LISTING_TITLE_MAX,
} from './listing-pages'

describe('listing page catalog', () => {
  it('restores the original /city/state/restaurant URLs for complete listings', () => {
    const okiboru = getListingPage('atlanta', 'georgia', 'okiboru-tsukemen-ramen')
    assert.ok(okiboru)
    assert.equal(listingPath(okiboru!), '/atlanta/georgia/okiboru-tsukemen-ramen')
    assert.equal(okiboru?.name, 'Okiboru Tsukemen & Ramen')
  })

  it('skips listings with no rating and keeps unique ASCII paths', () => {
    const catalog = getListingCatalog()
    assert.ok(catalog.pages.length > 7000)
    assert.equal(catalog.skippedCounts['no-rating'], restaurants.filter((r) => r.rating == null).length)
    assert.ok(catalog.pages.every((r) => listingSkipReason(r) == null))
    assert.equal(new Set(catalog.pages.map(listingPath)).size, catalog.pages.length)
  })

  it('keeps listing titles at 60 characters or fewer and leads with the restaurant name', () => {
    for (const r of getListingCatalog().pages.slice(0, 200)) {
      const title = listingTitle(r)
      assert.ok(title.length <= LISTING_TITLE_MAX, title)
      assert.ok(title.startsWith(r.name) || r.name.startsWith(title), title)
      assert.equal(listingH1(r), title.replace(/ \| RamenNearYou$/, ''))
      assert.ok(listingMetaDescription(r).includes(r.name))
    }
  })

  it('links 6 to 10 nearby real listing pages', () => {
    const r = getListingPage('atlanta', 'georgia', 'okiboru-tsukemen-ramen')
    assert.ok(r)
    const nearby = nearbyListingPages(r!)
    assert.ok(nearby.length >= 6 && nearby.length <= 10)
    assert.ok(nearby.every((item) => listingPath(item) !== listingPath(r!)))
    assert.ok(nearby.every((item) => getListingPage(item.citySlug, item.stateSlug, item.slug)))
  })

  it('leaves permanently closed listings out of the indexable set', () => {
    const closed = getListingCatalog().pages.filter((r) => r.businessStatus === 'CLOSED_PERMANENTLY')
    const indexable = new Set(indexableListingPages().map(listingPath))
    assert.ok(closed.every((r) => !indexable.has(listingPath(r))))
  })
})
