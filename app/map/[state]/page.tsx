import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import AdLayout from '@/components/ads/ad-layout'
import AdUnit from '@/components/ads/ad-unit'
import Footer from '@/components/footer'
import GuidesBlock from '@/components/guides-block'
import StateMapExplorer from '@/components/map/state-map-explorer'
import SiteHeader from '@/components/site-header'
import { jsonLdString } from '@/lib/json-ld'
import {
  MAP_HUB_PATH,
  MAP_SITE_ORIGIN,
  getStateMapRecord,
  getStateMapRecords,
  neighboringMapStates,
  stateHubAnchor,
  stateMapCanonical,
  stateMapFaqs,
  stateMapH1,
  stateMapIntro,
  stateMapMetaDescription,
  stateMapPath,
  stateMapTitle,
} from '@/lib/map-pages'

export const dynamicParams = false

export function generateStaticParams() {
  return getStateMapRecords().map((record) => ({ state: record.slug }))
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ state: string }>
}): Promise<Metadata> {
  const { state } = await params
  const record = getStateMapRecord(state)
  if (!record) return {}
  const title = stateMapTitle(record.name)
  const description = stateMapMetaDescription(record)
  const url = stateMapCanonical(record.slug)
  return {
    title: { absolute: title },
    description,
    robots: { index: true, follow: true },
    alternates: { canonical: url },
    openGraph: { title, description, url, type: 'website' },
  }
}

export default async function StateMapPage({
  params,
}: {
  params: Promise<{ state: string }>
}) {
  const { state } = await params
  const record = getStateMapRecord(state)
  if (!record) notFound()

  const h1 = stateMapH1(record.name)
  const intro = stateMapIntro(record)
  const faqs = stateMapFaqs(record)
  const neighbors = neighboringMapStates(record.slug)
  const url = stateMapCanonical(record.slug)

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
      { '@type': 'ListItem', position: 2, name: 'Map', item: `${MAP_SITE_ORIGIN}${MAP_HUB_PATH}` },
      { '@type': 'ListItem', position: 3, name: record.name, item: url },
    ],
  }

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(faqSchema) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbs) }} />
      <SiteHeader />
      <main className="min-h-screen bg-surface overflow-x-clip">
        <AdLayout className="max-w-3xl lg:max-w-ad-page-2xl mx-auto px-4 sm:px-6 py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-soft mb-4 flex-wrap">
            <Link href="/" className="font-semibold text-brand-ink hover:underline">Home</Link>
            <span aria-hidden="true">/</span>
            <Link href={MAP_HUB_PATH} className="font-semibold text-brand-ink hover:underline">Map</Link>
            <span aria-hidden="true">/</span>
            <span>{record.name}</span>
          </nav>

          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink leading-tight">{h1}</h1>
          <div className="mt-4 space-y-3 text-ink-soft leading-relaxed">
            {intro.split('\n\n').map((paragraph) => (
              <p key={paragraph.slice(0, 48)}>{paragraph}</p>
            ))}
          </div>

          <div className="mt-6">
            <StateMapExplorer
              stateName={record.name}
              pins={record.pins}
              cities={record.cities}
              hoursAvailable={record.hoursCount > 0}
            />
          </div>

          <AdUnit placement="content" slotKey={`map-${record.slug}-after-map`} />

          <section className="mt-10" aria-labelledby="state-map-related-heading">
            <h2 id="state-map-related-heading" className="font-serif text-2xl font-bold text-ink">
              Related ramen maps
            </h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href={MAP_HUB_PATH} className="text-brand-ink hover:underline">Ramen restaurant map</Link>
              </li>
              <li>
                <Link href={stateHubAnchor(record.slug)} className="text-brand-ink hover:underline">
                  Top ramen restaurants in {record.name}
                </Link>
              </li>
              {neighbors.map((neighbor) => (
                <li key={neighbor.slug}>
                  <Link href={stateMapPath(neighbor.slug)} className="text-brand-ink hover:underline">
                    Map of Ramen Restaurants in {neighbor.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <GuidesBlock intro="Buying and cooking guides for ramen at home, linked from this state map." />
          <AdUnit placement="content" slotKey={`map-${record.slug}-before-faq`} />

          <section className="mt-10" aria-labelledby="state-map-faq-heading">
            <h2 id="state-map-faq-heading" className="font-serif text-2xl font-bold text-ink">
              {record.name} ramen map FAQ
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
