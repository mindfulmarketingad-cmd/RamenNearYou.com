import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { pickStockPhoto } from './stock-photos'
import { resolveBlogLcpImage } from './blog-lcp-image'

describe('blog LCP header images', () => {
  it('serves a resized self-hosted copy of the top-rated post stock photo', () => {
    const original = pickStockPhoto('top-rated-ramen-restaurants')
    assert.match(original, /squarespace-cdn\.com/)
    assert.match(resolveBlogLcpImage(original), /^\/images\/blog\/lcp\/.+\.webp$/)
  })

  it('serves resized copies of the shared local hero photos', () => {
    for (const src of ['/images/hero-ramen.jpg', '/images/hero-ramen-bowl.jpg']) {
      const resolved = resolveBlogLcpImage(src)
      assert.notEqual(resolved, src)
      assert.match(resolved, /^\/images\/blog\/lcp\//)
    }
  })

  it('keeps the original URL when no local copy exists', () => {
    const src =
      'https://lh3.googleusercontent.com/gps-cs-s/example=w800-h500-k-no'
    assert.equal(resolveBlogLcpImage(src), src)
  })
})
