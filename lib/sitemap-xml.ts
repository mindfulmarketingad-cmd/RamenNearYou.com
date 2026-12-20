export const SITEMAP_BASE_URL = 'https://www.ramennearyou.com'

// Static dates prevent Google from seeing unstable lastModified on every deploy.
export const SITE_LAUNCH = new Date('2025-01-01')
// Directory, /find, listing, comparison, and hub pages last changed with the
// Dec 19 2026 city-H1 / indexing pass and the heading + title cleanup.
// Keep this a content date, not the build clock.
export const LAST_CONTENT = new Date('2026-12-19')
export const LAST_RECIPES = new Date('2026-07-23')

export type SitemapEntry = {
  url: string
  lastModified: Date
  changeFrequency: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never'
  priority: number
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

function lastmodDay(value: Date): string {
  return value.toISOString().slice(0, 10)
}

/** Parse a content date ("October 30, 2026" or "2025-06-01") as UTC midnight. */
export function parseContentDate(value: string, fallback: Date = LAST_CONTENT): Date {
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return fallback
  return /^\d{4}-\d{2}-\d{2}$/.test(value) ? d : new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()))
}

// Google's sitemap protocol caps a single <urlset> at 50,000 <url> entries —
// each category sitemap here stays well under that on its own.
export function buildUrlsetXml(entries: SitemapEntry[]): string {
  const urls = entries
    .map(
      (e) => `  <url>
    <loc>${escapeXml(e.url)}</loc>
    <lastmod>${lastmodDay(e.lastModified)}</lastmod>
    <changefreq>${e.changeFrequency}</changefreq>
    <priority>${e.priority.toFixed(1)}</priority>
  </url>`
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls}
</urlset>`
}

// Build date (UTC day). The child sitemaps are regenerated on every deploy
// and their contents change with it (new blog posts, listings, pages going
// noindex), so the index reports when they were last built rather than the
// fixed LAST_CONTENT date.
export const SITEMAP_BUILD_DATE = new Date().toISOString().slice(0, 10)

export function buildSitemapIndexXml(sitemapUrls: string[], lastmod: string = SITEMAP_BUILD_DATE): string {
  const entries = sitemapUrls
    .map(
      (url) => `  <sitemap>
    <loc>${escapeXml(url)}</loc>
    <lastmod>${lastmod}</lastmod>
  </sitemap>`
    )
    .join('\n')

  return `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries}
</sitemapindex>`
}

export function xmlResponse(xml: string): Response {
  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml' },
  })
}
