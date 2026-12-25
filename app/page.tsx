import type { Metadata } from 'next'
import AdUnit from '@/components/ads/ad-unit'
import Finder from '@/components/finder'
import Footer from '@/components/footer'
import SiteHeader from '@/components/site-header'
import StateTopRamen from '@/components/state-top-ramen'
import { buildFinderIndex, curateHome } from '@/lib/finder-index'
import { getSiteStats } from '@/lib/restaurants'

const CANONICAL = 'https://www.ramennearyou.com'

export const metadata: Metadata = {
  title: { absolute: 'Find Ramen Near Me' },
  description:
    'Find Ramen Near Me by city, ZIP code, or your location. The closest shops come first, with rating, hours, and directions.',
  robots: { index: true, follow: true },
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: 'Find Ramen Near Me',
    description: 'Find Ramen Near Me by city, ZIP code, or your location. The closest shops come first, with rating, hours, and directions.',
    url: CANONICAL,
    type: 'website',
  },
}

const faqs = [
  {
    q: 'How do I find ramen near me?',
    a: 'Tap Find Ramen and the closest ramen shops appear first, with the distance in miles on every card. I’m Feeling Lucky picks one nearby shop at random. If location is blocked or unavailable, a ZIP code or city box appears so you can still search.',
  },
  {
    q: 'Does Find Ramen store where I am?',
    a: 'No. The browser calculates distance on your device. Coordinates are not sent to RamenNearYou and are not saved on our servers.',
  },
  {
    q: 'Where do ratings, photos, and hours come from?',
    a: 'Listings are scraped public business information, including Google ratings, review counts, photos, and posted hours. Hours change, so confirm with the restaurant before you go.',
  },
  {
    q: 'Why is there only one search page?',
    a: 'City, state, and individual restaurant URLs now redirect to this homepage. Nearby results open on a separate results page. The details you need — rating, address, hours, directions, website, and phone — are on the result itself.',
  },
  {
    q: 'How do I fix a wrong listing?',
    a: 'Email hello@ramennearyououtreach.com or use the contact page. Include the restaurant name, city, and what should change.',
  },
]

export default function HomePage() {
  const spots = buildFinderIndex()
  const initial = curateHome(spots)
  const stats = getSiteStats()

  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'RamenNearYou',
    url: CANONICAL,
    potentialAction: {
      '@type': 'SearchAction',
      target: { '@type': 'EntryPoint', urlTemplate: 'https://www.ramennearyou.com/nearme?q={search_term_string}' },
      'query-input': 'required name=search_term_string',
    },
  }
  const app = {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'RamenNearYou',
    url: CANONICAL,
    applicationCategory: 'LifestyleApplication',
    operatingSystem: 'Web',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    description: 'Find Ramen Near Me by city, ZIP code, or your location.',
  }
  const faq = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(website) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(app) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faq) }} />
      <SiteHeader />
      <main className="bg-surface min-h-screen overflow-x-clip">
        <Finder total={spots.length} />
        <StateTopRamen />
        <section className="max-w-3xl mx-auto px-4 pt-4 pb-8" aria-label="Popular ramen">
          <h2 className="font-serif text-2xl font-bold text-ink">Popular bowls</h2>
          <p className="mt-2 text-sm text-ink-soft">A few highly rated shops from the directory. Use your location above to sort the full list by distance.</p>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {initial.slice(0, 6).map((place) => (
              <li key={`${place.n}-${place.c}-${place.s}`} className="rounded-2xl border border-line/10 bg-white p-3 flex gap-3 min-w-0">
                {place.ph ? (
                  <img src={place.ph} alt="" width={72} height={72} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="w-[72px] h-[72px] rounded-xl object-cover bg-sunken shrink-0" />
                ) : (
                  <div className="w-[72px] h-[72px] rounded-xl bg-sunken shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="font-semibold text-ink leading-snug">{place.n}</p>
                  <p className="text-sm text-ink-soft mt-1">{place.c}, {place.s}</p>
                  {place.r != null && <p className="text-sm text-ink mt-1">{place.r.toFixed(1)} · {place.rc.toLocaleString()} reviews</p>}
                </div>
              </li>
            ))}
          </ul>
        </section>
        <div className="max-w-3xl mx-auto px-4">
          <AdUnit placement="content" />
        </div>
        <section className="max-w-3xl mx-auto px-4 py-12 border-t border-line/10">
          <h2 className="font-serif text-2xl font-bold text-ink">How the finder works</h2>
          <p className="mt-3 text-ink-soft leading-relaxed">
            RamenNearYou lists {stats.restaurants.toLocaleString()} ramen restaurants in {stats.cities.toLocaleString()} cities
            and {stats.states} states. Find Ramen opens a nearby results page. A shared link can include your words
            (<span className="whitespace-nowrap">?q=</span>), and the canonical address of the site is always this homepage.
          </p>
          <ol className="mt-6 grid gap-4 sm:grid-cols-3">
            {[
              ['1', 'Locate', 'Tap Find Ramen or I’m Feeling Lucky. If location is blocked, enter a ZIP code or city.'],
              ['2', 'Filter', 'Narrow that nearby list by style, hours, or rating. The closest match stays first.'],
              ['3', 'Go', 'Directions, the restaurant website, or a phone call. Open a card for the full hours.'],
            ].map(([n, title, body]) => (
              <li key={n} className="rounded-2xl bg-white border border-line/10 p-4">
                <p className="text-brand-ink text-xs font-semibold">{n}</p>
                <h3 className="mt-1 font-semibold text-ink">{title}</h3>
                <p className="mt-1 text-sm text-ink-soft leading-relaxed">{body}</p>
              </li>
            ))}
          </ol>
        </section>
        <section id="faq" className="max-w-3xl mx-auto px-4 pb-16">
          <h2 className="font-serif text-2xl font-bold text-ink">Questions</h2>
          <div className="mt-4 divide-y divide-line/10 border-y border-line/10">
            {faqs.map((item) => (
              <details key={item.q} className="group py-4">
                <summary className="cursor-pointer font-medium text-ink list-none flex justify-between gap-4">
                  {item.q}
                  <span className="text-ink-faint group-open:rotate-45 transition-transform" aria-hidden="true">+</span>
                </summary>
                <p className="mt-2 text-sm text-ink-soft leading-relaxed">{item.a}</p>
              </details>
            ))}
          </div>
        </section>
        <Footer />
      </main>
    </>
  )
}
