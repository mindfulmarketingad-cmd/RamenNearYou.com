import type { Metadata } from 'next'
import Link from 'next/link'
import AdLayout from '@/components/ads/ad-layout'
import AdUnit from '@/components/ads/ad-unit'
import Footer from '@/components/footer'
import GuidesBlock from '@/components/guides-block'
import MapFrame from '@/components/map/map-frame'
import SiteHeader from '@/components/site-header'
import { jsonLdString } from '@/lib/json-ld'
import {
  MAP_HUB_H1,
  MAP_HUB_PATH,
  MAP_HUB_TITLE,
  MAP_SITE_ORIGIN,
  getStateMapRecords,
  hubFaqs,
  hubIntro,
  hubMetaDescription,
  stateMapPath,
} from '@/lib/map-pages'

const CANONICAL = `${MAP_SITE_ORIGIN}${MAP_HUB_PATH}`

export const metadata: Metadata = {
  title: { absolute: MAP_HUB_TITLE },
  description: hubMetaDescription(),
  robots: { index: true, follow: true },
  alternates: { canonical: CANONICAL },
  openGraph: {
    title: MAP_HUB_TITLE,
    description: hubMetaDescription(),
    url: CANONICAL,
    type: 'website',
  },
}

export default function MapHubPage() {
  const records = getStateMapRecords()
  const faqs = hubFaqs()
  const intro = hubIntro()
  const hubMarkers = records
    .filter((record) => record.centroid)
    .map((record) => ({
      name: record.name,
      href: stateMapPath(record.slug),
      lat: record.centroid!.lat,
      lng: record.centroid!.lng,
      count: record.listings.length,
    }))

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: { '@type': 'Answer', text: item.a },
    })),
  }
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: MAP_SITE_ORIGIN },
      { '@type': 'ListItem', position: 2, name: 'Map', item: CANONICAL },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbs) }} />
      <SiteHeader />
      <main className="min-h-screen bg-surface overflow-x-clip">
        <AdLayout className="max-w-3xl lg:max-w-ad-page-2xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-soft mb-4">
            <Link href="/" className="font-semibold text-brand-ink hover:underline">Home</Link>
            <span aria-hidden="true">/</span>
            <span>Map</span>
          </nav>
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink leading-tight">{MAP_HUB_H1}</h1>
          <p className="mt-4 text-ink-soft leading-relaxed">{intro}</p>
          <div className="mt-6">
            <MapFrame hubMarkers={hubMarkers} ariaLabel="United States ramen restaurant map by state" />
          </div>
          <AdUnit placement="content" slotKey="map-hub-after-map" />
          <section className="mt-10" aria-labelledby="map-states-heading">
            <h2 id="map-states-heading" className="font-serif text-2xl font-bold text-ink">
              Ramen maps by state
            </h2>
            <p className="mt-2 text-sm text-ink-soft">
              Each state below has live listing pages. Open a map to see pins, city filters, and restaurant links.
            </p>
            <ul className="mt-4 grid gap-2 sm:grid-cols-2">
              {records.map((record) => (
                <li key={record.slug}>
                  <Link
                    href={stateMapPath(record.slug)}
                    className="flex items-center justify-between gap-3 rounded-xl border border-line/10 bg-white px-3 py-2.5 text-sm hover:border-brand/40"
                  >
                    <span className="font-semibold text-ink">{record.name}</span>
                    <span className="text-ink-soft">{record.listings.length}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
          <GuidesBlock intro="Home cooking and buying guides if you want bowls, spoons, or instant ramen after you pick a shop." />
          <AdUnit placement="content" slotKey="map-hub-before-faq" />
          <section className="mt-10" aria-labelledby="map-hub-faq-heading">
            <h2 id="map-hub-faq-heading" className="font-serif text-2xl font-bold text-ink">
              Ramen restaurant map FAQ
            </h2>
            <div className="mt-4 divide-y divide-line/10 border-y border-line/10">
              {faqs.map((item, index) => (
                <details key={item.q} className="group py-4" open={index < 2}>
                  <summary className="cursor-pointer font-medium text-ink list-none flex justify-between gap-4">
                    <h3 className="font-medium text-ink text-base">{item.q}</h3>
                    <span className="text-ink-faint group-open:rotate-45 transition-transform" aria-hidden="true">+</span>
                  </summary>
                  <p className="mt-2 text-sm text-ink-soft leading-relaxed">{item.a}</p>
                </details>
              ))}
            </div>
          </section>
        </AdLayout>
        <Footer />
      </main>
    </>
  )
}
