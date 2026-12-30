import { affiliateBlogPosts } from './affiliate-blog-posts'
import { blogPosts, type BlogPost } from './blog-posts'
import { isListingPagePath } from './listing-pages'
import { isCityGuidePath } from './restored-city-guides'

const LIVE_PAGES = new Set([
  '/',
  '/about',
  '/contact',
  '/privacy-policy',
  '/terms-of-service',
  '/disclaimer',
  '/affiliate-disclosure',
  '/blog',
  '/nearme',
  '/map',
])

const SITE_ORIGIN = 'https://www.ramennearyou.com'

/** Later entries win when the source file repeats a slug. */
export const publishedBlogPosts: BlogPost[] = (() => {
  const bySlug = new Map<string, BlogPost>()
  for (const post of [...blogPosts, ...affiliateBlogPosts]) bySlug.set(post.slug, post)
  return [...bySlug.values()]
})()

const publishedSlugs = new Set(publishedBlogPosts.map((post) => post.slug))

export function getPublishedBlogPost(slug: string): BlogPost | undefined {
  return publishedBlogPosts.find((post) => post.slug === slug)
}

function livePath(href: string): string | null {
  if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return href
  let path = href
  let absolute = false
  if (path.startsWith(SITE_ORIGIN)) {
    absolute = true
    path = path.slice(SITE_ORIGIN.length) || '/'
  } else if (/^https?:\/\//i.test(path)) {
    return href
  }
  const bare = path.split(/[?#]/)[0] || '/'
  if (/\.[a-z0-9]{2,5}$/i.test(bare) || bare.startsWith('/images/')) {
    return href
  }
  if (bare.startsWith('/authors/')) {
    return absolute ? `${SITE_ORIGIN}/about` : '/about'
  }
  if (LIVE_PAGES.has(bare)) return href
  if (bare === '/map' || bare.startsWith('/map/')) return href
  if (isListingPagePath(bare)) return href
  if (isCityGuidePath(bare)) return href
  if (bare.startsWith('/blog/')) {
    const slug = bare.slice('/blog/'.length).replace(/\/$/, '')
    if (publishedSlugs.has(slug)) return href
    return absolute ? `${SITE_ORIGIN}/blog` : '/blog'
  }
  return absolute ? SITE_ORIGIN : '/'
}

function pathOf(href: string): string {
  const path = href.startsWith(SITE_ORIGIN) ? href.slice(SITE_ORIGIN.length) || '/' : href
  return path.split(/[?#]/)[0] || '/'
}

function isRemovedListingPath(href: string): boolean {
  const bare = pathOf(href)
  if (!bare.startsWith('/')) return false
  if (bare.startsWith('/reviews/')) return true
  const parts = bare.split('/').filter(Boolean)
  return parts.length >= 2 && parts[0] !== 'blog' && parts[0] !== 'map'
}

/** Point in-article links at pages that still exist on the finder site. */
export function rewriteBlogHtml(html: string): string {
  return html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a>/gi, (match, attrs: string, inner: string) => {
    const hrefMatch = /\bhref=(["'])([^"']+)\1/i.exec(attrs)
    if (!hrefMatch) return match
    const href = hrefMatch[2]
    if (isListingPagePath(pathOf(href))) return match
    if (isRemovedListingPath(href)) return inner
    const next = livePath(href)
    if (next == null || next === href) return match
    return `<a${attrs.replace(hrefMatch[0], `href=${hrefMatch[1]}${next}${hrefMatch[1]}`)}>${inner}</a>`
  })
}

function rewriteSchemaValue(value: unknown): unknown {
  if (typeof value === 'string') {
    if (value.startsWith('/') || value.startsWith(SITE_ORIGIN)) {
      return livePath(value) ?? value
    }
    return value
  }
  if (Array.isArray(value)) return value.map(rewriteSchemaValue)
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, rewriteSchemaValue(v)]))
  }
  return value
}

export function rewriteBlogSchema(schema: object): object {
  return rewriteSchemaValue(schema) as object
}
