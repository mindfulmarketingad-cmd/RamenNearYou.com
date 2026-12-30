import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { ChevronRight } from 'lucide-react'
import SiteHeader from '@/components/site-header'
import Footer from '@/components/footer'
import BlogHeaderImage from '@/components/blog-header-image'
import AdLayout from '@/components/ads/ad-layout'
import AdUnit from '@/components/ads/ad-unit'
import { getRestaurantBySlug } from '@/lib/restaurants'
import BlogScrollMapWrapper from '@/components/blog-scroll-map-wrapper'
import { extractToc } from '@/lib/blog-toc'
import type { MapCard } from '@/components/blog-scroll-map'
import { getPerfectFor } from '@/lib/perfect-for'
import { pickStockPhoto } from '@/lib/stock-photos'
import { splitLongParagraphs, splitAfterParagraphs } from '@/lib/split-paragraphs'
import SupportTip from '@/components/support-tip'
import { getPublishedBlogPost, publishedBlogPosts, rewriteBlogHtml, rewriteBlogSchema } from '@/lib/blog'
import { listingHrefForRestaurant } from '@/lib/listing-pages'
import CityRamenGuide from '@/components/city-ramen-guide'
import { cityGuideDescription, cityGuideTitle, getCityGuide, getCityGuides } from '@/lib/restored-city-guides'

