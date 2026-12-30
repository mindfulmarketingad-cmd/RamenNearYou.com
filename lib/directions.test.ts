import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  appleMapsDirectionsUrl,
  directionsDataAttrs,
  googleDirectionsUrl,
  isAppleMapsDevice,
  isMobileDirectionsDevice,
} from './directions'
import { listingDirectionsUrl } from './listing-pages'
import { getListingPage } from './listing-pages'

describe('directions URLs', () => {
  it('builds a universal Google Maps directions URL from coordinates', () => {
    assert.equal(
      googleDirectionsUrl({ lat: 29.7427238, lng: -95.3797894, address: '3201 Louisiana St', name: 'JINYA' }),
      'https://www.google.com/maps/dir/?api=1&destination=29.7427238%2C-95.3797894',
    )
  })

  it('falls back to an encoded address when coordinates are missing', () => {
    assert.equal(
      googleDirectionsUrl({ address: '3201 Louisiana St Suite 105, Houston, TX 77006' }),
      'https://www.google.com/maps/dir/?api=1&destination=3201%20Louisiana%20St%20Suite%20105%2C%20Houston%2C%20TX%2077006',
    )
  })

  it('builds an Apple Maps URL with coordinates and the restaurant name', () => {
    assert.equal(
      appleMapsDirectionsUrl({ lat: 29.7427238, lng: -95.3797894, name: 'JINYA Ramen Bar - Midtown' }),
      'https://maps.apple.com/?daddr=29.7427238%2C-95.3797894&q=JINYA+Ramen+Bar+-+Midtown',
    )
  })

  it('detects iPhone, iPad, and iPadOS reporting as Mac with touch', () => {
    assert.equal(isAppleMapsDevice({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)' }), true)
    assert.equal(isAppleMapsDevice({ userAgent: 'Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)' }), true)
    assert.equal(isAppleMapsDevice({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 5 }), true)
    assert.equal(isAppleMapsDevice({ userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', platform: 'MacIntel', maxTouchPoints: 0 }), false)
    assert.equal(isMobileDirectionsDevice({ userAgent: 'Mozilla/5.0 (Linux; Android 14)' }), true)
    assert.equal(isMobileDirectionsDevice({ userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)' }), false)
  })

  it('exposes data attributes from real listing coordinates and address', () => {
    const listing = getListingPage('houston', 'texas', 'jinya-ramen-bar-midtown')
    assert.ok(listing)
    const href = listingDirectionsUrl(listing!)
    assert.equal(href, googleDirectionsUrl({ lat: listing!.latitude, lng: listing!.longitude, address: listing!.address }))
    assert.match(href, /^https:\/\/www\.google\.com\/maps\/dir\/\?api=1&destination=/)
    const attrs = directionsDataAttrs({
      lat: listing!.latitude,
      lng: listing!.longitude,
      address: listing!.address,
      name: listing!.name,
    })
    assert.equal(attrs['data-lat'], String(listing!.latitude))
    assert.equal(attrs['data-lng'], String(listing!.longitude))
    assert.equal(attrs['data-address'], listing!.address)
    assert.equal(attrs['data-name'], listing!.name)
  })
})
