import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { buildGeo, readQuery, runSearch, type SearchPlace } from './search-places'

function place(partial: Partial<SearchPlace> & Pick<SearchPlace, 'n' | 'c' | 's'>): SearchPlace {
  return {
    h: '/',
    la: partial.la ?? 30,
    lo: partial.lo ?? -90,
    r: partial.r ?? 4.6,
    rc: partial.rc ?? 200,
    k: partial.k ?? [],
    x: partial.x ?? 2,
    ...partial,
  }
}

const places: SearchPlace[] = [
  place({ n: 'Austin Tonkotsu Bar', c: 'Austin', s: 'TX', z: '78701', la: 30.27, lo: -97.74, k: ['tonkotsu', 'open-late'], q: 'austin tonkotsu ramen late night' }),
  place({ n: 'Austin Spicy Bowl', c: 'Austin', s: 'TX', z: '78702', la: 30.26, lo: -97.72, k: ['spicy-miso'], r: 4.8, rc: 400 }),
  place({ n: 'Chicago Fire Ramen', c: 'Chicago', s: 'IL', z: '60611', la: 41.89, lo: -87.62, k: ['spicy-miso'], r: 4.7, rc: 900 }),
  place({ n: 'NYC Vegan Ramen', c: 'New York', s: 'NY', z: '10003', la: 40.73, lo: -73.99, k: ['vegan'], r: 4.5, rc: 300 }),
  place({ n: 'Beverly Hills Noodles', c: 'Beverly Hills', s: 'CA', z: '90210', la: 34.09, lo: -118.4, k: ['tonkotsu'], r: 4.4, rc: 120 }),
  place({ n: 'Okiboru Tsukemen', c: 'Atlanta', s: 'GA', z: '30309', la: 33.82, lo: -84.39, k: ['tsukemen'], q: 'okiboru tsukemen dipping noodles' }),
]

const geo = buildGeo(places)
const opts = { filters: [] as string[], sort: 'relevance' as const, user: null }

function run(text: string, extra: Partial<typeof opts> = {}) {
  const read = readQuery(text, geo)
  const filters = extra.filters ?? read.filters
  return { read, run: runSearch(places, read, { ...opts, ...extra, filters }) }
}

describe('natural language search', () => {
  it('reads spicy ramen near me as spicy plus location intent', () => {
    const { read, run: result } = run('spicy ramen near me')
    assert.equal(read.nearMe, true)
    assert.ok(read.filters.includes('spicy-miso'))
    assert.ok(result.results.length > 0)
    assert.ok(result.results.every((p) => p.k.includes('spicy-miso')))
  })

  it('treats spicy alone as a style search with results', () => {
    const { run: result } = run('spicy')
    assert.ok(result.results.length > 0)
    assert.ok(result.results.every((p) => p.k.includes('spicy-miso')))
  })

  it('finds tonkotsu in a city', () => {
    const { read, run: result } = run('tonkotsu in austin')
    assert.equal(read.place?.kind, 'city')
    assert.ok(result.results.some((p) => p.n === 'Austin Tonkotsu Bar'))
    assert.ok(result.results.every((p) => p.k.includes('tonkotsu')))
  })

  it('understands nyc as New York and vegan as a diet', () => {
    const { read, run: result } = run('vegan ramen nyc')
    assert.equal(read.place?.kind, 'city')
    assert.match(read.place && read.place.kind === 'city' ? read.place.city.name : '', /New York/)
    assert.ok(result.results.some((p) => p.n === 'NYC Vegan Ramen'))
  })

  it('centers best ramen near a ZIP and never returns nothing', () => {
    const { read, run: result } = run('best ramen near 90210')
    assert.equal(read.wantsBest, true)
    assert.equal(read.place?.kind, 'zip')
    assert.ok(result.results.length > 0)
    assert.equal(result.results[0]?.z, '90210')
  })

  it('reads late night as an hours intent', () => {
    const { read, run: result } = run('late night ramen')
    assert.ok(read.filters.includes('open-late'))
    assert.ok(result.results.every((p) => p.k.includes('open-late')))
    assert.ok(result.results.length > 0)
  })

  it('relaxes a nonsense query instead of returning nothing', () => {
    const { run: result } = run('zzzzqqqplugh')
    assert.equal(result.widened, true)
    assert.ok(result.results.length > 0)
    assert.ok(result.notes.length > 0)
  })
})
