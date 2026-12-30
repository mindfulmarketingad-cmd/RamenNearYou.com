// Client-safe search engine behind /search and /map.
//
// Reads a query the way a person types it ("tonkotsu open late near 30022",
// "cheap vegan ramen in atlnta") into filters, a place and leftover name
// words; fixes obvious typos against the words the site actually knows; and
// ranks venues from /data/search-places.json (built by lib/search-places-data.ts).
// No server: everything here runs in the browser.
import { isOpenNowAt } from './hours'
import { STATE_CODE_TO_NAME } from './state-lookups'

/** One venue row in /data/search-places.json. Short keys keep ~12k rows light. */
export type SearchPlace = {
  n: string            // name
  h: string            // internal listing URL
  c: string            // city
  s: string            // state code
  z?: string           // ZIP
  a?: string           // street address
  tel?: string         // phone
  la: number
  lo: number
  r: number | null     // Google rating
  rc: number           // review count
  p?: string           // $ … $$$$
  ph?: string          // photo URL
  hr?: Record<string, string[]>
  t?: string           // place type, e.g. "Ramen restaurant"
  /** Normalized name, categories, and description for forgiving text match. */
  q?: string
  w?: string           // website
  k: string[]          // time-independent filter keys
  x: 0 | 1 | 2         // ramen relevance tier (2 = ramen shop)
  f?: 1                // featured
}

// ── Filters ────────────────────────────────────────────────────────────────

export type FilterDef = { key: string; label: string; chip?: boolean; words: RegExp }

