import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import restored from './restored-city-slugs.json'
import { cityGuideTitle, getCityGuide, getCityGuides } from './restored-city-guides'
import { getPublishedBlogPost } from './blog'
import { isRetiredPage } from './retired-pages'

const require = createRequire(import.meta.url)
const { pathToRegexp } = require('next/dist/compiled/path-to-regexp')
const vercel = JSON.parse(fs.readFileSync(new URL('../vercel.json', import.meta.url), 'utf8'))
const rules = vercel.redirects.map((r: { source: string; destination: string }) => ({
  re: pathToRegexp(r.source, [], { strict: true, sensitive: false, delimiter: '/' }),
  destination: r.destination,
}))
const redirect = (p: string) => rules.find((r: { re: RegExp }) => r.re.test(p))?.destination

describe('restored city ramen guides', () => {
  it('builds every restored city guide without redirects or blog collisions', () => {
    assert.equal(new Set(restored).size, restored.length)
    assert.equal(getCityGuides().length, restored.length)
    for (const slug of restored) {
      const city = getCityGuide(slug)!
      assert.ok(city, slug)
      assert.ok(city.top5.length >= 3 && city.top5.length <= 5, slug)
      assert.equal(getPublishedBlogPost(slug), undefined, slug)
      assert.equal(isRetiredPage(city.href), false, slug)
      assert.equal(redirect(city.href), undefined, slug)
      assert.ok(cityGuideTitle(city).startsWith('Best Ramen in ' + city.cityName + ', ' + city.stateCode), slug)
      assert.ok(city.ranked.every((r) => r.businessStatus !== 'CLOSED_PERMANENTLY'), slug)
    }
    for (const r of vercel.redirects) assert.ok(r.source.length <= 4096)
  })

  it('keeps unrestored city and pho listicles redirecting home', () => {
    for (const p of [
      '/blog/best-ramen-restaurants-atlanta-ga',
      '/blog/best-pho-restaurants-atlanta-ga',
      '/blog/best-ramen-restaurants-unknown-city-zz',
      '/blog/best-ramen-restaurants-st-charles-il-extra',
      '/find/taylor-mi',
    ]) assert.equal(redirect(p), '/', p)
  })
})
