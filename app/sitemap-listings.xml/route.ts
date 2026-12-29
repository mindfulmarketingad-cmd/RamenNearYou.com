import { listingSitemapChunks } from '@/lib/sitemap-listings'
import { buildUrlsetXml, xmlResponse } from '@/lib/sitemap-xml'

export const dynamic = 'force-static'

export function GET() {
  const [first] = listingSitemapChunks()
  return xmlResponse(buildUrlsetXml(first ?? []))
}