// Order matters: longer phrases are tried first and removed from the text, so
// "spicy miso" reads as one filter and "open late" never also reads as "open now".
export const FILTERS: FilterDef[] = [
  { key: 'open-24', label: 'Open 24 hours', words: /\b(24\s*\/\s*7|24\s*[- ]?\s*(hours?|hrs?|hour)|open\s+24|all\s+night)\b/ },
  { key: 'open-midnight', label: 'Open past midnight', words: /\b((after|past)\s+midnight|midnight)\b/ },
  { key: 'open-late', label: 'Open late', chip: true, words: /\b(open\s+late|late[\s-]?night|late)\b/ },
  { key: 'quick-lunch', label: 'Quick lunch', chip: true, words: /\b(quick\s+lunch|fast\s+lunch|quick\s+bite|lunch\s+rush)\b/ },
  { key: 'open-early', label: 'Opens early', words: /\b(open\s+early|early|breakfast|brunch)\b/ },
  { key: 'open-weekends', label: 'Open weekends', words: /\b(weekends?|saturdays?|sundays?)\b/ },
  { key: 'open-now', label: 'Open now', chip: true, words: /\b(open(\s+(right\s+)?now|\s+today)?|now)\b/ },
  { key: 'top-rated', label: 'Top rated', chip: true, words: /\b(top[\s-]?rated|highly[\s-]?rated|highest[\s-]?rated|best[\s-]?rated)\b/ },
  { key: 'hidden-gems', label: 'Hidden gems', words: /\bhidden\s+gems?\b/ },
  { key: 'spicy-miso', label: 'Spicy', chip: true, words: /\b(spicy\s+miso|spicy|spicey|hot\s+and\s+spicy)\b/ },
  { key: 'tonkotsu', label: 'Tonkotsu', chip: true, words: /\b(tonkotsu|tonkatsu\s+ramen|pork\s+bone|hakata)\b/ },
  { key: 'miso', label: 'Miso', chip: true, words: /\bmiso\b/ },
  { key: 'shoyu', label: 'Shoyu', chip: true, words: /\b(shoyu|soy\s+sauce|soy)\b/ },
  { key: 'shio', label: 'Shio', words: /\bshio\b/ },
  { key: 'tsukemen', label: 'Tsukemen', chip: true, words: /\b(tsukemen|dipping(\s+noodles?)?)\b/ },
  { key: 'mazemen', label: 'Mazemen', words: /\b(mazemen|maze\s?soba|mazesoba|brothless|soupless|dry\s+ramen)\b/ },
  { key: 'chicken-paitan', label: 'Chicken paitan', words: /\b(chicken\s+paitan|tori\s+paitan|paitan|chicken)\b/ },
  { key: 'black-garlic', label: 'Black garlic', words: /\bblack\s+garlic\b/ },
  { key: 'tantanmen', label: 'Tantanmen', words: /\b(tantanmen|tan\s?tan(men)?|dan\s?dan)\b/ },
  { key: 'vegan', label: 'Vegan', chip: true, words: /\b(vegan|plant[\s-]?based)\b/ },
  { key: 'vegetarian', label: 'Vegetarian', chip: true, words: /\b(vegetarian|veggie|meatless)\b/ },
  { key: 'gluten-free', label: 'Gluten-free', words: /\b(gluten[\s-]?free|gf)\b/ },
  { key: 'halal', label: 'Halal', words: /\bhalal\b/ },
  { key: 'delivers', label: 'Delivery', chip: true, words: /\b(delivery|deliver|delivers|delivered)\b/ },
  { key: 'takeout', label: 'Takeout', chip: true, words: /\b(take[\s-]?out|takeaway|to\s+go|pick[\s-]?up|carry[\s-]?out)\b/ },
  { key: 'outdoor-seating', label: 'Outdoor seating', words: /\b(outdoor(\s+seating)?|patio|outside\s+seating)\b/ },
  { key: 'reservations', label: 'Takes reservations', words: /\b(reservations?|reserve|book\s+a\s+table)\b/ },
  { key: 'full-bar', label: 'Serves alcohol', words: /\b(full\s+bar|beer|sake|cocktails?|drinks|alcohol|wine)\b/ },
  { key: 'family-friendly', label: 'Family-friendly', words: /\b(kid[\s-]?friendly|kids?|family[\s-]?friendly|family|children)\b/ },
  { key: 'wheelchair', label: 'Wheelchair accessible', words: /\b(wheelchair(\s+accessible)?|accessible)\b/ },
  { key: 'free-parking', label: 'Parking', words: /\b(free\s+parking|parking)\b/ },
  { key: 'budget', label: 'Cheap', chip: true, words: /\b(cheap|cheapest|budget|affordable|inexpensive|under\s+\$?\d+)\b/ },
  { key: 'premium', label: 'Upscale', words: /\b(upscale|fancy|expensive|high[\s-]end|fine\s+dining|luxury)\b/ },
  { key: 'date-night', label: 'Date night', words: /\b(date\s+night|romantic|date)\b/ },
  { key: 'izakaya-vibe', label: 'Izakaya', words: /\bizakaya\b/ },
  { key: 'ramen-sushi', label: 'Ramen and sushi', words: /\bsushi\b/ },
  { key: 'korean-style', label: 'Korean-style', words: /\b(korean|ramyeon|ramyun)\b/ },
  { key: 'fish-ramen', label: 'Seafood ramen', words: /\b(seafood|fish|shrimp|niboshi)\b/ },
  { key: 'solo-dining', label: 'Solo dining', words: /\bsolo\b/ },
  { key: 'pho', label: 'Pho', chip: true, words: /\b(pho|vietnamese)\b/ },
]
export const FILTER_BY_KEY: Record<string, FilterDef> = Object.fromEntries(FILTERS.map(f => [f.key, f]))

/** Chips shown above results, in display order. */
export const CHIP_KEYS = ['open-now', 'top-rated', 'tonkotsu', 'spicy-miso', 'miso', 'shoyu', 'tsukemen', 'vegan', 'vegetarian', 'delivers', 'takeout', 'budget', 'open-late', 'pho']
export const MORE_KEYS = FILTERS.map(f => f.key).filter(k => !CHIP_KEYS.includes(k))

function isOpen24(p: SearchPlace): boolean {
  if (!p.hr) return false
  return Object.values(p.hr).some(slots => slots.some(s => s === 'Open 24 hours'))
}

export function placeMatches(p: SearchPlace, key: string): boolean {
  if (key === 'open-now') return isOpenNowAt(p.hr, p.la, p.lo) === true
  if (key === 'open-24') return isOpen24(p)
  if (key === 'open-midnight') return isOpen24(p) || p.k.includes('open-midnight')
  return p.k.includes(key)
}

