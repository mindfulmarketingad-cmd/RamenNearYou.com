import { blogPosts, type BlogPost } from './blog-posts'

const LIVE_PAGES = new Set([
  '/',
  '/about',
  '/contact',
  '/privacy-policy',
  '/terms-of-service',
  '/disclaimer',
  '/blog',
  '/nearme',
])

const SITE_ORIGIN = 'https://www.ramennearyou.com'

/** Later entries win when the source file repeats a slug. */
export const publishedBlogPosts: BlogPost[] = (() => {
  const bySlug = new Map<string, BlogPost>()
  for (const post of blogPosts) bySlug.set(post.slug, post)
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
  if (bare.startsWith('/blog/')) {
    const slug = bare.slice('/blog/'.length).replace(/\/$/, '')
    if (publishedSlugs.has(slug)) return href
    return absolute ? `${SITE_ORIGIN}/blog` : '/blog'
  }
  return absolute ? SITE_ORIGIN : '/'
}

/** Point in-article links at pages that still exist on the finder site. */
export function rewriteBlogHtml(html: string): string {
  return html.replace(/href=(["'])([^"']+)\1/g, (match, quote: string, href: string) => {
    const next = livePath(href)
    return next == null || next === href ? match : `href=${quote}${next}${quote}`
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
