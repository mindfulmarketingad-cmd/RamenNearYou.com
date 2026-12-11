import { Fragment } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { Star, MapPin, Phone, ChevronRight } from 'lucide-react'
import Navbar from '@/components/navbar'
import Footer from '@/components/footer'
import AdLayout from '@/components/ads/ad-layout'
import AdUnit from '@/components/ads/ad-unit'
import { getBlogPost, blogPosts } from '@/lib/blog-posts'
import type { RestaurantCard } from '@/lib/blog-posts'
import { getRestaurantBySlug } from '@/lib/restaurants'
import { getReviewSlug, hasReviewPage } from '@/lib/reviews'
import BlogScrollMapWrapper from '@/components/blog-scroll-map-wrapper'
import { extractToc } from '@/lib/blog-toc'
import type { MapCard } from '@/components/blog-scroll-map'
import { getPerfectFor, slugifyAuthor } from '@/lib/perfect-for'
import { CITY_GUIDE_REDIRECTS } from '@/lib/city-guide-migration'
import { pickStockPhoto } from '@/lib/stock-photos'
import { getCityListicleParams, matchCityListicle, getCityPhoListicleParams, matchCityPhoListicle } from '@/lib/city-listicles'
import CityRamenListicle from './city-ramen-listicle'
import CityPhoListicle from './city-pho-listicle'
import { splitLongParagraphs, splitEveryParagraphs } from '@/lib/split-paragraphs'
import { isRetiredPage } from '@/lib/retired-pages'
import { claimsUnverifiedVisit } from '@/lib/unverified-visit'
import { NOINDEX_ROBOTS } from '@/lib/thin-pages'
import { getBlogCtr } from '@/lib/ctr-pages'
import PremiumPartnerBox from '@/components/premium-partner-box'
import ProductsCarousel from '@/components/products-carousel'

const AT_HOME_CATEGORIES = new Set(['Cooking Guides', 'Cooking Tips', 'Recipes', 'Buying Guides'])
import SupportTip from '@/components/support-tip'

interface Props {
  params: Promise<{ slug: string }>
}

// Build-only: every valid page is in generateStaticParams, so anything else
// is a 404 rather than an on-demand render.
export const dynamicParams = false

export async function generateStaticParams() {
  return [
    // Retired city guides (CITY_GUIDE_REDIRECTS) aren't built: their 308s to
    // the /find page live in vercel.json (scripts/generate-vercel-json.ts).
    ...blogPosts.filter((post) => !CITY_GUIDE_REDIRECTS[post.slug]).map((post) => ({ slug: post.slug })),
    // City listicles outside the page budget are retired (lib/retired-pages.ts).
    ...[...getCityListicleParams(), ...getCityPhoListicleParams()]
      .filter((slug) => !isRetiredPage(`/blog/${slug}`))
      .map((slug) => ({ slug })),
  ]
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  if (CITY_GUIDE_REDIRECTS[slug]) return {}

  const cityListicle = matchCityListicle(slug)
  if (cityListicle) {
    const { cityName, stateCode, totalCount } = cityListicle
    const ctr = getBlogCtr(slug)
    const title = ctr?.h1 ?? `5 Best Ramen Restaurants in ${cityName}, ${stateCode}`
    const description = ctr?.description ?? `The 5 highest-rated ramen restaurants in ${cityName}, ${stateCode}, ranked by Google rating and review count from the ${totalCount} ramen spots we track in the area — with hours, ratings, and what makes each one worth a visit.`
    const url = `https://www.ramennearyou.com/blog/${slug}`
    return {
      title: ctr ? { absolute: ctr.title } : title,
      description,
      alternates: { canonical: url },
      openGraph: { title: ctr?.title ?? title, description, type: 'article', url },
    }
  }

  const cityPhoListicle = matchCityPhoListicle(slug)
  if (cityPhoListicle) {
    const { cityName, stateCode, totalCount } = cityPhoListicle
    const title = `5 Best Pho Restaurants in ${cityName}, ${stateCode}`
    const description = `The 5 highest-rated pho restaurants in ${cityName}, ${stateCode}, ranked by Google rating and review count from the ${totalCount} pho spots we track in the area — with hours, ratings, and what makes each one worth a visit.`
    const url = `https://www.ramennearyou.com/blog/${slug}`
    return {
      title,
      description,
      alternates: { canonical: url },
      openGraph: { title, description, type: 'article', url },
    }
  }

  const post = getBlogPost(slug)
  if (!post) return {}
  const url = `https://www.ramennearyou.com/blog/${post.slug}`
  const unverifiedVisit = claimsUnverifiedVisit(`${post.content} ${post.outroContent ?? ''} ${post.description}`, post.category)
  return {
    title: post.title,
    description: post.description,
    ...(unverifiedVisit ? { robots: NOINDEX_ROBOTS } : {}),
    alternates: { canonical: url },
    openGraph: {
      title: post.title,
      description: post.description,
      type: 'article',
      url,
      publishedTime: post.date,
    },
  }
}

