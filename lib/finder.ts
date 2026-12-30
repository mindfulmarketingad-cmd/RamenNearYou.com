// Client-safe search over the compact listing index. No dataset import.

import { STATE_CODE_TO_NAME, STATE_SLUG_TO_CODE } from './state-lookups'

export type Spot = {
  id: number
  name: string
  city: string
  state: string
  stateCode: string
  neighborhood: string
  zip: string
  street: string
  lat: number
  lng: number
  rating: number | null
  reviews: number
  phone: string
  website: string
  photo: string
  price: string
  hours: Record<string, string[]> | null
  /** Broth / diet bits. See BROTH. */
  broth: number
  blurb: string
  closedTemp: boolean
}

export const BROTH = {
  tonkotsu: 1,
  shoyu: 2,
  miso: 4,
  spicy: 8,
  vegan: 16,
  vegetarian: 32,
} as const

export const BROTH_FILTERS: Array<{ bit: number; label: string }> = [
  { bit: BROTH.tonkotsu, label: 'Tonkotsu' },
  { bit: BROTH.shoyu, label: 'Shoyu' },
  { bit: BROTH.miso, label: 'Miso' },
  { bit: BROTH.spicy, label: 'Spicy' },
  { bit: BROTH.vegan, label: 'Vegan' },
  { bit: BROTH.vegetarian, label: 'Vegetarian' },
]

export type Origin = { lat: number; lng: number }
export type SortKey = 'closest' | 'rating' | 'reviews'

export type SearchInput = {
  text: string
  origin: Origin | null
  sort: SortKey
  minRating: number
  openNow: boolean
  /** Selected broth bits. A spot matches if it has any of them. */
  tags: number
  now: number
}

export type Ranked = { spot: Spot; miles: number | null }

const BROTH_WORD: Record<string, number> = {
  tonkotsu: BROTH.tonkotsu,
  shoyu: BROTH.shoyu,
  miso: BROTH.miso,
  spicy: BROTH.spicy,
  vegan: BROTH.vegan,
  vegetarian: BROTH.vegetarian,
}

