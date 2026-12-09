import Link from 'next/link'
import Navbar from '@/components/navbar'
import HomeNearbySection from '@/components/home-nearby-section'
import FeaturedListings from '@/components/featured-listings'
import ClaimedShowcase from '@/components/claimed-showcase'
import FilterShowcase from '@/components/filter-showcase'
import SearchMapShowcase from '@/components/searchmap-showcase'
import ServiceDirectory from '@/components/service-directory'
import CityStateDirectory from '@/components/city-state-directory'
import UgcGrid from '@/components/ugc-grid'
import HomepageAbout from '@/components/homepage-about'
import HomepageFAQ from '@/components/homepage-faq'
import FindCrossLinks from '@/components/find-cross-links'
import BrandListingLinks from '@/components/brand-listing-links'
import Footer from '@/components/footer'
import AdUnit from '@/components/ads/ad-unit'

const organizationSchema = {
  '@context': 'https://schema.org',
  '@type': 'Organization',
  name: 'RamenNearYou',
  url: 'https://www.ramennearyou.com',
  description: 'Find the best ramen restaurants near you. Browse by city, broth type, or restaurant name.',
  sameAs: [],
}

const websiteSchema = {
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'RamenNearYou',
  url: 'https://www.ramennearyou.com',
  potentialAction: {
    '@type': 'SearchAction',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: 'https://www.ramennearyou.com/search?q={search_term_string}',
    },
    'query-input': 'required name=search_term_string',
  },
}

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }} />
      <main className="min-h-screen bg-surface">
        <Navbar />
        {/* Map, then the feed of what's inside its radius. Everything below
            this — the SEO/editorial sections — comes after the feed, so the
            first thing a visitor gets is ramen near them, not marketing. */}
        <HomeNearbySection />

        <div className="relative z-10 bg-surface">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <AdUnit placement="content" />
          </div>
          {/* Journey content selector: in-content ads are auto-placed
              between these full-width sections. No ad sidebar on the home
              page: every section is a full-bleed band. */}
          <div id="page-list-view">
          <BrandListingLinks />
          <ClaimedShowcase />
          <FilterShowcase />
          <SearchMapShowcase />

          <UgcGrid />

          {/* Editorial image band */}
          <section className="bg-surface">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
              <div className="relative rounded-3xl overflow-hidden">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="https://cdn.savvytokyo.com/app/uploads/2021/05/iStock-1007793982.jpg"
                  alt="A steaming bowl of authentic Japanese ramen with chashu, egg, and scallions"
                  className="w-full h-[280px] sm:h-[400px] object-cover"
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/30 to-transparent flex items-center">
                  <div className="px-6 sm:px-12 max-w-lg">
                    <h2 className="font-serif text-3xl sm:text-4xl font-bold text-white mb-3 leading-tight">
                      Slurp your way to the perfect bowl
                    </h2>
                    <p className="text-white/85 text-sm sm:text-base mb-6 leading-relaxed">
                      From rich, porky tonkotsu to delicate shio, discover top-rated ramen near you — open now, close by, and exactly your style.
                    </p>
                    <Link
                      href="/find"
                      className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-brand text-white text-sm font-semibold hover:bg-brand-hi transition-colors"
                    >
                      Explore ramen near you →
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </section>

          <FeaturedListings />

          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <AdUnit placement="content" />
          </div>

          {/* Photo grid — every bowl tells a story */}
          <section className="bg-sunken py-12">
            <div className="max-w-7xl mx-auto px-4 sm:px-6">
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-ink mb-2">Every bowl tells a story</h2>
              <p className="text-ink-soft text-sm mb-8">Discover the ramen style that speaks to you.</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <Link href="/find/vegetarian-ramen" className="group relative rounded-2xl overflow-hidden block aspect-square">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://assets.bonappetit.com/photos/5e3c7a3c866b940008106763/1:1/w_1920,c_limit/HLY-Veggie-Ramen-16x9.jpg"
                    alt="Vibrant vegetarian ramen with soft-boiled egg, corn, and fresh vegetables"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <span className="text-white text-xs font-semibold uppercase tracking-widest opacity-75">Plant-Based</span>
                    <p className="text-white font-serif text-lg font-bold leading-tight">Vegetarian Ramen Near Me</p>
                  </div>
                </Link>

                <Link href="/find/tantanmen" className="group relative rounded-2xl overflow-hidden block aspect-square">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://56d3203e.delivery.rocketcdn.me/wp-content/uploads/2025/10/Tan-Tan-Tantanmen-Ramen-Recipe-6-scaled.jpg.webp"
                    alt="Creamy tantanmen ramen with sesame broth, ground pork, and chili oil"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <span className="text-white text-xs font-semibold uppercase tracking-widest opacity-75">Spicy & Nutty</span>
                    <p className="text-white font-serif text-lg font-bold leading-tight">Tantanmen Near Me</p>
                  </div>
                </Link>

                <Link href="/find/tonkotsu-ramen" className="group relative rounded-2xl overflow-hidden block aspect-square">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src="https://thewoodenskillet.com/wp-content/uploads/2021/04/pork-belly-ramen-recipe-8-640x640.jpg"
                    alt="Rich tonkotsu ramen topped with tender pork belly chashu and a soft-boiled egg"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-4">
                    <span className="text-white text-xs font-semibold uppercase tracking-widest opacity-75">Rich & Porky</span>
                    <p className="text-white font-serif text-lg font-bold leading-tight">Tonkotsu Ramen Near Me</p>
                  </div>
                </Link>
              </div>
            </div>
          </section>

          <ServiceDirectory />
          <CityStateDirectory />

          <HomepageAbout />

          <HomepageFAQ />

          <FindCrossLinks />
          </div>
          <Footer />
        </div>
      </main>
    </>
  )
}