// ── Text helpers ───────────────────────────────────────────────────────────

export function normalize(s: string): string {
  return s.toLowerCase().replace(/[’']/g, '').replace(/(\d)\.(\d)/g, '$1_$2').replace(/[^a-z0-9$_\s/]/g, ' ')
    .replace(/_/g, '.').replace(/\s+/g, ' ').trim()
}

const NEAR_ME = /\b(near\s*(me|by|my\s+location)|nearby|closest|nearest|close\s+to\s+me|around\s+me|in\s+my\s+area|my\s+area)\b/
const BEST = /\b(best|top|good|great|favorite|favourite|greatest|tastiest|popular|famous)\b/
const STARS = /\b([3-5](?:\.\d)?)\s*\+?\s*(stars?|star\s+rating)\b|\b([3-5](?:\.\d)?)\s*\+/

// Words that carry no signal for matching a venue name.
const STOP = new Set([
  'a', 'an', 'the', 'in', 'at', 'on', 'of', 'for', 'to', 'by', 'with', 'and', 'or', 'from',
  'me', 'my', 'i', 'is', 'are', 'im', 'find', 'show', 'get', 'want', 'need', 'looking', 'look',
  'search', 'where', 'wheres', 'whats', 'what', 'which', 'can', 'you', 'some', 'any', 'that', 'serve', 'serves', 'serving',
  'near', 'around', 'here', 'today', 'tonight', 'place', 'places', 'spot', 'spots', 'area',
  'restaurant', 'restaurants', 'shop', 'shops', 'bar', 'bars', 'joint', 'joints', 'house',
  'food', 'eat', 'eats', 'eating', 'dinner', 'lunch', 'meal', 'bowl', 'bowls', 'options',
  'ramen', 'noodle', 'noodles', 'japanese', 'soup', 'zip', 'code', 'city', 'state', 'rated', 'rating', 'stars', 'star',
])

export const STATE_NAME_TO_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(STATE_CODE_TO_NAME).map(([code, name]) => [name.toLowerCase(), code]),
)

const CITY_ALIASES: Record<string, string> = {
  nyc: 'new york', 'new york city': 'new york', sf: 'san francisco', philly: 'philadelphia',
  vegas: 'las vegas', nola: 'new orleans', atl: 'atlanta', chi: 'chicago', 'st louis': 'saint louis',
}

// ── Geography built from the venues themselves ─────────────────────────────

export type City = { name: string; state: string; key: string; lat: number; lng: number; count: number; norm: string }

export type Geo = {
  cities: City[]
  byNorm: Map<string, City[]>
  zips: Map<string, { lat: number; lng: number; city: string; state: string }>
  zip3: Map<string, { lat: number; lng: number }>
  vocab: Map<string, number>
}

function median(xs: number[]): number {
  const s = [...xs].sort((a, b) => a - b)
  return s[Math.floor(s.length / 2)]
}

export function buildGeo(places: SearchPlace[]): Geo {
  const groups = new Map<string, { name: string; state: string; lats: number[]; lngs: number[] }>()
  const zipAcc = new Map<string, { lats: number[]; lngs: number[]; city: string; state: string }>()
  const zip3Acc = new Map<string, { lats: number[]; lngs: number[] }>()
  const vocab = new Map<string, number>()
  const addWord = (w: string, n = 1) => { if (w.length >= 3 && !/^\d+$/.test(w)) vocab.set(w, (vocab.get(w) ?? 0) + n) }

  for (const p of places) {
    const key = `${p.c.toLowerCase()}|${p.s}`
    let g = groups.get(key)
    if (!g) { g = { name: p.c, state: p.s, lats: [], lngs: [] }; groups.set(key, g) }
    g.lats.push(p.la); g.lngs.push(p.lo)
    if (p.z && /^\d{5}$/.test(p.z)) {
      let z = zipAcc.get(p.z)
      if (!z) { z = { lats: [], lngs: [], city: p.c, state: p.s }; zipAcc.set(p.z, z) }
      z.lats.push(p.la); z.lngs.push(p.lo)
      const z3 = p.z.slice(0, 3)
      let t = zip3Acc.get(z3)
      if (!t) { t = { lats: [], lngs: [] }; zip3Acc.set(z3, t) }
      t.lats.push(p.la); t.lngs.push(p.lo)
    }
    // Venue-name words (chains like jinya, ippudo, menya) are worth correcting
    // toward once a few people have reviewed the place.
    if (p.rc >= 50) for (const w of normalize(p.n).split(' ')) addWord(w, 2)
  }

  const cities: City[] = []
  for (const [key, g] of groups) {
    const norm = normalize(g.name)
    cities.push({ name: g.name, state: g.state, key, lat: median(g.lats), lng: median(g.lngs), count: g.lats.length, norm })
    for (const w of norm.split(' ')) addWord(w, 10 + g.lats.length)
  }
  const byNorm = new Map<string, City[]>()
  for (const c of cities) {
    const list = byNorm.get(c.norm) ?? []
    list.push(c)
    byNorm.set(c.norm, list)
  }
  for (const list of byNorm.values()) list.sort((a, b) => b.count - a.count)

  const zips = new Map<string, { lat: number; lng: number; city: string; state: string }>()
  for (const [z, a] of zipAcc) zips.set(z, { lat: median(a.lats), lng: median(a.lngs), city: a.city, state: a.state })
  const zip3 = new Map<string, { lat: number; lng: number }>()
  for (const [z, a] of zip3Acc) zip3.set(z, { lat: median(a.lats), lng: median(a.lngs) })

  for (const name of Object.keys(STATE_NAME_TO_CODE)) for (const w of name.split(' ')) addWord(w, 50)
  for (const f of FILTERS) {
    const src = f.words.source.replace(/\\b|\\s[+*?]?|\(\?:|[()?+*|\\[\]{}^$]/g, ' ')
    for (const w of src.split(/\s+/)) if (/^[a-z]{3,}$/.test(w)) addWord(w, 200)
  }
  for (const w of STOP) addWord(w, 500)
  for (const w of ['ramen', 'near', 'best', 'top', 'good', 'open', 'now', 'cheap', 'spicy', 'vegan', 'pho', 'stars', 'bowl', 'noodles', 'restaurant']) addWord(w, 1000)
  for (const a of Object.keys(CITY_ALIASES)) for (const w of a.split(' ')) addWord(w, 100)

  return { cities, byNorm, zips, zip3, vocab }
}

// ── Typo correction ────────────────────────────────────────────────────────

function damerau(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    let rowMin = Infinity
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
      rowMin = Math.min(rowMin, d[i][j])
    }
    if (rowMin > max) return max + 1
  }
  return d[a.length][b.length]
}

