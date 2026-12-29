import { listingSitemapChunks } from '@/lib/sitemap-listings'
import { buildUrlsetXml, xmlResponse } from '@/lib/sitemap-xml'

export const dynamic = 'force-static'

export function GET() {
  const chunks = listingSitemapChunks()
  return xmlResponse(buildUrlsetXml(chunks[1] ?? []))
}
