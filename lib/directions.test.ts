import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  appleDirectionsUrl,
  directionsDataAttrs,
  googleDirectionsUrl,
  isAppleTouchDevice,
  isMobileDirectionsDevice,
} from './directions'
import { getListingPage, listingDirectionsUrl } from './listing-pages'

describe('directions URLs', () => {
  it('builds Google and Apple directions from real coordinates', () => {
    const target = {
      lat: 33.8159957,
      lng: -84.3902831,
      address: '2277 Peachtree Rd NE B, Atlanta, GA 30309',
      name: 'Okiboru Tsukemen & Ramen',
    }
    assert.equal(
      googleDirectionsUrl(target),
      'https://www.google.com/maps/dir/?api=1&destination=33.8159957%2C-84.3902831',
    )
    assert.equal(
      appleDirectionsUrl(target),
      'https://maps.apple.com/?daddr=33.8159957%2C-84.3902831&q=Okiboru+Tsukemen+%26+Ramen',
    )
  })

  it('falls back to the stored address and skips empty locations', () => {
    assert.equal(
      googleDirectionsUrl({ address: '100 Main St, Atlanta, GA 30303' }),
      'https://www.google.com/maps/dir/?api=1&destination=100%20Main%20St%2C%20Atlanta%2C%20GA%2030303',
    )
    assert.equal(
      appleDirectionsUrl({ address: '100 Main St, Atlanta, GA 30303', name: 'Sample Ramen' }),
      'https://maps.apple.com/?daddr=100+Main+St%2C+Atlanta%2C+GA+30303&q=Sample+Ramen',
    )
    assert.equal(googleDirectionsUrl({}), null)
    assert.equal(appleDirectionsUrl({ lat: 0, lng: 0 }), null)
  })

  it('detects iPhone, Android, and iPadOS reporting as Mac', () => {
    assert.equal(isAppleTouchDevice({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' }), true)
    assert.equal(isAppleTouchDevice({ platform: 'MacIntel', maxTouchPoints: 5, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)' }), true)
    assert.equal(isAppleTouchDevice({ platform: 'MacIntel', maxTouchPoints: 0, userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)' }), false)
    assert.equal(isMobileDirectionsDevice({ userAgent: 'Mozilla/5.0 (Linux; Android 14)' }), true)
    assert.equal(isMobileDirectionsDevice({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }), false)
  })

  it('marks listing directions links with the shared data attributes', () => {
    const attrs = directionsDataAttrs({
      lat: 33.8159957,
      lng: -84.3902831,
      address: '2277 Peachtree Rd NE B, Atlanta, GA 30309',
      name: 'Okiboru Tsukemen & Ramen',
    })
    assert.equal(attrs['data-directions'], '')
    assert.equal(attrs['data-lat'], '33.8159957')
    assert.equal(attrs['data-lng'], '-84.3902831')
    assert.equal(attrs['data-address'], '2277 Peachtree Rd NE B, Atlanta, GA 30309')
  })
})

describe('listing directions href', () => {
  it('uses a universal Google Maps directions URL from listing coordinates', () => {
    const okiboru = getListingPage('atlanta', 'georgia', 'okiboru-tsukemen-ramen')
    assert.ok(okiboru)
    assert.equal(
      listingDirectionsUrl(okiboru!),
      `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${okiboru!.latitude},${okiboru!.longitude}`)}`,
    )
  })

  it('wires the shared rewrite script and listing directions attributes', () => {
    const listing = readFileSync('components/restaurant-listing.tsx', 'utf8')
    const map = readFileSync('components/listing-minimap.tsx', 'utf8')
    const layout = readFileSync('app/layout.tsx', 'utf8')
    const script = readFileSync('public/directions.js', 'utf8')
    assert.match(listing, /<DirectionsLink/)
    assert.match(map, /data-directions|DirectionsLink/)
    assert.match(layout, /src="\/directions\.js"/)
    assert.match(layout, /defer/)
    assert.match(script, /maps\.apple\.com/)
    assert.match(script, /MacIntel/)
    assert.match(script, /data-directions/)
    assert.doesNotMatch(layout, /<script src="\/directions\.js"><\/script>/)
  })
})