/** Corrected query, or null when every word is already known. */
export function correctQuery(raw: string, geo: Geo): string | null {
  const words = normalize(raw).split(' ').filter(Boolean)
  let changed = false
  const out = words.map(w => {
    if (w.length < 4 || /\d/.test(w) || geo.vocab.has(w)) return w
    const max = w.length <= 5 ? 1 : 2
    let best: string | null = null
    let bestD = max + 1
    let bestN = 0
    for (const [v, n] of geo.vocab) {
      if (Math.abs(v.length - w.length) > max || v[0] !== w[0] && max === 1) continue
      const dist = damerau(w, v, max)
      if (dist < bestD || (dist === bestD && n > bestN)) { best = v; bestD = dist; bestN = n }
    }
    if (best && bestD <= max) { changed = true; return best }
    return w
  })
  return changed ? out.join(' ') : null
}

// ── Query reading ──────────────────────────────────────────────────────────

export type PlaceRead =
  | { kind: 'city'; label: string; lat: number; lng: number; city: City }
  | { kind: 'zip'; label: string; lat: number; lng: number; zip: string; approx: boolean }
  | { kind: 'state'; label: string; state: string }
  | null

export type QueryRead = {
  raw: string
  filters: string[]
  minRating: number | null
  wantsBest: boolean
  nearMe: boolean
  place: PlaceRead
  unknownZip: string | null
  nameWords: string[]
}

function cutAll(text: string, re: RegExp): { hit: boolean; text: string } {
  const g = new RegExp(re.source, 'g')
  const hit = g.test(text)
  return { hit, text: hit ? text.replace(new RegExp(re.source, 'g'), ' ').replace(/\s+/g, ' ').trim() : text }
}

