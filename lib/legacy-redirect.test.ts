import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { legacyRedirectSource } from './legacy-redirect'

const require = createRequire(import.meta.url)
const { pathToRegexp } = require('next/dist/compiled/path-to-regexp')

const re = pathToRegexp(legacyRedirectSource(), [], { strict: true, sensitive: false, delimiter: '/' })

function redirected(path: string): boolean {
  return re.test(path)
}

describe('legacy directory redirects', () => {
  it('sends old city, state, and find URLs home', () => {
    for (const path of [
      '/georgia',
      '/atlanta/georgia',
      '/find/tonkotsu-ramen',
      '/find/chicago-il',
      '/blog/best-ramen-restaurants-atlanta-ga',
      '/blog/best-pho-restaurants-atlanta-ga',
      '/cities',
      '/search',
      '/reviews/some-shop',
      '/claim-your-listing',
    ]) {
      assert.equal(redirected(path), true, path)
    }
  })

  it('leaves restored listing URLs, the homepage, legal pages, data, ads, and assets alone', () => {
    for (const path of [
      '/',
      '/blog/best-ramen-restaurants-st-charles-il',
      '/blog/best-ramen-restaurants-ypsilanti-mi',
      '/blog/best-ramen-restaurants-topeka-ks',
      '/about',
      '/contact',
      '/blog',
      '/blog/how-to-make-ramen',
      '/blog/what-is-tonkotsu-ramen',
      '/nearme',
      '/plus',
      '/plus/unlock',
      '/plus/my-list',
      '/plus/passport',
      '/map',
      '/map/texas',
      '/map/north-carolina',
      '/privacy-policy',
      '/terms-of-service',
      '/disclaimer',
      '/affiliate-disclosure',
      '/404',
      '/_not-found',
      '/ads.txt',
      '/robots.txt',
      '/sitemap.xml',
      '/sitemap-pages.xml',
      '/sitemap-listings.xml',
      '/llms.txt',
      '/data/finder.json',
      '/images/hero-ramen.jpg',
      '/ramen-bowl.svg',
      '/_next/static/chunks/app.js',
      '/api/contact',
      '/atlanta/georgia/okiboru-tsukemen-ramen',
      '/denver/colorado/jinya-ramen-bar-union-station',
      '/los-angeles/california/redwhite-boneless-ramen',
    ]) {
      assert.equal(redirected(path), false, path)
    }
  })
})