export function norm(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function milesBetween(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 3958.8
  const dLat = ((bLat - aLat) * Math.PI) / 180
  const dLng = ((bLng - aLng) * Math.PI) / 180
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((aLat * Math.PI) / 180) * Math.cos((bLat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h))
}

function nthWeekday(year: number, month: number, weekday: number, n: number): number {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay()
  return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7
}

/** US daylight saving time, approximated at 10:00 UTC (covers 2am across US zones). */
export function isUsDst(utcMs: number): boolean {
  const year = new Date(utcMs).getUTCFullYear()
  const start = Date.UTC(year, 2, nthWeekday(year, 2, 0, 2), 10)
  const end = Date.UTC(year, 10, nthWeekday(year, 10, 0, 1), 10)
  return utcMs >= start && utcMs < end
}

/** Minutes east of UTC for a US coordinate. Hawaii and Arizona are special-cased. */
export function usOffsetMinutes(lat: number, lng: number, utcMs: number): number {
  if (lat < 25 && lng < -150) return -10 * 60
  const arizona = lat > 31 && lat < 37.1 && lng > -115 && lng < -109
  if (arizona) return -7 * 60
  let standard = -5
  if (lat > 50 && lng < -130) standard = -9
  else if (lng < -115) standard = -8
  else if (lng < -104) standard = -7
  else if (lng < -90) standard = -6
  return (standard + (isUsDst(utcMs) ? 1 : 0)) * 60
}

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function toMinutes(timeStr: string): number {
  const upper = timeStr.trim().toUpperCase()
  const isPM = upper.endsWith('PM')
  const isAM = upper.endsWith('AM')
  const clean = upper.replace(/AM|PM/g, '')
  const [hStr, mStr] = clean.split(':')
  let h = parseInt(hStr, 10)
  const m = mStr ? parseInt(mStr, 10) : 0
  if (Number.isNaN(h)) return 0
  if (isPM && h !== 12) h += 12
  if (isAM && h === 12) h = 0
  return h * 60 + m
}

function parseSlot(slot: string): { start: number; end: number } | null {
  const s = slot.trim()
  if (s === 'Closed') return null
  if (s === 'Open 24 hours') return { start: 0, end: 1440 }
  const idx = s.indexOf('-')
  if (idx === -1) return null
  const startRaw = s.slice(0, idx)
  const endRaw = s.slice(idx + 1)
  const end = toMinutes(endRaw)
  const start = /AM|PM/i.test(startRaw) ? toMinutes(startRaw) : toMinutes(startRaw + (/PM$/i.test(endRaw) ? 'PM' : 'AM'))
  return { start, end }
}

/** True, false, or null when hours are missing. `utcMs` is an absolute instant. */
export function isOpenAt(spot: Spot, utcMs: number): boolean | null {
  const hours = spot.hours
  if (!hours || Object.keys(hours).length === 0) return null
  const offset = usOffsetMinutes(spot.lat, spot.lng, utcMs)
  const local = new Date(utcMs + offset * 60_000)
  const day = DAYS[local.getUTCDay()]
  const slots = hours[day]
  if (!slots || slots.length === 0) return null
  const current = local.getUTCHours() * 60 + local.getUTCMinutes()
  let sawClosed = false
  for (const slot of slots) {
    if (slot === 'Closed') {
      sawClosed = true
      continue
    }
    const parsed = parseSlot(slot)
    if (!parsed) continue
    if (parsed.start === 0 && parsed.end === 1440) return true
    const end = parsed.end <= parsed.start ? parsed.end + 1440 : parsed.end
    const now = current < parsed.start && parsed.end <= parsed.start ? current + 1440 : current
    if (now >= parsed.start && now < end) return true
  }
  return sawClosed ? false : false
}

export function formatMiles(miles: number): string {
  if (miles < 0.1) return 'under 0.1 mi'
  if (miles < 10) return `${miles.toFixed(1)} mi`
  return `${Math.round(miles)} mi`
}

export function brothLabels(broth: number): string[] {
  return BROTH_FILTERS.filter((f) => broth & f.bit).map((f) => f.label)
}

export function addressLine(spot: Spot): string {
  const cityLine = [spot.city, spot.stateCode].filter(Boolean).join(', ')
  return [spot.street, cityLine, spot.zip].filter(Boolean).join(', ')
}

function centroid(list: Spot[]): Origin | null {
  const located = list.filter((s) => Number.isFinite(s.lat) && Number.isFinite(s.lng))
  if (!located.length) return null
  return {
    lat: located.reduce((sum, s) => sum + s.lat, 0) / located.length,
    lng: located.reduce((sum, s) => sum + s.lng, 0) / located.length,
  }
}

const STATE_NAME_TO_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(STATE_CODE_TO_NAME).map(([code, name]) => [norm(name), code]),
)
for (const [slug, code] of Object.entries(STATE_SLUG_TO_CODE)) {
  STATE_NAME_TO_CODE[norm(slug.replace(/-/g, ' '))] = code
}

function stateCodeOf(text: string): string | null {
  const n = norm(text)
  if (!n) return null
  if (/^[a-z]{2}$/.test(n) && STATE_CODE_TO_NAME[n.toUpperCase()]) return n.toUpperCase()
  return STATE_NAME_TO_CODE[n] ?? null
}

type Parsed = {
  zip: string | null
  city: string | null
  stateCode: string | null
  /** Set when the whole query is a state name or code, before city hits are checked. */
  stateGuess: string | null
  neighborhood: string | null
  name: string
  broth: number
}

function parseQuery(raw: string): Parsed {
  let text = norm(raw)
  let broth = 0
  const tokens = text.split(' ').filter(Boolean)
  const kept: string[] = []
  for (const token of tokens) {
    if (BROTH_WORD[token]) broth |= BROTH_WORD[token]
    else if (token !== 'ramen' && token !== 'near' && token !== 'me') kept.push(token)
  }
  text = kept.join(' ')

  const empty = { zip: null, city: null, stateCode: null, stateGuess: null, neighborhood: null, name: '', broth }
  if (/^\d{3,5}$/.test(text)) return { ...empty, zip: text }

  const comma = raw.split(',')
  if (comma.length >= 2) {
    const city = norm(comma[0])
    const stateCode = stateCodeOf(comma.slice(1).join(' '))
    if (city && stateCode) return { ...empty, city, stateCode }
  }

  // "atlanta ga" / "new york ny" — the trailing token is a two-letter code.
  const parts = text.split(' ')
  if (parts.length >= 2) {
    const maybeCode = stateCodeOf(parts[parts.length - 1])
    if (maybeCode && parts[parts.length - 1].length === 2) {
      return { ...empty, city: parts.slice(0, -1).join(' '), stateCode: maybeCode }
    }
  }

  const stateGuess = stateCodeOf(text)
  return { ...empty, city: text || null, stateGuess, neighborhood: text || null, name: text }
}