function wordRe(phrase: string): RegExp {
  return new RegExp(`\\b${phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`)
}

export function readQuery(raw: string, geo: Geo): QueryRead {
  let text = ` ${normalize(raw)} `
  for (const [alias, city] of Object.entries(CITY_ALIASES)) {
    if (!wordRe(city).test(text)) text = text.replace(wordRe(alias), city)
  }
  text = text.trim()

  let nearMe = false
  ;({ hit: nearMe, text } = cutAll(text, NEAR_ME))

  let minRating: number | null = null
  const sm = text.match(STARS)
  if (sm) {
    minRating = parseFloat(sm[1] ?? sm[3])
    text = text.replace(STARS, ' ').replace(/\s+/g, ' ').trim()
  }

  // Location first, so a city called "Lake Forest" or "Orange" is not eaten
  // by a filter word.
  let place: PlaceRead = null
  let unknownZip: string | null = null
  const zm = text.match(/\b(\d{5})\b/)
  if (zm) {
    const z = zm[1]
    const hit = geo.zips.get(z)
    if (hit) place = { kind: 'zip', label: z, lat: hit.lat, lng: hit.lng, zip: z, approx: false }
    else {
      const z3 = geo.zip3.get(z.slice(0, 3))
      if (z3) place = { kind: 'zip', label: z, lat: z3.lat, lng: z3.lng, zip: z, approx: true }
      else unknownZip = z
    }
    text = text.replace(zm[0], ' ').replace(/\s+/g, ' ').trim()
  }

  // State: full name anywhere, or a trailing two-letter code.
  let stateHint: string | null = null
  let stateText: string | null = null
  for (const [name, code] of Object.entries(STATE_NAME_TO_CODE).sort((a, b) => b[0].length - a[0].length)) {
    if (wordRe(name).test(text)) { stateHint = code; stateText = name; break }
  }
  if (!stateHint) {
    const m = text.match(/\b([a-z]{2})$/)
    if (m && STATE_CODE_TO_NAME[m[1].toUpperCase()] && !['me', 'in', 'or', 'hi', 'ok', 'oh', 'al', 'la', 'pa', 'de', 'co'].includes(m[1])) {
      stateHint = m[1].toUpperCase(); stateText = m[1]
    } else if (m && STATE_CODE_TO_NAME[m[1].toUpperCase()] && /[a-z]{3,}\s+[a-z]{2}$/.test(text)) {
      // "portland or", "honolulu hi": a code after a word is a state.
      stateHint = m[1].toUpperCase(); stateText = m[1]
    }
  }

  if (!place) {
    // Longest city name in the text wins; an explicit state picks between
    // same-named cities, otherwise the one with the most venues.
    let best: City | null = null
    let bestLen = 0
    const words = text.split(' ')
    for (let len = Math.min(4, words.length); len >= 1 && !best; len--) {
      for (let i = 0; i + len <= words.length; i++) {
        const phrase = words.slice(i, i + len).join(' ')
        const list = geo.byNorm.get(phrase)
        if (!list) continue
        // "washington" alone with stateHint WA from the same word is the state.
        if (stateText === phrase && list.every(c => c.state !== stateHint)) continue
        const pick = (stateHint && list.find(c => c.state === stateHint)) || list[0]
        if (stateHint && pick.state !== stateHint && stateText !== phrase) continue
        if (!best || phrase.length > bestLen || (phrase.length === bestLen && pick.count > best.count)) { best = pick; bestLen = phrase.length }
      }
    }
    if (best) {
      place = { kind: 'city', label: `${best.name}, ${best.state}`, lat: best.lat, lng: best.lng, city: best }
      text = text.replace(wordRe(best.norm), ' ')
      if (stateText && stateText !== best.norm) text = text.replace(wordRe(stateText), ' ')
      text = text.replace(/\s+/g, ' ').trim()
    } else if (stateHint) {
      place = { kind: 'state', label: STATE_CODE_TO_NAME[stateHint] ?? stateHint, state: stateHint }
      if (stateText) text = text.replace(wordRe(stateText), ' ').replace(/\s+/g, ' ').trim()
    }
  } else if (stateText) {
    text = text.replace(wordRe(stateText), ' ').replace(/\s+/g, ' ').trim()
  }

  const filters: string[] = []
  for (const f of FILTERS) {
    const r = cutAll(text, f.words)
    if (r.hit) { if (!filters.includes(f.key)) filters.push(f.key); text = r.text }
  }

  let wantsBest = false
  ;({ hit: wantsBest, text } = cutAll(text, BEST))

  const nameWords = text.split(' ').filter(w => w && !STOP.has(w) && !/^\$+$/.test(w))
  return { raw, filters, minRating, wantsBest, nearMe, place, unknownZip, nameWords }
}

