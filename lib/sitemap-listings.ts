import { indexableListingPages, listingCanonical } from './listing-pages'
import { LAST_CONTENT, SITEMAP_BASE_URL, type SitemapEntry } from './sitemap-xml'

export const LISTING_SITEMAP_CHUNK = 4500

export function listingSitemapEntries(): SitemapEntry[] {
  return indexableListingPages()
    .map((r) => ({
      url: listingCanonical(r),
      lastModified: LAST_CONTENT,
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    }))
    .sort((a, b) => a.url.localeCompare(b.url))
}

export function listingSitemapChunks(): SitemapEntry[][] {
  const entries = listingSitemapEntries()
  const chunks: SitemapEntry[][] = []
  for (let i = 0; i < entries.length; i += LISTING_SITEMAP_CHUNK) {
    chunks.push(entries.slice(i, i + LISTING_SITEMAP_CHUNK))
  }
  return chunks.length > 0 ? chunks : [[]]
}

export function listingSitemapPaths(): string[] {
  return listingSitemapChunks().map((_, index) =>
    index === 0 ? '/sitemap-listings.xml' : `/sitemap-listings-${index + 1}.xml`,
  )
}

export function listingSitemapIndexUrls(): string[] {
  return listingSitemapPaths().map((path) => `${SITEMAP_BASE_URL}${path}`)
}
