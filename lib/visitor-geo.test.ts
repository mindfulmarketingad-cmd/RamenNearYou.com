import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import {
  decodeGeoHeader,
  geoJsonResponse,
  parseVisitorGeoResponse,
  visitorGeoFromHeaders,
  visitorNearmeHref,
  visitorPlaceLabel,
} from './visitor-geo'

const geoHandler = createRequire(import.meta.url)('../api/geo.js') as {
  (req: { headers: Record<string, string> }, res: {
    statusCode: number
    setHeader(name: string, value: string): void
    end(body: string): void
  }): void
  visitorGeoFromHeaders: typeof visitorGeoFromHeaders
  decodeGeoHeader: typeof decodeGeoHeader
}

function headers(map: Record<string, string>) {
  return {
    get(name: string) {
      return map[name] ?? map[name.toLowerCase()] ?? null
    },
  }
}

describe('visitor geo headers', () => {
  it('URL-decodes a Vercel city name with encoded spaces', () => {
    assert.equal(decodeGeoHeader('New%20York'), 'New York')
    assert.equal(decodeGeoHeader('Los%20Angeles'), 'Los Angeles')
    assert.equal(decodeGeoHeader('  Austin  '), 'Austin')
  })

  it('returns a US city payload from Vercel IP headers', () => {
    assert.deepEqual(
      visitorGeoFromHeaders(headers({
        'x-vercel-ip-city': 'New%20York',
        'x-vercel-ip-country-region': 'NY',
        'x-vercel-ip-country': 'US',
        'x-vercel-ip-latitude': '40.7128',
        'x-vercel-ip-longitude': '-74.0060',
      })),
      {
        city: 'New York',
        region: 'NY',
        country: 'US',
        lat: 40.7128,
        lng: -74.006,
      },
    )
  })

  it('accepts a US-prefixed region code', () => {
    const geo = visitorGeoFromHeaders(headers({
      'x-vercel-ip-city': 'Austin',
      'x-vercel-ip-country-region': 'US-TX',
      'x-vercel-ip-country': 'us',
    }))
    assert.equal(geo.city, 'Austin')
    if (geo.city) assert.equal(geo.region, 'TX')
  })

  it('returns city null when the city is missing, non-US, or local', () => {
    assert.deepEqual(visitorGeoFromHeaders(headers({})), { city: null })
    assert.deepEqual(
      visitorGeoFromHeaders(headers({
        'x-vercel-ip-city': 'Toronto',
        'x-vercel-ip-country-region': 'ON',
        'x-vercel-ip-country': 'CA',
      })),
      { city: null },
    )
    assert.deepEqual(
      visitorGeoFromHeaders(headers({
        'x-vercel-ip-country': 'US',
        'x-vercel-ip-country-region': 'TX',
      })),
      { city: null },
    )
  })

  it('does not throw on a malformed encoded city', () => {
    assert.equal(decodeGeoHeader('%E0%A4%A'), '%E0%A4%A')
  })
})

describe('geo json response', () => {
  it('sets private no-store caching and a decoded US city', async () => {
    const res = geoJsonResponse(headers({
      'x-vercel-ip-city': 'Los%20Angeles',
      'x-vercel-ip-country-region': 'CA',
      'x-vercel-ip-country': 'US',
      'x-vercel-ip-latitude': '34.0522',
      'x-vercel-ip-longitude': '-118.2437',
    }))
    assert.equal(res.status, 200)
    assert.equal(res.headers.get('Cache-Control'), 'private, no-store')
    assert.deepEqual(await res.json(), {
      city: 'Los Angeles',
      region: 'CA',
      country: 'US',
      lat: 34.0522,
      lng: -118.2437,
    })
  })

  it('returns city null for localhost-style requests with no geo headers', async () => {
    const res = geoJsonResponse(headers({}))
    assert.equal(res.headers.get('Cache-Control'), 'private, no-store')
    assert.deepEqual(await res.json(), { city: null })
  })
})

describe('homepage city personalization', () => {
  it('builds the one-tap /nearme query for a detected city', () => {
    assert.equal(visitorPlaceLabel('Austin', 'TX'), 'Austin, TX')
    assert.equal(visitorNearmeHref('Austin', 'TX'), '/nearme?q=Austin%2C+TX')
    assert.equal(visitorNearmeHref('Austin', null), '/nearme?q=Austin')
    assert.equal(
      visitorNearmeHref('Ashburn', 'VA', 39.04372, -77.48749),
      '/nearme?lat=39.04372&lng=-77.48749&label=Ashburn%2C+VA',
    )
  })

  it('reads a successful /api/geo payload and ignores a miss', () => {
    assert.deepEqual(
      parseVisitorGeoResponse({
        city: 'Austin',
        region: 'TX',
        country: 'US',
        lat: 30.27,
        lng: -97.74,
      }),
      { city: 'Austin', region: 'TX', country: 'US', lat: 30.27, lng: -97.74 },
    )
    assert.equal(parseVisitorGeoResponse({ city: null }), null)
    assert.equal(parseVisitorGeoResponse({ city: 'Toronto', country: 'CA' }), null)
  })
})

describe('api/geo CommonJS handler', () => {
  it('decodes Vercel city headers the same way as the shared parser', () => {
    assert.equal(geoHandler.decodeGeoHeader('New%20York'), 'New York')
    const reqHeaders = {
      get(name: string) {
        const map: Record<string, string> = {
          'x-vercel-ip-city': 'Los%20Angeles',
          'x-vercel-ip-country-region': 'CA',
          'x-vercel-ip-country': 'US',
          'x-vercel-ip-latitude': '34.0522',
          'x-vercel-ip-longitude': '-118.2437',
        }
        return map[name] ?? null
      },
    }
    assert.deepEqual(geoHandler.visitorGeoFromHeaders(reqHeaders), visitorGeoFromHeaders(reqHeaders))
  })

  it('writes private no-store JSON for a Node request', () => {
    const headersOut: Record<string, string> = {}
    let body = ''
    const res = {
      statusCode: 0,
      setHeader(name: string, value: string) {
        headersOut[name.toLowerCase()] = value
      },
      end(chunk: string) {
        body = chunk
      },
    }
    geoHandler({
      headers: {
        'x-vercel-ip-city': 'Austin',
        'x-vercel-ip-country-region': 'TX',
        'x-vercel-ip-country': 'US',
        'x-vercel-ip-latitude': '30.2672',
        'x-vercel-ip-longitude': '-97.7431',
      },
    }, res)
    assert.equal(res.statusCode, 200)
    assert.equal(headersOut['cache-control'], 'private, no-store')
    assert.deepEqual(JSON.parse(body), {
      city: 'Austin',
      region: 'TX',
      country: 'US',
      lat: 30.2672,
      lng: -97.7431,
    })
  })
})