// ── Distance & ranking ─────────────────────────────────────────────────────

export function distanceKm(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 6371
  const dLat = (bLat - aLat) * Math.PI / 180
  const dLng = (bLng - aLng) * Math.PI / 180
  const s = Math.sin(dLat / 2) ** 2 + Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(s))
}

export function milesLabel(km: number): string {
  const mi = km * 0.621371
  return mi < 10 ? `${mi.toFixed(1)} mi` : `${Math.round(mi)} mi`
}

export function weighted(p: SearchPlace): number {
  const n = p.rc ?? 0
  const r = p.r ?? 0
  if (!r) return 0
  return (r * n + 4.2 * 20) / (n + 20)
}

export type SortKey = 'relevance' | 'distance' | 'rating' | 'reviews'
export type Ranked = SearchPlace & { d: number | null; score: number }

function tokenHit(blob: string, word: string): boolean {
  if (blob.includes(word)) return true
  if (word.length < 5) return false
  for (const token of blob.split(' ')) {
    if (Math.abs(token.length - word.length) > 1 || token[0] !== word[0]) continue
    if (damerau(word, token, 1) <= 1) return true
  }
  return false
}

export function nameMatches(p: SearchPlace, words: string[]): boolean {
  if (!words.length) return true
  const blob = normalize(`${p.n} ${p.t ?? ''} ${p.c} ${p.a ?? ''} ${p.q ?? ''}`)
  return words.every((w) => tokenHit(blob, w))
}

export function rank(list: SearchPlace[], center: { lat: number; lng: number } | null, sort: SortKey, nameWords: string[] = [], best = false): Ranked[] {
  const out: Ranked[] = list.map(p => {
    const d = center ? distanceKm(center.lat, center.lng, p.la, p.lo) : null
    let score = weighted(p) + (p.x === 2 ? 2 : p.x === 1 ? 0.8 : 0) + Math.min(p.rc, 2000) / 4000
    if (nameWords.length && normalize(p.n).startsWith(nameWords.join(' '))) score += 1
    if (p.f) score += 0.3
    if (best) score += weighted(p) * 0.6
    if (d != null) score -= Math.min(d, 80) * 0.035
    return { ...p, d, score }
  })
  const cmp: Record<SortKey, (a: Ranked, b: Ranked) => number> = {
    relevance: (a, b) => b.score - a.score,
    distance: (a, b) => (a.d ?? 0) - (b.d ?? 0),
    rating: (a, b) => weighted(b) - weighted(a) || b.rc - a.rc,
    reviews: (a, b) => b.rc - a.rc,
  }
  return out.sort(cmp[sort])
}

export function filterLabel(key: string): string {
  return FILTER_BY_KEY[key]?.label ?? key
}

// ── Full search with no-dead-end fallbacks ─────────────────────────────────

export type LatLng = { lat: number; lng: number }

export type SearchRun = {
  results: Ranked[]
  center: LatLng | null
  /** Where the results are centred, in words ("Atlanta, GA", "your location"). */
  where: string | null
  filters: string[]
  /** Plain-language notes on how the results were widened, if they were. */
  notes: string[]
  /** True when results are not an exact match for what was asked. */
  widened: boolean
  /** No place, no "near me" and no visitor location: results are nationwide. */
  nationwide: boolean
}

const RADIUS_KM = { city: 25, zip: 16, zipApprox: 30, near: 40 }

