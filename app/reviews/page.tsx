import type { Metadata } from 'next'
import Link from 'next/link'
import { QrCode, Star, Printer, TrendingUp } from 'lucide-react'
import Navbar from '@/components/navbar'
import Footer from '@/components/footer'
import AdLayout from '@/components/ads/ad-layout'
import ShopRamenIntent from '@/components/shop-ramen-intent'
import RestaurantImage from '@/components/restaurant-image'
import { pickStockPhoto } from '@/lib/stock-photos'
import { getReviewSlug, getReviewRestaurants } from '@/lib/reviews'
import ReviewsHubSearch, { type ReviewListing } from './reviews-hub-search'
import { isRetiredPage } from '@/lib/retired-pages'

const FAQS = [
  {
    q: 'How are these ramen restaurant ratings put together?',
    a: 'Each page shows the restaurant\'s public Google star rating and review count, plus the hours, address, and amenities stored in this directory. RamenNearYou does not write diner quotes or score taste, noodles, or broth on the restaurant\'s behalf. Use the link on each page to read the original Google reviews.',
  },
  {
    q: 'Why should I check the rating before picking a ramen spot?',
    a: 'A star average is one signal, not a review from this site. Compare the rating with the number of reviews, the posted hours, and the price range on the listing, then open Google if you want the words diners actually wrote.',
  },
  {
    q: 'I own a ramen restaurant. How do I get more Google reviews?',
    a: 'The single biggest lever is making it effortless to leave one. Our Google Review Card kit gives every table a QR code that opens your restaurant\'s "Write a review" popup on Google in one scan — no searching, no typing your name. Restaurants that hand a card to every table after a good meal see far more reviews land than ones that just hope people remember to leave one later.',
  },
  {
    q: 'Does a higher review count actually help my restaurant?',
    a: 'Yes — on two fronts. More reviews build trust with diners comparing you to the restaurant next door, and Google itself favors listings with a steady stream of recent, genuine reviews in local search and Maps rankings. A restaurant stuck at 40 reviews for two years reads very differently than one racking up new ones every week.',
  },
  {
    q: 'What is the easiest way to ask happy customers for a review?',
    a: 'Ask at the moment they are happiest — right as they are finishing the bowl, not days later in a text they will forget. A QR review card at the table or register removes every bit of friction: they scan, tap a star rating, and they are already on Google\'s review page. That single-scan simplicity is why review cards convert so much better than a verbal ask alone.',
  },
]

const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: FAQS.map(({ q, a }) => ({
    '@type': 'Question',
    name: q,
    acceptedAnswer: { '@type': 'Answer', text: a },
  })),
}

export const metadata: Metadata = {
  title: 'Ramen Restaurant Reviews | Taste, Noodle Size, Bowl Size & More',
  description:
    'Public Google star ratings and review counts for ramen restaurants in this directory. Compare ratings before you visit or order. RamenNearYou does not publish diner quotes.',
  alternates: { canonical: 'https://www.ramennearyou.com/reviews' },
}

