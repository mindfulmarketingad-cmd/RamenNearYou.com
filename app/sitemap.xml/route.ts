import { listingSitemapIndexUrls } from '@/lib/sitemap-listings'
import { buildSitemapIndexXml, SITEMAP_BASE_URL, xmlResponse } from '@/lib/sitemap-xml'

// Sitemap index. Listing URLs are split across child sitemaps so each file
// stays under ~5,000 URLs. /nearme stays out of every sitemap.
export const dynamic = 'force-static'

export function GET() {
  const xml = buildSitemapIndexXml([
    `${SITEMAP_BASE_URL}/sitemap-pages.xml`,
    `${SITEMAP_BASE_URL}/sitemap-map.xml`,
    ...listingSitemapIndexUrls(),
  ])
  return xmlResponse(xml)
}
