import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import HomeCityNudge from './home-city-nudge'

describe('homepage city personalization component', () => {
  it('reserves a slot in the static HTML and prints no city before hydration', () => {
    const html = renderToStaticMarkup(createElement(HomeCityNudge))
    assert.match(html, /data-city-nudge/)
    assert.match(html, /min-h-\[4\.75rem\]/)
    assert.doesNotMatch(html, /Looking for ramen/)
    assert.doesNotMatch(html, /See spots near/)
    assert.doesNotMatch(html, /<input/i)
  })
})
