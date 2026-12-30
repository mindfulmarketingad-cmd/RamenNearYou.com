// Paths that stay real pages. City, state, /find, and other retired directory
// URLs still 301 to /. Individual listing pages live at /{city}/{state}/{slug}
// and are excluded so those original URLs can return.
// Static files (anything with a dot: ads.txt, robots.txt, sitemap.xml, images,
// /data/*.json) and /api, /_next, /data, /images are not caught — Vercel
// applies redirects before the filesystem, so those prefixes have to be
// excluded here.
//
// /blog and hand-written /blog/{slug} posts stay live. Generated city and pho
// listicles under /blog/best-ramen-restaurants-* and
// /blog/best-pho-restaurants-* were directory pages, so those still 301 home.
export const KEPT_PAGES = [
  'about',
  'contact',
  'privacy-policy',
  'terms-of-service',
  'disclaimer',
  'affiliate-disclosure',
  'nearme',
  'blog',
  'map',
  '404',
  '_not-found',
] as const

export function listingPagePattern(): string {
  return '[^/]+/[^/]+/[^/]+'
}

export function legacyRedirectSource(): string {
  const kept = KEPT_PAGES.join('|')
  return `/:path((?!(?:${kept})$)(?!map/[^/]+$)(?!${listingPagePattern()}$)(?!blog/(?!best-ramen-restaurants-|best-pho-restaurants-)[^/]+$)(?!(?:api|_next|data|images)(?:/|$))(?!.*\\.).+)`
}
