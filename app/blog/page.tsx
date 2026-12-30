import type { Metadata } from 'next'
import SiteHeader from '@/components/site-header'
import Footer from '@/components/footer'
import AdLayout from '@/components/ads/ad-layout'
import AdUnit from '@/components/ads/ad-unit'
import RestaurantImage from '@/components/restaurant-image'
import { pickStockPhoto } from '@/lib/stock-photos'
import BlogSearch from './blog-search'
import { publishedBlogPosts } from '@/lib/blog'

export const metadata: Metadata = {
  title: 'Ramen Blog — Recipes, Tips & Guides',
  description: 'Learn how to make ramen at home, discover broth types, and explore the culture behind the bowl. Recipes, guides, and more.',
  robots: { index: true, follow: true },
  alternates: { canonical: 'https://www.ramennearyou.com/blog' },
}

const CATEGORY_ORDER = [
  'Best Of',
  'City Guides',
  'Late Night',
  'Delivery',
  'Chain Locations',
  'Cooking Guides',
  'Recipes',
  'Cooking Tips',
  'Buying Guides',
  'Health & Nutrition',
  'Ramen 101',
  'Reviews',
  'Restaurant Review',
  'Comparisons',
  'Guides',
  'For Owners',
]

function getGroups() {
  const map = new Map<string, { href: string; label: string }[]>()

  for (const post of publishedBlogPosts) {
    const label = post.h1 ?? post.title
    const href = `/blog/${post.slug}`
    const cat = post.category ?? 'General'
    if (!map.has(cat)) map.set(cat, [])
    map.get(cat)!.push({ href, label })
  }

  const sorted = [...map.entries()].sort(([a], [b]) => {
    const ai = CATEGORY_ORDER.indexOf(a)
    const bi = CATEGORY_ORDER.indexOf(b)
    if (ai === -1 && bi === -1) return a.localeCompare(b)
    if (ai === -1) return 1
    if (bi === -1) return -1
    return ai - bi
  })

  return sorted.map(([heading, pages]) => ({ heading, pages }))
}

export default function BlogPage() {
  const groups = getGroups()

  return (
    <main className="min-h-screen bg-sunken">
      <SiteHeader />
      <AdLayout className="pt-10 pb-16 max-w-2xl lg:max-w-ad-page-2xl mx-auto px-4 sm:px-6">
        <div className="relative w-full h-40 sm:h-48 rounded-2xl overflow-hidden mb-6">
          <RestaurantImage src={pickStockPhoto('blog-hub')} alt="A bowl of ramen" fill className="object-cover" sizes="672px" priority />
        </div>
        <h1 className="font-serif text-3xl font-bold text-ink mb-2">Ramen Blog</h1>
        <p className="text-ink-soft text-sm mb-8">
          Recipes, city guides, cooking tips, buying guides, health guides and everything else about ramen culture.
        </p>
        <AdUnit placement="content" slotKey="blog-index" />
        <BlogSearch groups={groups} />
      </AdLayout>
      <Footer />
    </main>
  )
}
