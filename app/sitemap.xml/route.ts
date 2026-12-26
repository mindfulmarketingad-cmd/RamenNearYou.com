import { publishedBlogPosts } from '@/lib/blog'
import { buildUrlsetXml, parseContentDate, SITEMAP_BASE_URL, xmlResponse, type SitemapEntry } from '@/lib/sitemap-xml'

// One sitemap. Directory, listing, city, and state URLs are redirects, not pages.
// /nearme stays out of the sitemap so homepage SEO stays on /.
export const dynamic = 'force-static'

const UPDATED = new Date('2026-12-21')

export function GET() {
  const entries: SitemapEntry[] = [
    { url: SITEMAP_BASE_URL, lastModified: UPDATED, changeFrequency: 'weekly', priority: 1 },
    { url: `${SITEMAP_BASE_URL}/blog`, lastModified: UPDATED, changeFrequency: 'weekly', priority: 0.8 },
    ...publishedBlogPosts.map((post) => ({
      url: `${SITEMAP_BASE_URL}/blog/${post.slug}`,
      lastModified: parseContentDate(post.lastModified ?? post.date, UPDATED),
      changeFrequency: 'monthly' as const,
      priority: 0.7,
    })),
    { url: `${SITEMAP_BASE_URL}/about`, lastModified: UPDATED, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITEMAP_BASE_URL}/contact`, lastModified: UPDATED, changeFrequency: 'yearly', priority: 0.4 },
    { url: `${SITEMAP_BASE_URL}/privacy-policy`, lastModified: UPDATED, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITEMAP_BASE_URL}/terms-of-service`, lastModified: UPDATED, changeFrequency: 'yearly', priority: 0.3 },
    { url: `${SITEMAP_BASE_URL}/disclaimer`, lastModified: UPDATED, changeFrequency: 'yearly', priority: 0.3 },
  ]
  return xmlResponse(buildUrlsetXml(entries))
}