export function runSearch(
  places: SearchPlace[],
  read: QueryRead,
  opts: { filters: string[]; sort: SortKey; user: LatLng | null },
): SearchRun {
  const { filters, sort, user } = opts
  const notes: string[] = []
  let center: LatLng | null = null
  let where: string | null = null
  let radius = Infinity
  let state: string | null = null
  const place = read.place
  if (place?.kind === 'city' || place?.kind === 'zip') {
    center = { lat: place.lat, lng: place.lng }
    where = place.kind === 'zip' ? `ZIP ${place.zip}` : place.label
    radius = place.kind === 'city' ? RADIUS_KM.city : place.approx ? RADIUS_KM.zipApprox : RADIUS_KM.zip
  } else if (place?.kind === 'state') {
    state = place.state
    where = place.label
  } else if (user) {
    center = user
    where = 'your location'
    radius = RADIUS_KM.near
  }
  if (read.unknownZip) notes.push(`We have no ramen listed near ZIP ${read.unknownZip} yet.`)

  const best = read.wantsBest
  const pass = (p: SearchPlace, useFilters: boolean, useName: boolean) =>
    (!useFilters || (filters.every(k => placeMatches(p, k)) && (read.minRating == null || (p.r ?? 0) >= read.minRating)))
    && (!useName || nameMatches(p, read.nameWords))
  const inArea = (p: SearchPlace) =>
    state ? p.s === state : center && radius < Infinity ? distanceKm(center.lat, center.lng, p.la, p.lo) <= radius : true

  const attempt = (useFilters: boolean, useName: boolean): { list: Ranked[]; widenedArea: boolean } => {
    const pool = places.filter(p => pass(p, useFilters, useName))
    if (!pool.length) return { list: [], widenedArea: false }
    const local = pool.filter(inArea)
    if (local.length) return { list: rank(local, center, sort, read.nameWords, best), widenedArea: false }
    // Nothing in the area: the closest matches anywhere, nearest first.
    if (center) return { list: rank(pool, center, 'distance', read.nameWords, best).slice(0, 40), widenedArea: true }
    return { list: rank(pool, null, sort, read.nameWords, best).slice(0, 40), widenedArea: true }
  }

  // Fallback lists with no place to anchor them: keep to spots whose name says ramen or noodles,
  // so a stand-in list never opens with a taco or sushi bar.
  const ramenNamed = (l: Ranked[]) => {
    if (center || state) return l
    const k = l.filter(p => /ramen|noodle|\bpho\b|tsukemen|soba|udon/i.test(p.n))
    return k.length >= 10 ? k : l
  }

  const hasCriteria = filters.length > 0 || read.minRating != null
  const what = [read.minRating != null ? `${read.minRating}+ star` : '', ...filters.map(k => filterLabel(k).toLowerCase())].filter(Boolean).join(', ')
  let { list, widenedArea } = attempt(true, true)
  let widened = widenedArea
  if (list.length && widenedArea) {
    notes.push(where
      ? `No ${what ? `${what} ` : ''}matches in ${where}. Showing the closest ones instead.`
      : 'No exact matches. Showing the closest ones instead.')
  }
  if (!list.length && read.nameWords.length) {
    const r = attempt(true, false)
    if (r.list.length) {
      notes.push(`No places named “${read.nameWords.join(' ')}”${where ? ` in ${where}` : ''}. Showing ${what ? `${what} ` : 'top-rated '}ramen ${where ? 'nearby' : ''} instead.`.replace(' instead', ' instead').replace('  ', ' '))
      list = where ? r.list : ramenNamed(r.list).slice(0, 40); widened = true
    }
  }
  if (!list.length && hasCriteria) {
    const r = attempt(false, false)
    if (r.list.length) {
      notes.push(`Nothing matched ${what}${where ? ` in ${where}` : ''}. Showing the top ramen ${where ? 'nearby' : 'we list'} instead.`)
      list = where ? r.list : ramenNamed(r.list).slice(0, 40); widened = true
    }
  }
  if (!list.length) {
    list = ramenNamed(rank(places, center, center ? 'distance' : 'rating')).slice(0, 40)
    widened = true
  }
  return { results: list, center, where, filters, notes, widened, nationwide: !center && !state }
}
