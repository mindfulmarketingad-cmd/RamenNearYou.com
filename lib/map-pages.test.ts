import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  MAP_HUB_TITLE,
  MAP_TITLE_MAX,
  getStateMapRecord,
  getStateMapRecords,
  hubFaqs,
  hubIntro,
  neighboringMapStates,
  stateMapFaqs,
  stateMapH1,
  stateMapIntro,
  stateMapMetaDescription,
  stateMapTitle,
} from './map-pages'

function words(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

describe('ramen map pages', () => {
  it('builds a map page for every state with live listings', () => {
    const records = getStateMapRecords()
    assert.ok(records.length >= 30)
    assert.ok(records.every((record) => record.listings.length > 0))
    assert.ok(records.every((record) => record.pins.length === record.listings.length))
    assert.equal(getStateMapRecord('texas')?.name, 'Texas')
    assert.equal(getStateMapRecord('alaska'), null)
  })

  it('keeps state map titles on the requested pattern and within 60 characters', () => {
    assert.equal(MAP_HUB_TITLE, 'Ramen Restaurant Map | Find Ramen by State')
    for (const record of getStateMapRecords()) {
      const title = stateMapTitle(record.name)
      const core = `Map of Ramen Restaurants in ${record.name}`
      assert.equal(stateMapH1(record.name), core)
      assert.ok(title === core || title === `${core} | Ramen Near You`, title)
      assert.ok(title.length <= MAP_TITLE_MAX, `${title} (${title.length})`)
      if (`${core} | Ramen Near You`.length <= MAP_TITLE_MAX) {
        assert.equal(title, `${core} | Ramen Near You`)
      } else {
        assert.equal(title, core)
      }
    }
    assert.equal(stateMapTitle('District of Columbia'), 'Map of Ramen Restaurants in District of Columbia')
  })

  it('writes a unique 120-200 word intro and unique meta description for each state', () => {
    const intros = new Set<string>()
    const descriptions = new Set<string>()
    for (const record of getStateMapRecords()) {
      const intro = stateMapIntro(record)
      const description = stateMapMetaDescription(record)
      const count = words(intro)
      assert.ok(count >= 120 && count <= 200, `${record.slug} intro is ${count} words`)
      assert.ok(intro.includes(record.name), record.slug)
      assert.ok(description.includes(record.name), description)
      assert.ok(!intros.has(intro), `duplicate intro for ${record.slug}`)
      assert.ok(!descriptions.has(description), `duplicate description for ${record.slug}`)
      intros.add(intro)
      descriptions.add(description)
    }
  })

  it('builds 4-6 data-backed FAQ items that match visible answers', () => {
    for (const record of getStateMapRecords()) {
      const faqs = stateMapFaqs(record)
      assert.ok(faqs.length >= 4 && faqs.length <= 6, `${record.slug} has ${faqs.length} FAQs`)
      assert.ok(faqs[0].a.includes(String(record.pins.length)))
      assert.ok(faqs.every((item) => item.q.length > 0 && item.a.length > 0))
    }
    const hub = hubFaqs()
    assert.ok(hub.length >= 4 && hub.length <= 6)
    assert.ok(words(hubIntro()) > 40)
  })

  it('links neighboring states only when those states have map pages', () => {
    const live = new Set(getStateMapRecords().map((record) => record.slug))
    for (const neighbor of neighboringMapStates('texas')) {
      assert.ok(live.has(neighbor.slug))
    }
    assert.ok(neighboringMapStates('north-carolina').some((record) => record.slug === 'tennessee' || record.slug === 'south-carolina' || record.slug === 'georgia'))
  })
})
