import Navbar from '@/components/navbar'
import GoogleHome from '@/components/google-home'
import CityStateDirectory from '@/components/city-state-directory'
import HomepageAbout from '@/components/homepage-about'
import HomepageFAQ from '@/components/homepage-faq'
import FindCrossLinks from '@/components/find-cross-links'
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
        {/* Google-style first screen (same layout as GolfSimulatorsNearMe.com):
            one search box, two buttons, near-me chips, ramen near you. */}
        <div className="pt-16">
          <GoogleHome />
        </div>

        {/* Below the first screen: the city/state directory, about and FAQ
            text the homepage has always carried, so its internal links and
            ranking content stay on the page. */}
        <div id="page-list-view" className="relative z-10 bg-surface">
          <div className="max-w-4xl mx-auto px-4 sm:px-6">
            <AdUnit placement="content" />
          </div>
          <CityStateDirectory />
          <HomepageAbout />
          <HomepageFAQ />
          <FindCrossLinks />
          <Footer />
        </div>
      </main>
    </>
  )
}