function passesFilters(spot: Spot, input: SearchInput): boolean {
  if (input.minRating && (spot.rating ?? 0) < input.minRating) return false
  if (input.tags && (spot.broth & input.tags) === 0) return false
  if (input.openNow && isOpenAt(spot, input.now) !== true) return false
  return true
}

function withMiles(list: Spot[], origin: Origin | null): Ranked[] {
  return list.map((spot) => ({
    spot,
    miles: origin ? milesBetween(origin.lat, origin.lng, spot.lat, spot.lng) : null,
  }))
}

function sortRanked(list: Ranked[], sort: SortKey, origin: Origin | null): Ranked[] {
  const key = sort === 'closest' && !origin ? 'rating' : sort
  return list.sort((a, b) => {
    if (key === 'closest') return (a.miles ?? 1e9) - (b.miles ?? 1e9) || (b.spot.rating ?? 0) - (a.spot.rating ?? 0)
    if (key === 'reviews') return b.spot.reviews - a.spot.reviews || (b.spot.rating ?? 0) - (a.spot.rating ?? 0)
    return (b.spot.rating ?? 0) - (a.spot.rating ?? 0) || b.spot.reviews - a.spot.reviews
  })
}

export function searchSpots(spots: Spot[], input: SearchInput): { ranked: Ranked[]; origin: Origin | null; summary: string } {
  const text = input.text.trim()
  let origin = input.origin
  let pool = spots.filter((s) => passesFilters(s, input))

  if (!text) {
    if (origin) {
      let ranked = withMiles(pool, origin).filter((r) => (r.miles ?? 999) <= 40)
      if (ranked.length < 8) ranked = withMiles(pool, origin).filter((r) => (r.miles ?? 999) <= 100)
      if (!ranked.length) ranked = withMiles(pool, origin).slice(0, 40)
      return { ranked: sortRanked(ranked, input.sort === 'rating' || input.sort === 'reviews' ? input.sort : 'closest', origin), origin, summary: 'Near you' }
    }
    return { ranked: sortRanked(withMiles(pool, null), 'rating', null), origin: null, summary: 'Top rated' }
  }

  const parsed = parseQuery(text)

  if (parsed.zip) {
    const exact = pool.filter((s) => s.zip === parsed.zip)
    const prefix = exact.length ? exact : pool.filter((s) => s.zip.startsWith(parsed.zip!))
    const center = centroid(prefix)
    if (!input.origin && center) origin = center
    const base = prefix.length ? prefix : pool
    let ranked = withMiles(base, origin)
    if (origin && prefix.length) {
      const nearby = withMiles(pool, origin).filter((r) => (r.miles ?? 999) <= 20)
      const seen = new Set(nearby.map((r) => r.spot.id))
      ranked = nearby.length ? nearby : ranked
      // Keep exact ZIP matches even if the centroid math put one just outside.
      for (const row of withMiles(prefix, origin)) if (!seen.has(row.spot.id)) ranked.push(row)
    }
    const summary = exact.length ? `ZIP ${parsed.zip}` : `ZIP ${parsed.zip} and nearby`
    return { ranked: sortRanked(ranked, input.sort, origin), origin, summary }
  }

  const cityQuery = parsed.city
  const cityHits = cityQuery
    ? pool.filter((s) => {
        const city = norm(s.city)
        if (parsed.stateCode && s.stateCode !== parsed.stateCode) return false
        return city === cityQuery || (cityQuery.length >= 5 && city.startsWith(`${cityQuery} `))
      })
    : []

  if (cityHits.length && parsed.city && (parsed.stateCode || parsed.city.length >= 3)) {
    const center = centroid(cityHits)
    if (!input.origin && center) origin = center
    const label = parsed.stateCode ? `${cityHits[0].city}, ${parsed.stateCode}` : cityHits[0].city
    return { ranked: sortRanked(withMiles(cityHits, origin), input.sort, origin), origin, summary: label }
  }

  if (parsed.stateGuess && !cityHits.length) {
    const stateHits = pool.filter((s) => s.stateCode === parsed.stateGuess)
    const center = centroid(stateHits)
    if (!input.origin && center) origin = center
    const name = STATE_CODE_TO_NAME[parsed.stateGuess] ?? parsed.stateGuess
    return { ranked: sortRanked(withMiles(stateHits, origin), input.sort, origin), origin, summary: name }
  }

  const q = parsed.name
  const tokens = q.split(' ').filter(Boolean)
  const scored: Array<{ spot: Spot; score: number }> = []
  for (const spot of pool) {
    const name = norm(spot.name)
    const city = norm(spot.city)
    const hood = norm(spot.neighborhood)
    const state = norm(spot.state)
    let score = -1
    if (q && name === q) score = 100
    else if (q && name.startsWith(q)) score = 90
    else if (q && name.includes(q)) score = 80
    if (q && hood && (hood === q || hood.includes(q)) && q.length >= 4) score = Math.max(score, hood === q ? 85 : 70)
    if (tokens.length) {
      const nameHits = tokens.filter((t) => name.includes(t)).length
      const cityHitsN = tokens.filter((t) => city.includes(t) || state.includes(t) || spot.stateCode.toLowerCase() === t).length
      if (nameHits === tokens.length) score = Math.max(score, 75)
      else if (nameHits > 0 && cityHitsN > 0 && nameHits + cityHitsN >= tokens.length) score = Math.max(score, 78)
      else if (nameHits > 0) score = Math.max(score, 40 + nameHits * 8)
    }
    if (parsed.broth && spot.broth & parsed.broth && score < 0 && !q) score = 50
    if (parsed.broth && q && spot.broth & parsed.broth && score >= 40) score += 5
    if (score >= 40) scored.push({ spot, score })
  }

  if (scored.length && scored[0]) {
    scored.sort((a, b) => b.score - a.score || (b.spot.rating ?? 0) - (a.spot.rating ?? 0))
    const best = scored[0].score
    const tight = best >= 75 ? scored.filter((s) => s.score >= best - 15) : scored
    const list = tight.map((s) => s.spot)
    const hoodish = q.length >= 4 && tight.every((s) => {
      const hood = norm(s.spot.neighborhood)
      return hood.length > 0 && (hood === q || hood.includes(q))
    })
    if (!input.origin && hoodish) origin = centroid(list)
    return { ranked: sortRanked(withMiles(list, origin), input.sort, origin), origin, summary: text }
  }

  if (parsed.broth && !q) {
    const tagged = pool.filter((s) => s.broth & parsed.broth)
    return { ranked: sortRanked(withMiles(tagged, origin), input.sort, origin), origin, summary: brothLabels(parsed.broth).join(', ') }
  }

  return { ranked: [], origin, summary: text }
}