function StarRating({ rating }: { rating: number }) {
  const full = Math.floor(rating)
  const half = rating - full >= 0.5
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-3.5 h-3.5 ${i <= full ? 'text-amber-400 fill-amber-400' : i === full + 1 && half ? 'text-amber-400 fill-amber-400/50' : 'text-ink/20'}`}
        />
      ))}
    </span>
  )
}

function RestaurantCardItem({ card }: { card: RestaurantCard }) {
  return (
    <article className="flex flex-col sm:flex-row bg-surface rounded-xl border border-line/5 overflow-hidden hover:border-brand/40 transition-colors">
      {/* Photo */}
      <div className="relative w-full sm:w-52 shrink-0 h-48 sm:h-auto bg-sunken">
        {card.photo ? (
          <Image
            src={card.photo}
            alt={card.name}
            fill
            className="object-cover"
            unoptimized
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-surface" />
        )}
        <div className="absolute top-2 left-2 w-7 h-7 rounded-full bg-brand flex items-center justify-center text-ink text-xs font-bold">
          {card.rank}
        </div>
      </div>

      {/* Info */}
      <div className="flex flex-col flex-1 p-5 gap-2.5">
        <div>
          <h2 className="font-semibold text-ink text-lg leading-snug mb-1">{card.name}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <StarRating rating={card.rating} />
            <span className="text-ink/70 text-xs">{card.rating.toFixed(1)} ({card.reviewCount.toLocaleString()}+ reviews)</span>
            <span className="text-ink/20 text-xs">·</span>
            {card.tags.map((tag) => (
              <span key={tag} className="px-2 py-0.5 rounded-full bg-brand/15 text-brand-ink text-xs font-medium">{tag}</span>
            ))}
          </div>
        </div>

        <p className="text-ink-soft text-sm leading-relaxed">{card.description}</p>

        <div className="flex flex-col gap-1 text-xs text-ink-soft/70">
          <span className="flex items-center gap-1.5">
            <Phone className="w-3.5 h-3.5 text-brand-ink shrink-0" />
            {card.phone}
          </span>
          <span className="flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5 text-brand-ink shrink-0" />
            {card.address}
          </span>
        </div>

        <div className="mt-auto pt-1">
          <Link
            href={`/${card.citySlug}/${card.stateSlug}/${card.slug}`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-brand/15 hover:bg-brand/25 text-brand-hi text-xs font-semibold transition-colors border border-brand/20"
          >
            View Listing <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </article>
  )
}

export default async function BlogPostPage({ params }: Props) {
  const { slug } = await params

  const cityListicle = matchCityListicle(slug)
  if (cityListicle) {
    const ctr = getBlogCtr(slug)
    const title = ctr?.h1 ?? `5 Best Ramen Restaurants in ${cityListicle.cityName}, ${cityListicle.stateCode}`
    const url = `https://www.ramennearyou.com/blog/${slug}`
    const itemListSchema = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: title,
      itemListElement: cityListicle.top5.map((r, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Restaurant',
          name: r.name,
          url: `https://www.ramennearyou.com/${r.citySlug}/${r.stateSlug}/${r.slug}`,
          address: {
            '@type': 'PostalAddress',
            streetAddress: r.street || undefined,
            addressLocality: r.city,
            addressRegion: r.stateCode,
            postalCode: r.postalCode || undefined,
            addressCountry: 'US',
          },
          ...(r.rating != null && r.reviewCount > 0
            ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: r.rating, reviewCount: r.reviewCount, bestRating: 5, worstRating: 1 } }
            : {}),
        },
      })),
    }
    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.ramennearyou.com' },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://www.ramennearyou.com/blog' },
        { '@type': 'ListItem', position: 3, name: title, item: url },
      ],
    }
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
        <CityRamenListicle city={cityListicle} />
      </>
    )
  }

  const cityPhoListicle = matchCityPhoListicle(slug)
  if (cityPhoListicle) {
    const title = `5 Best Pho Restaurants in ${cityPhoListicle.cityName}, ${cityPhoListicle.stateCode}`
    const url = `https://www.ramennearyou.com/blog/${slug}`
    const itemListSchema = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: title,
      itemListElement: cityPhoListicle.top5.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        item: {
          '@type': 'Restaurant',
          name: p.name,
          url: `https://www.ramennearyou.com/partners/${p.slug}`,
          address: {
            '@type': 'PostalAddress',
            streetAddress: p.street || undefined,
            addressLocality: p.city,
            addressRegion: p.stateCode,
            postalCode: p.postalCode || undefined,
            addressCountry: 'US',
          },
          ...(p.rating != null && p.reviewCount > 0
            ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: p.rating, reviewCount: p.reviewCount, bestRating: 5, worstRating: 1 } }
            : {}),
        },
      })),
    }
    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.ramennearyou.com' },
        { '@type': 'ListItem', position: 2, name: 'Blog', item: 'https://www.ramennearyou.com/blog' },
        { '@type': 'ListItem', position: 3, name: title, item: url },
      ],
    }
    return (
      <>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListSchema) }} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
        <CityPhoListicle city={cityPhoListicle} />
      </>
    )
  }

  const post = getBlogPost(slug)
  if (!post) notFound()

  if (claimsUnverifiedVisit(`${post.content} ${post.outroContent ?? ''} ${post.description}`, post.category)) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-page pt-24 pb-20 px-4 sm:px-6">
          <article className="max-w-2xl mx-auto">
            <p className="text-brand-ink text-xs font-semibold uppercase tracking-widest mb-3">Guide removed</p>
            <h1 className="font-serif text-3xl font-bold text-ink mb-4">{post.h1 ?? post.title}</h1>
            <p className="text-ink-soft leading-relaxed mb-4">
              This page used to describe a visit, a tasting, or a phone survey that RamenNearYou cannot source.
              That copy has been removed. Restaurant pages on this site show the address, posted hours, price
              range, and public Google rating stored with each listing. They do not add diner quotes.
            </p>
            <p className="text-sm flex flex-wrap gap-x-4 gap-y-2">
              <Link href="/about" className="text-brand-ink font-medium hover:underline">How listings are sourced</Link>
              <Link href="/cities" className="text-brand-ink font-medium hover:underline">Browse cities</Link>
              <Link href="/find" className="text-brand-ink font-medium hover:underline">Find ramen</Link>
            </p>
          </article>
        </main>
        <Footer />
      </>
    )
  }

  // Every post needs a featured image — fall back to a deterministic stock
  // photo for the handful of posts that don't have a real headerImage set.
  const headerImage = post.headerImage ?? pickStockPhoto(post.slug)

  // Table of contents built from the post's own H2s. This also strips any old
  // hand-rolled "Quick Navigation" block and stamps ids onto headings that lack
  // one, so every post gets the same numbered TOC and render tocHtml (not
  // post.content) below.
  const { headings, html: tocHtml } = extractToc(post.content)
  // Skip only on short posts that don't have enough headings for a TOC to help.
  const showToc = headings.length >= 3

  // Two in-article ads, spread evenly through the body copy.
  // Enrich restaurant cards with lat/lng for map layout
  const hasCards = post.restaurantCards && post.restaurantCards.length > 0
  const enrichedCards: MapCard[] = hasCards
    ? post.restaurantCards!.map((card) => {
        const r = getRestaurantBySlug(card.slug)
        return {
          rank: card.rank,
          slug: card.slug,
          citySlug: r?.citySlug ?? card.citySlug,
          stateSlug: r?.stateSlug ?? card.stateSlug,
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
          reviewSlug: r && hasReviewPage(getReviewSlug(r)) ? getReviewSlug(r) : undefined,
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

  // Premium tier: a labelled partner box on a city ramen guide. A post counts
  // as a city guide when most of its cards share one city.
  const partnerCity = (() => {
    if (!hasCards) return null
    const counts = new Map<string, { n: number; citySlug: string; stateSlug: string; label: string }>()
    for (const c of post.restaurantCards!) {
      const r = getRestaurantBySlug(c.slug)
      if (!r) continue
      const k = `${r.citySlug}/${r.stateSlug}`
      const e = counts.get(k) ?? { n: 0, citySlug: r.citySlug, stateSlug: r.stateSlug, label: `${r.city}, ${r.stateCode}` }
      e.n++
      counts.set(k, e)
    }
    const top = [...counts.values()].sort((a, b) => b.n - a.n)[0]
    return top && top.n * 2 > post.restaurantCards!.length ? top : null
  })()

  const bodyHtml = splitLongParagraphs(tocHtml)
  const articleChunks = hasCards ? [bodyHtml] : splitEveryParagraphs(bodyHtml, 4, 3)

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      {post.additionalSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(post.additionalSchema) }} />
      )}
      <Navbar />
      <main className="min-h-screen bg-page pt-24 pb-20 px-4 sm:px-6 lg:px-8">
        {/* Posts with a restaurant list already have a sticky map column on
            desktop, so their ad sidebar waits for ≥1440px (wide). */}
        <AdLayout className={hasCards ? 'max-w-7xl lg:max-w-ad-page-6xl mx-auto' : 'max-w-7xl mx-auto'} wide={hasCards}>
        <div className={hasCards ? '' : 'max-w-2xl'}>
          {/* Breadcrumb */}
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
                  <Image
                    src={headerImage}
                    alt={post.headerImageAlt ?? post.title}
                    fill
                    className="object-cover"
                    priority
                    unoptimized={!post.headerImage}
                  />
                </div>
              )}

              <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-tight mb-4">
                {post.h1 ?? post.title}
              </h1>

              <p className="text-ink-soft text-lg leading-relaxed mb-5">{post.description}</p>
              {post.author && (
                <Link
                  href={`/authors/${slugifyAuthor(post.author.name)}`}
                  className="inline-flex items-center gap-2.5 group"
                >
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
                    <p className="text-xs text-ink-soft/60">Contributor profile →</p>
                  </div>
                </Link>
              )}
            </header>

            {!post.imageFirst && (
              <div className="relative w-full h-56 sm:h-72 rounded-xl overflow-hidden mb-8">
                <Image
                  src={headerImage}
                  alt={post.headerImageAlt ?? post.title}
                  fill
                  className="object-cover"
                  priority
                  unoptimized={!post.headerImage}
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

            {/* Journey content selector: the article body, unless the post is
                a restaurant list — then the intro is a few paragraphs and the
                cards below are the content (BlogScrollMap adList). */}
            {hasCards ? (
              <div className="prose-ramen" dangerouslySetInnerHTML={{ __html: articleChunks[0] }} />
            ) : (
              articleChunks.map((chunk, i) => (
                <Fragment key={i}>
                  {i > 0 ? <AdUnit placement="content" /> : null}
                  <div
                    id={i === 0 ? 'page-list-view' : undefined}
                    className="prose-ramen"
                    dangerouslySetInnerHTML={{ __html: chunk }}
                  />
                </Fragment>
              ))
            )}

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

            {hasCards && partnerCity && (
              <PremiumPartnerBox citySlug={partnerCity.citySlug} stateSlug={partnerCity.stateSlug} cityLabel={partnerCity.label} />
            )}

            {hasCards && (
              <BlogScrollMapWrapper adList cards={enrichedCards} listHeading={post.listHeading} />
            )}

            {!hasCards && post.listHeading && (
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink mt-10 mb-6">
                {post.listHeading}
              </h2>
            )}

            {post.outroContent && (
              <div
                className="prose-ramen mt-10"
                dangerouslySetInnerHTML={{ __html: splitLongParagraphs(post.outroContent) }}
              />
            )}

            {/* Affiliate picks on at-home posts only (cooking, recipes, gear),
                where bowls and chopsticks are a natural fit. */}
            {AT_HOME_CATEGORIES.has(post.category) && (
              <div className="mt-10">
                <ProductsCarousel variant="inline" />
              </div>
            )}
          </article>

          <div className="mt-16 pt-8 border-t border-line/8">
            <p className="text-ink-soft text-sm mb-4">Looking for great ramen near you?</p>
            <Link
              href="/cities"
              className="inline-flex items-center gap-2 px-6 py-3 rounded-none bg-brand text-white font-medium text-sm hover:bg-brand-hi transition-colors"
            >
              Browse Ramen Restaurants →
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
