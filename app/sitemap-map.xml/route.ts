import { MAP_HUB_PATH, MAP_SITE_ORIGIN, getStateMapRecords, stateMapPath } from '@/lib/map-pages'
import { LAST_CONTENT, buildUrlsetXml, xmlResponse, type SitemapEntry } from '@/lib/sitemap-xml'

export const dynamic = 'force-static'

export function GET() {
  const entries: SitemapEntry[] = [
    {
      url: `${MAP_SITE_ORIGIN}${MAP_HUB_PATH}`,
      lastModified: LAST_CONTENT,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    ...getStateMapRecords().map((record) => ({
      url: `${MAP_SITE_ORIGIN}${stateMapPath(record.slug)}`,
      lastModified: LAST_CONTENT,
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    })),
  ]
  return xmlResponse(buildUrlsetXml(entries))
}