export default function ReviewsIndexPage() {
  const reviewRestaurants = getReviewRestaurants()

  // Every review page as a plain link — passed flat so the client can
  // filter by state and sort by rating/review count as well as search.
  const listings: ReviewListing[] = reviewRestaurants
    .filter((r) => !isRetiredPage(`/reviews/${getReviewSlug(r)}`))
    .map((r) => ({
      href: `/reviews/${getReviewSlug(r)}`,
      name: r.name,
      city: r.city,
      stateCode: r.stateCode,
      rating: r.rating ?? null,
      reviewCount: r.reviewCount ?? 0,
    }))
    .sort((a, b) => a.name.toLowerCase().localeCompare(b.name.toLowerCase()))

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <Navbar />
      <main className="min-h-screen bg-sunken pt-24 pb-20 px-4 sm:px-6">
        <AdLayout className="max-w-2xl lg:max-w-ad-page-2xl mx-auto">
          <div className="relative w-full h-40 sm:h-48 rounded-2xl overflow-hidden mb-6">
            <RestaurantImage src={pickStockPhoto('reviews-hub')} alt="A bowl of ramen" fill className="object-cover" sizes="672px" priority />
          </div>
          <h1 className="font-serif text-3xl font-bold text-ink mb-2">Ramen Restaurant Ratings</h1>

          <p className="text-ink-soft text-sm mb-6">
            Public Google ratings for {reviewRestaurants.length.toLocaleString()} ramen restaurants in this directory.
            These pages do not include diner quotes written by RamenNearYou. Open a restaurant to see the star count, then read the original reviews on Google.
          </p>

          <ReviewsHubSearch listings={listings} total={reviewRestaurants.length} />

          <ShopRamenIntent />

          {/* SEO content + owner CTA */}
          <div className="mt-16 pt-12 border-t border-line/8">
            <h2 className="font-serif text-2xl font-bold text-ink mb-4">
              How to read a rating on this site
            </h2>
            <p className="text-ink-soft text-sm leading-relaxed mb-4">
              A star average is the public Google score stored with the listing, along with how many reviews
              that score is based on. Two restaurants can share a 4.6 and still be different places. This
              directory does not turn that number into a tasting note. Use the hours, price range, and amenity
              flags on the listing, then open Google when you want the words people actually wrote.
            </p>
            <p className="text-ink-soft text-sm leading-relaxed mb-10">
              Recent reviews matter more than an old average. Google&apos;s own review page, linked from each
              listing, is where those comments live. RamenNearYou does not copy them onto these pages.
            </p>

            <h2 className="font-serif text-2xl font-bold text-ink mb-4">
              Own a Ramen Restaurant? Your Reviews Are Costing You Customers
            </h2>
            <p className="text-ink-soft text-sm leading-relaxed mb-4">
              Every one of the {reviewRestaurants.length.toLocaleString()} restaurants listed on this page is
              being judged, right now, by diners scrolling past on a rating and a review count before they ever
              walk through the door. A restaurant stuck at 40 reviews from three years ago reads as an unknown —
              or worse, forgotten — next to a competitor racking up new five-star reviews every week. Review
              count and recency are themselves a signal, both to diners comparing you to the restaurant next
              door and to Google's own local search and Maps rankings.
            </p>
            <p className="text-ink-soft text-sm leading-relaxed mb-6">
              The problem is rarely food quality — it is that almost nobody thinks to leave a review by the time
              they get to their car. Asking verbally works occasionally, but it depends on staff remembering to
              ask and customers remembering to follow through later. The fix is removing every bit of friction
              between "that was a great bowl" and an actual five-star review landing on your listing.
            </p>

            <div className="bg-surface rounded-2xl border border-brand/20 p-6 sm:p-8 mb-10">
              <div className="grid sm:grid-cols-3 gap-5 mb-6">
                <div className="flex items-start gap-2.5">
                  <QrCode className="w-5 h-5 text-brand-ink shrink-0 mt-0.5" />
                  <p className="text-sm text-ink"><strong>One scan.</strong> Opens your Google review popup directly — no searching, no typing your name.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <Printer className="w-5 h-5 text-brand-ink shrink-0 mt-0.5" />
                  <p className="text-sm text-ink"><strong>Print-ready kit.</strong> Table tents, counter cards, and stickers — ready for every table and the register.</p>
                </div>
                <div className="flex items-start gap-2.5">
                  <TrendingUp className="w-5 h-5 text-brand-ink shrink-0 mt-0.5" />
                  <p className="text-sm text-ink"><strong>Scan tracking.</strong> We track every scan, so you can see the QR working without reprinting a thing.</p>
                </div>
              </div>
              <a
                href="mailto:hello@ramennearyou.com?subject=Google%20Review%20Cards"
                className="flex w-full sm:w-auto sm:inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-none bg-brand hover:bg-brand-hi text-white text-sm font-bold transition-colors"
              >
                <Star className="w-4 h-4" /> Get Your Google Review Cards
              </a>
            </div>

            <h2 className="font-serif text-xl font-bold text-ink mb-5">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {FAQS.map(({ q, a }) => (
                <details key={q} className="group border border-line/8 rounded-xl overflow-hidden bg-surface">
                  <summary className="flex items-center justify-between gap-3 px-4 py-3.5 cursor-pointer font-semibold text-sm text-ink list-none">
                    {q}
                    <span className="text-brand-ink shrink-0 group-open:rotate-45 transition-transform">+</span>
                  </summary>
                  <p className="px-4 pb-4 text-sm text-ink-soft leading-relaxed">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </AdLayout>
      </main>
      <Footer />
    </>
  )
}
