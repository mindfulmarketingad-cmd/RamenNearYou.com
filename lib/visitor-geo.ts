/** Visitor city from Vercel IP headers, plus the homepage /nearme handoff.
 *  The homepage stays static HTML; the browser asks /api/geo after paint. */

import { nearmeHref } from './nearme-session'
import { STATE_CODE_TO_NAME } from './state-lookups'

export const GEO_CACHE_CONTROL = 'private, no-store'

export type VisitorGeoHit = {
  city: string
  region: string | null
  country: 'US'
  lat: number | null
  lng: number | null
}

export type VisitorGeoMiss = { city: null }

export type VisitorGeo = VisitorGeoHit | VisitorGeoMiss

export type HeaderReader = {
  get(name: string): string | null
}

const CITY_MAX = 80

export function decodeGeoHeader(value: string | null | undefined): string {
  if (value == null) return ''
  const trimmed = value.trim()
  if (!trimmed) return ''
  try {
    return decodeURIComponent(trimmed.replace(/\+/g, '%20')).trim()
  } catch {
    return trimmed
  }
}

function parseCoord(value: string | null | undefined, min: number, max: number): number | null {
  const raw = decodeGeoHeader(value)
  if (!raw) return null
  const n = Number(raw)
  if (!Number.isFinite(n) || n < min || n > max) return null
  return n
}

function cleanCity(value: string): string {
  return value.replace(/\s+/g, ' ').trim()
}

function usRegion(value: string): string | null {
  const raw = value.trim().toUpperCase()
  if (!raw) return null
  const code = raw.startsWith('US-') ? raw.slice(3) : raw
  if (!/^[A-Z]{2}$/.test(code)) return null
  if (!STATE_CODE_TO_NAME[code] || code === 'QC') return null
  return code
}

export function visitorGeoFromHeaders(headers: HeaderReader): VisitorGeo {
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

export function geoJsonResponse(headers: HeaderReader): Response {
  return Response.json(visitorGeoFromHeaders(headers), {
    status: 200,
    headers: {
      'Cache-Control': GEO_CACHE_CONTROL,
    },
  })
}

export function parseVisitorGeoResponse(data: unknown): VisitorGeoHit | null {
  if (!data || typeof data !== 'object') return null
  const row = data as Partial<VisitorGeoHit>
  if (typeof row.city !== 'string') return null
  const city = cleanCity(row.city)
  if (!city || city.length > CITY_MAX) return null
  if (row.country != null && row.country !== 'US') return null
  const region = typeof row.region === 'string' ? usRegion(row.region) : null
  const lat = typeof row.lat === 'number' && Number.isFinite(row.lat) ? row.lat : null
  const lng = typeof row.lng === 'number' && Number.isFinite(row.lng) ? row.lng : null
  return { city, region, country: 'US', lat, lng }
}

export function visitorPlaceLabel(city: string, region: string | null): string {
  return region ? `${city}, ${region}` : city
}

export function visitorNearmeHref(
  city: string,
  region: string | null,
  lat: number | null = null,
  lng: number | null = null,
): string {
  const label = visitorPlaceLabel(city, region)
  if (lat != null && lng != null) return nearmeHref({ lat, lng, label })
  return nearmeHref({ q: label })
}
