import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { nearmeHref, parseNearmeCoords, parseNearmeSession } from './nearme-session'

describe('nearme session', () => {
  it('builds a results URL without coordinates', () => {
    assert.equal(nearmeHref(), '/nearme')
    assert.equal(nearmeHref({ mode: 'list' }), '/nearme')
    assert.equal(nearmeHref({ mode: 'lucky' }), '/nearme?mode=lucky')
    assert.equal(nearmeHref({ q: 'austin' }), '/nearme?q=austin')
    assert.equal(nearmeHref({ q: ' 30309 ', mode: 'lucky' }), '/nearme?q=30309&mode=lucky')
    assert.equal(
      nearmeHref({ lat: 39.04372, lng: -77.48749, label: 'Ashburn, VA' }),
      '/nearme?lat=39.04372&lng=-77.48749&label=Ashburn%2C+VA',
    )
  })

  it('reads stored coordinates and ignores junk', () => {
    assert.deepEqual(parseNearmeSession(JSON.stringify({ lat: 30.27, lng: -97.74, mode: 'lucky' })), {
      lat: 30.27,
      lng: -97.74,
      mode: 'lucky',
    })
    assert.equal(parseNearmeSession('not-json'), null)
    assert.equal(parseNearmeSession(JSON.stringify({ mode: 'list' })), null)
    assert.deepEqual(parseNearmeSession(JSON.stringify({ mode: 'lucky' })), { mode: 'lucky' })
    assert.deepEqual(parseNearmeSession(JSON.stringify({ q: 'Austin', mode: 'list' })), {
      mode: 'list',
      q: 'Austin',
    })
  })

  it('ignores missing URL coordinates instead of treating them as 0,0', () => {
    assert.equal(parseNearmeCoords(null, null), null)
    assert.equal(parseNearmeCoords('', ''), null)
    assert.deepEqual(parseNearmeCoords('39.04372', '-77.48749'), { lat: 39.04372, lng: -77.48749 })
  })
})
