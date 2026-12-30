'use strict'

// Request-time visitor city for the homepage. This lives in /api (Vercel
// Functions, framework "Other") because the site is a static export: a Next
// route handler cannot read request headers at runtime, and app/page.tsx
// must stay static HTML. CommonJS on purpose: package.json is not
// "type": "module", and Vercel loads /api/*.js as CommonJS.
// Local `next dev` has no Vercel IP headers, so the homepage fetch misses
// and the city line stays hidden.

const CITY_MAX = 80
const US_REGIONS = new Set([
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA',
  'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
  'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH', 'NJ',
  'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC',
  'SD', 'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY',
  'DC',
])

function decodeGeoHeader(value) {
  if (value == null) return ''
  const trimmed = String(value).trim()
  if (!trimmed) return ''
  try {
    return decodeURIComponent(trimmed.replace(/\+/g, '%20')).trim()
  } catch {
    return trimmed
  }
}

function parseCoord(value, min, max) {
  const raw = decodeGeoHeader(value)
  if (!raw) return null
  const n = Number(raw)
  if (!Number.isFinite(n) || n < min || n > max) return null
  return n
}

function cleanCity(value) {
  return value.replace(/\s+/g, ' ').trim()
}

function usRegion(value) {
  const raw = value.trim().toUpperCase()
  if (!raw) return null
  const code = raw.startsWith('US-') ? raw.slice(3) : raw
  if (!US_REGIONS.has(code)) return null
  return code
}

function headerReader(req) {
  return {
    get(name) {
      const value = req.headers[String(name).toLowerCase()]
      if (Array.isArray(value)) return value[0] || null
      return value == null ? null : String(value)
    },
  }
}

function visitorGeoFromHeaders(headers) {
  const country = decodeGeoHeader(headers.get('x-vercel-ip-country')).toUpperCase()
  const city = cleanCity(decodeGeoHeader(headers.get('x-vercel-ip-city')))
  if (country !== 'US' || !city || city.length > CITY_MAX) return { city: null }

  return {
    city,
    region: usRegion(decodeGeoHeader(headers.get('x-vercel-ip-country-region'))),
    country: 'US',
    lat: parseCoord(headers.get('x-vercel-ip-latitude'), -90, 90),
    lng: parseCoord(headers.get('x-vercel-ip-longitude'), -180, 180),
  }
}

function geoHandler(req, res) {
  const body = visitorGeoFromHeaders(headerReader(req))
  res.setHeader('Cache-Control', 'private, no-store')
  res.setHeader('Content-Type', 'application/json; charset=utf-8')
  res.statusCode = 200
  res.end(JSON.stringify(body))
}

module.exports = geoHandler
module.exports.visitorGeoFromHeaders = visitorGeoFromHeaders
module.exports.decodeGeoHeader = decodeGeoHeader