interface Props {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false

export async function generateStaticParams() {
  return [...publishedBlogPosts.map((post) => ({ slug: post.slug })), ...getCityGuides().map((city) => ({ slug: city.slug }))]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const city = getCityGuide(slug)
  if (city) {
    const title = cityGuideTitle(city)
    const description = cityGuideDescription(city)
    const url = 'https://www.ramennearyou.com/blog/' + city.slug
    return {
      title: { absolute: title },
      description,
      robots: { index: true, follow: true },
      alternates: { canonical: url },
      openGraph: { title, description, type: 'article', url },
    }
  }
  const post = getPublishedBlogPost(slug)
  if (!post) return {}
  const url = `https://www.ramennearyou.com/blog/${post.slug}`
  return {
    title: post.seoTitle ? { absolute: post.seoTitle } : post.title,
    description: post.description,
    robots: { index: true, follow: true },
    alternates: { canonical: url },
    openGraph: {
      title: post.seoTitle ?? post.title,
      description: post.description,
      type: 'article',
      url,
      publishedTime: post.date,
    },
  }
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params
  const city = getCityGuide(slug)
  if (city) return <CityRamenGuide city={city} />
  const post = getPublishedBlogPost(slug)
  if (!post) notFound()

  const headerImage = post.headerImage ?? pickStockPhoto(post.slug)
  const { headings, html: tocHtml } = extractToc(rewriteBlogHtml(post.content))
  const showToc = headings.length >= 3
  const hasCards = Boolean(post.restaurantCards && post.restaurantCards.length > 0)
  const enrichedCards: MapCard[] = hasCards
    ? post.restaurantCards!.map((card) => {
        const r = getRestaurantBySlug(card.slug)
        return {
          rank: card.rank,
          slug: card.slug,
          citySlug: listingHrefForRestaurant(r) ? (r?.citySlug ?? card.citySlug) : '',
          stateSlug: listingHrefForRestaurant(r) ? (r?.stateSlug ?? card.stateSlug) : '',
          name: card.name,
          rating: card.rating,
          reviewCount: card.reviewCount,
          address: card.address,
          phone: card.phone,
          description: card.description,
          photo: card.photo,
          tags: card.tags,
          lat: r?.latitude ?? card.lat ?? null,
          lng: r?.longitude ?? card.lng ?? null,
          perfectFor: r ? getPerfectFor(r) : undefined,
        }
      })
    : []

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.description,
    datePublished: post.date,
    ...(post.lastModified ? { dateModified: post.lastModified } : {}),
    author: {
      '@type': 'Organization',
      name: 'RamenNearYou',
      url: 'https://www.ramennearyou.com',
    },
    publisher: {
      '@type': 'Organization',
      name: 'RamenNearYou',
      url: 'https://www.ramennearyou.com',
    },
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': `https://www.ramennearyou.com/blog/${post.slug}`,
    },
    image: headerImage.startsWith('http') ? headerImage : `https://www.ramennearyou.com${headerImage}`,
  }

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.ramennearyou.com' },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://www.ramennearyou.com/blog' },
      { '@type': 'ListItem', position: 3, name: post.h1 ?? post.title, item: `https://www.ramennearyou.com/blog/${post.slug}` },
    ],
  }

  const bodyHtml = splitLongParagraphs(tocHtml)
  const [articleLead, articleRest] = splitAfterParagraphs(bodyHtml, 3)
  const outroHtml = post.outroContent ? splitLongParagraphs(rewriteBlogHtml(post.outroContent)) : null

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      {post.additionalSchema && (Array.isArray(post.additionalSchema) ? post.additionalSchema : [post.additionalSchema]).map((schema, index) => (
        <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(rewriteBlogSchema(schema)) }} />
      ))}
      <SiteHeader />
      <main className="min-h-screen bg-page pt-10 pb-20 px-4 sm:px-6 lg:px-8">
        <AdLayout className={hasCards ? 'max-w-7xl lg:max-w-ad-page-6xl mx-auto' : 'max-w-7xl mx-auto'} wide={hasCards}>
          <div className={hasCards ? '' : 'max-w-2xl'}>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-ink-soft mb-6 flex-wrap pt-2">
              <Link href="/" className="hover:text-ink transition-colors">Home</Link>
              <ChevronRight className="w-3 h-3" />
              <Link href="/blog" className="hover:text-ink transition-colors">Blog</Link>
              <ChevronRight className="w-3 h-3" />
              <span className="text-ink">{post.h1 ?? post.title}</span>
            </nav>

            <article className="mt-4">
              <header className="mb-8">
                <div className="flex items-center gap-3 mb-4">
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-brand/20 text-brand-ink">
                    {post.category}
                  </span>
                  <span className="text-xs text-ink-soft/60">{post.lastModified ? `Updated ${post.lastModified}` : post.date}</span>
                  <span className="text-xs text-ink-soft/60">·</span>
                  <span className="text-xs text-ink-soft/60">{post.readTime}</span>
                </div>

                {post.imageFirst && (
                  <div className="relative w-full h-56 sm:h-72 rounded-xl overflow-hidden mb-6">
                    <BlogHeaderImage
                      src={headerImage}
                      alt={post.headerImageAlt ?? post.title}
                    />
                  </div>
                )}

                <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-tight mb-4">
                  {post.h1 ?? post.title}
                </h1>

                <p className="text-ink-soft text-lg leading-relaxed mb-5">{post.description}</p>
                {(post.content.includes('amazon.com') || post.outroContent?.includes('amazon.com')) && (
                  <p className="text-sm text-ink-soft bg-sunken border border-line/10 rounded-xl px-4 py-3 mb-5">
                    As an Amazon Associate we earn from qualifying purchases. Some links are affiliate links.{' '}
                    <Link href="/affiliate-disclosure" className="text-brand-ink underline">
                      Affiliate disclosure
                    </Link>
                    .
                  </p>
                )}
                {post.author && (
                  <Link href="/about" className="inline-flex items-center gap-2.5 group">
                    <Image
                      src={post.author.avatar}
                      alt={post.author.name}
                      width={36}
                      height={36}
                      className="rounded-full border border-line/8"
                      unoptimized
                    />
                    <div>
                      <p className="text-sm font-medium text-ink group-hover:text-brand-ink transition-colors">{post.author.name}</p>
                      <p className="text-xs text-ink-soft/60">About RamenNearYou →</p>
                    </div>
                  </Link>
                )}
              </header>

              {!post.imageFirst && (
                <div className="relative w-full h-56 sm:h-72 rounded-xl overflow-hidden mb-8">
                  <BlogHeaderImage
                    src={headerImage}
                    alt={post.headerImageAlt ?? post.title}
                  />
                </div>
              )}

              {showToc && (
                <nav
                  aria-label="Table of contents"
                  className="mb-8 rounded-xl border border-brand/25 bg-sunken p-5"
                >
                  <p className="text-[10px] font-bold uppercase tracking-widest text-brand-ink mb-3">
                    Table of Contents
                  </p>
                  <ol className="space-y-1.5">
                    {headings.map((h, i) => (
                      <li key={h.id} className="flex gap-2.5 text-[15px] leading-snug">
                        <span className="text-brand-ink font-semibold tabular-nums shrink-0">{i + 1}.</span>
                        <a href={`#${h.id}`} className="text-ink hover:text-brand-ink hover:underline">
                          {h.text}
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              )}

              <div
                id="page-list-view"
                className="prose-ramen"
                dangerouslySetInnerHTML={{ __html: articleLead }}
              />
              <AdUnit placement="content" slotKey="blog-after-intro" />
              {articleRest ? (
                <div className="prose-ramen" dangerouslySetInnerHTML={{ __html: articleRest }} />
              ) : null}
              {(articleRest || hasCards || outroHtml) ? (
                <AdUnit placement="content" slotKey="blog-mid-article" />
              ) : null}

              {hasCards && (
                <section className="mt-10 mb-6 bg-sunken border border-line/5 rounded-2xl p-6 sm:p-8">
                  <h2 className="font-serif text-2xl font-bold text-ink mb-3">
                    How we ranked these restaurants
                  </h2>
                  <p className="text-ink-soft text-sm leading-relaxed">
                    {post.rankingNote ?? `These ${enrichedCards.length} listings are ordered using the public Google rating and review count stored in the directory. RamenNearYou does not read or rewrite the review text behind that score.`}
                  </p>
                </section>
              )}

              {hasCards && (
                <BlogScrollMapWrapper adList cards={enrichedCards} listHeading={post.listHeading} />
              )}

              {!hasCards && post.listHeading && (
                <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink mt-10 mb-6">
                  {post.listHeading}
                </h2>
              )}

              {outroHtml && (
                <div
                  className="prose-ramen mt-10"
                  dangerouslySetInnerHTML={{ __html: outroHtml }}
                />
              )}
            </article>

            <div className="mt-16 pt-8 border-t border-line/8">
              <p className="text-ink-soft text-sm mb-4">Looking for great ramen near you?</p>
              <Link
                href="/"
                className="inline-flex items-center gap-2 px-6 py-3 rounded-none bg-brand text-white font-medium text-sm hover:bg-brand-hi transition-colors"
              >
                Find ramen →
              </Link>
            </div>
            <SupportTip className="mt-8" />
          </div>
        </AdLayout>
      </main>
      <Footer />
    </>
  )
}
