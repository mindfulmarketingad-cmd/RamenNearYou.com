import { buildUrlsetXml, SITEMAP_BASE_URL, xmlResponse, type SitemapEntry } from '@/lib/sitemap-xml'

// One sitemap. Directory, listing, city, and state URLs are redirects, not pages.
export const dynamic = 'force-static'

const UPDATED = new Date('2026-12-21')

export function GET() {
  const entries: SitemapEntry[] = [
    { url: SITEMAP_BASE_URL, lastModified: UPDATED, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITEMAP_BASE_URL}/about`, lastModified: UPDATED, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITEMAP_BASE_URL}/contact`, lastModified: UPDATED, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITEMAP_BASE_URL}/privacy-policy`, lastModified: UPDATED, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITEMAP_BASE_URL}/terms-of-service`, lastModified: UPDATED, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITEMAP_BASE_URL}/disclaimer`, lastModified: UPDATED, changeFrequency: 'yearly', priority: 0.3 },
  ]
  return xmlResponse(buildUrlsetXml(entries))
}
