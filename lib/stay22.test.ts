import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { getListingCatalog } from './listing-pages'
import {
  googleMapsEmbedUrl,
  hasListingCoords,
  listingHasMapLocation,
  listingMapLabel,
} from './listing-location'
import {
  STAY22_AID,
  STAY22_CAMPAIGN,
  stay22AllezUrl,
  stay22EmbedUrl,
  stayIntro,
} from './stay22'
import { getListingPage } from './listing-pages'

describe('listing location helpers', () => {
  it('accepts real coordinates and rejects missing or invalid ones', () => {
    assert.equal(hasListingCoords(33.8159957, -84.3902831), true)
    assert.equal(hasListingCoords(null, -84.39), false)
    assert.equal(hasListingCoords(33.81, null), false)
    assert.equal(hasListingCoords(0, 0), false)
    assert.equal(hasListingCoords(91, 10), false)
  })

  it('builds a keyless Google Maps embed from coordinates or address', () => {
    assert.equal(
      googleMapsEmbedUrl({ latitude: 33.8159957, longitude: -84.3902831, address: '2277 Peachtree Rd NE B, Atlanta, GA 30309' }),
      'https://www.google.com/maps?q=33.8159957,-84.3902831&z=15&output=embed',
    )
    assert.equal(
      googleMapsEmbedUrl({ latitude: null, longitude: null, address: '2277 Peachtree Rd NE B, Atlanta, GA 30309' }),
      'https://www.google.com/maps?q=2277%20Peachtree%20Rd%20NE%20B%2C%20Atlanta%2C%20GA%2030309&z=15&output=embed',
    )
    assert.equal(googleMapsEmbedUrl({ latitude: null, longitude: null, address: '' }), null)
  })
})

describe('Stay22 listing URLs', () => {
  const okiboru = getListingPage('atlanta', 'georgia', 'okiboru-tsukemen-ramen')

  it('uses the affiliate id, listing coordinates, and listing_page campaign', () => {
    assert.ok(okiboru)
    const embed = stay22EmbedUrl(okiboru!)
    const allez = stay22AllezUrl(okiboru!)
    assert.ok(embed)
    assert.ok(allez)
    const embedQ = new URL(embed!).searchParams
    const allezQ = new URL(allez!).searchParams
    assert.equal(embedQ.get('aid'), STAY22_AID)
    assert.equal(embedQ.get('campaign'), STAY22_CAMPAIGN)
    assert.equal(embedQ.get('lat'), String(okiboru!.latitude))
    assert.equal(embedQ.get('lng'), String(okiboru!.longitude))
    assert.equal(embedQ.get('address'), null)
    assert.equal(allezQ.get('aid'), STAY22_AID)
    assert.equal(allezQ.get('lat'), String(okiboru!.latitude))
    assert.equal(allezQ.get('campaign'), 'listing_page')
    assert.match(stayIntro(okiboru!), /Okiboru Tsukemen & Ramen/)
    assert.equal(listingMapLabel(okiboru!), 'Map of Okiboru Tsukemen & Ramen in Atlanta, GA')
  })

  it('falls back to the stored address and skips listings with no location', () => {
    const addressOnly = {
      name: 'Sample Ramen',
      city: 'Atlanta',
      stateCode: 'GA',
      latitude: null,
      longitude: null,
      address: '100 Main St, Atlanta, GA 30303',
    }
    const embed = stay22EmbedUrl(addressOnly)
    assert.ok(embed)
    assert.equal(new URL(embed!).searchParams.get('address'), addressOnly.address)
    assert.equal(new URL(embed!).searchParams.get('lat'), null)
    assert.equal(stay22EmbedUrl({ ...addressOnly, address: '' }), null)
    assert.equal(stay22AllezUrl({ ...addressOnly, address: '  ' }), null)
  })

  it('covers every published listing page that already has a real location', () => {
    const pages = getListingCatalog().pages
    const withLocation = pages.filter(listingHasMapLocation)
    const skipped = pages.filter((r) => !listingHasMapLocation(r))
    assert.equal(pages.length, 7866)
    assert.equal(withLocation.length + skipped.length, pages.length)
    assert.equal(skipped.length, 0)
    assert.ok(withLocation.every((r) => stay22EmbedUrl(r) && stay22AllezUrl(r)))
  })
})

describe('listing page wiring', () => {
  it('adds the minimap and Stay22 section without changing the H1', () => {
    const listing = readFileSync('components/restaurant-listing.tsx', 'utf8')
    assert.match(listing, /<h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-ink leading-tight">\{h1\}<\/h1>/)
    assert.match(listing, /<ListingMinimap/)
    assert.match(listing, /<WhereToStay r=\{r\} \/>/)
    assert.ok(listing.indexOf('Amenities') < listing.indexOf('<WhereToStay r={r} />'))
    assert.ok(listing.indexOf('{r.address && (') < listing.indexOf('<ListingMinimap'))
    assert.ok(listing.indexOf('listing-after-details') < listing.indexOf('<WhereToStay r={r} />'))
    assert.ok(listing.indexOf('More ramen near') < listing.indexOf('<WhereToStay r={r} />'))
    assert.ok(listing.indexOf('listing-before-end') < listing.indexOf('<WhereToStay r={r} />'))
    const stay = readFileSync('components/where-to-stay.tsx', 'utf8')
    assert.match(stay, /id="where-to-stay"/)
    assert.match(stay, /Where to Stay Near \{r\.name\}/)
    assert.match(stay, /rel="sponsored nofollow noopener"/)
    const embed = readFileSync('components/stay22-embed.tsx', 'utf8')
    assert.match(embed, /loading="lazy"/)
    const map = readFileSync('components/listing-minimap.tsx', 'utf8')
    assert.match(map, /Get directions/)
    const csp = readFileSync('scripts/generate-vercel-json.ts', 'utf8')
    assert.match(csp, /stay22\.com/)
  })
})