export function curateHome(spots: Spot[], limit = 9): Spot[] {
  const ranked = [...spots].sort((a, b) => {
    const score = (s: Spot) => {
      const ramen = /ramen|tsukemen|noodle/i.test(s.name) ? 1.2 : 1
      return (s.rating ?? 0) * Math.log10((s.reviews || 0) + 1) * ramen
    }
    return score(b) - score(a)
  })
  const out: Spot[] = []
  const perCity = new Map<string, number>()
  for (const spot of ranked) {
    if ((spot.rating ?? 0) < 4.4 || spot.reviews < 40) continue
    const key = `${norm(spot.city)}|${spot.stateCode}`
    const used = perCity.get(key) ?? 0
    if (used >= 2) continue
    perCity.set(key, used + 1)
    out.push(spot)
    if (out.length >= limit) break
  }
  if (out.length < limit) {
    for (const spot of ranked) {
      if (out.includes(spot)) continue
      out.push(spot)
      if (out.length >= limit) break
    }
  }
  return out
}

export type CityChip = { label: string; query: string; count: number }

export function popularCities(spots: Spot[], limit = 12): CityChip[] {
  const map = new Map<string, CityChip>()
  for (const spot of spots) {
    const key = `${norm(spot.city)}|${spot.stateCode}`
    const existing = map.get(key)
    if (existing) existing.count += 1
    else map.set(key, { label: `${spot.city}, ${spot.stateCode}`, query: `${spot.city}, ${spot.stateCode}`, count: 1 })
  }
  return [...map.values()].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).slice(0, limit)
}

