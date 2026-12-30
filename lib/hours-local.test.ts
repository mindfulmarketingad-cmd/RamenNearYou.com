import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  getOpenStatusAt,
  isOpenNowAt,
  isOpenPastTen,
  shopLocalClock,
  usOffsetMinutes,
} from './hours'

const atlanta = { lat: 33.75, lng: -84.39 }
const hours = {
  Monday: ['11:30AM-3PM', '5-9PM'],
  Tuesday: ['11:30AM-10:30PM'],
  Wednesday: ['10PM-2AM'],
  Thursday: ['Closed'],
  Friday: ['Open 24 hours'],
  Saturday: ['11AM-9PM'],
  Sunday: ['11AM-9PM'],
}

describe('shop local hours', () => {
  it('uses Eastern time for Atlanta in January', () => {
    const utc = Date.parse('2026-01-05T17:00:00Z')
    assert.equal(usOffsetMinutes(atlanta.lat, atlanta.lng, utc), -5 * 60)
    const clock = shopLocalClock(atlanta.lat, atlanta.lng, utc)
    assert.equal(clock.dayName, 'Monday')
    assert.equal(clock.minutes, 12 * 60)
    assert.equal(isOpenNowAt(hours, atlanta.lat, atlanta.lng, utc), true)
  })

  it('warns when a shop closes within 60 minutes', () => {
    const utc = Date.parse('2026-01-07T03:00:00Z') // Tuesday 10:00 PM Eastern
    const status = getOpenStatusAt(hours, atlanta.lat, atlanta.lng, 60, utc)
    assert.equal(status?.status, 'closing-soon')
    if (status?.status === 'closing-soon') {
      assert.equal(status.minutesLeft, 30)
    }
  })

  it('treats overnight hours as still open after midnight', () => {
    const utc = Date.parse('2026-01-08T06:30:00Z') // Thursday 1:30 AM Eastern
    assert.equal(isOpenNowAt(hours, atlanta.lat, atlanta.lng, utc), true)
  })

  it('flags hours that stay open past 10 PM', () => {
    assert.equal(isOpenPastTen(hours), true)
    assert.equal(isOpenPastTen({ Monday: ['11AM-9PM'] }), false)
  })
})
