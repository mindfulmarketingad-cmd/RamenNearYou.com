import { notFound } from 'next/navigation'
import { getStates, getRestaurantsByState } from '@/lib/restaurants'
import { STATE_SLUG_TO_CODE } from '@/lib/state-lookups'
import {
  getSupplementCitiesByState,
  getSupplementOnlyStateSlugs,
  getSupplementStateName,
  getSupplementListings,
} from '@/lib/places-supplements'
import Navbar from '@/components/navbar'
import Footer from '@/components/footer'
import BrothStyleLinks from '@/components/broth-style-links'
import HomeMapHero from '@/components/home-map-hero'
import ErrorBoundary from '@/components/error-boundary'
import PseoListicle from '@/components/pseo-listicle'
import { restaurantsToListicleItems, placesToListicleItems } from '@/lib/listicle-items'
import { getFeaturedSlugSet } from '@/lib/paid-listings'
import { getAllVerifiedSlugs } from '@/lib/verified-listings'
import { getStateCtr, stateSpotlightLinks } from '@/lib/ctr-pages'
import { CtrGuide, CtrLinkBox } from '@/components/ctr-guide'

// Build-only: every valid page is in generateStaticParams, so anything else
// is a 404 rather than an on-demand render.
export const dynamicParams = false

export async function generateStaticParams() {
  const dbStates = getStates()
  const dbStateSlugs = new Set(dbStates.map(s => s.stateSlug))
  const supplementSlugs = getSupplementOnlyStateSlugs(dbStateSlugs)
  return [
    ...dbStates.map((s) => ({ city: s.stateSlug })),
    ...supplementSlugs.map((slug) => ({ city: slug })),
  ]
}

export async function generateMetadata({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params
  const stateSlug = city.toLowerCase()
  const ctr = getStateCtr(stateSlug)
  if (ctr) {
    return {
      title: { absolute: ctr.title },
      description: ctr.description,
      alternates: { canonical: `https://www.ramennearyou.com/${stateSlug}` },
      openGraph: {
        title: ctr.title,
        description: ctr.description,
        url: `https://www.ramennearyou.com/${stateSlug}`,
      },
    }
  }
  const allRestaurants = getRestaurantsByState(stateSlug)

  // Supplement-only state (no DB rows)
  if (!allRestaurants.length) {
    const supplementCities = getSupplementCitiesByState(stateSlug)
    if (!supplementCities.length) return {}
    const stateName = getSupplementStateName(stateSlug)
    const stateCode = STATE_SLUG_TO_CODE[stateSlug] ?? ''
    const total = supplementCities.reduce((s, c) => s + c.count, 0)
    return {
      title: `Best Ramen Restaurants in ${stateName} (${stateCode}) — Full Directory`,
      description: `Find the best ramen restaurants in ${stateName}. Browse ${total} top-rated spots across ${supplementCities.length} cities in ${stateCode}.`,
      alternates: { canonical: `https://www.ramennearyou.com/${stateSlug}` },
      openGraph: {
        title: `Best Ramen Restaurants in ${stateName} (${stateCode})`,
        description: `Find the best ramen restaurants in ${stateName} — ${total} locations across ${supplementCities.length} cities.`,
        url: `https://www.ramennearyou.com/${stateSlug}`,
      },
    }
  }

  const { state, stateCode } = allRestaurants[0]
  const cityCount = new Set(allRestaurants.map(r => r.citySlug)).size

  return {
    title: `Best Ramen Restaurants in ${state} (${stateCode}) — Full Directory`,
    description: `Find the best ramen restaurants in ${state}. Browse ${allRestaurants.length} top-rated spots across ${cityCount} cities in ${stateCode}.`,
    alternates: {
      canonical: `https://www.ramennearyou.com/${stateSlug}`,
    },
    openGraph: {
      title: `Best Ramen Restaurants in ${state} (${stateCode})`,
      description: `Find the best ramen restaurants in ${state} — ${allRestaurants.length} locations across ${cityCount} cities.`,
      url: `https://www.ramennearyou.com/${stateSlug}`,
    },
  }
}

export default async function StatePage({ params }: { params: Promise<{ city: string }> }) {
  const { city } = await params
  const stateSlug = city.toLowerCase()
  const ctr = getStateCtr(stateSlug)
  const spotlight = stateSpotlightLinks(stateSlug)
  const allRestaurants = getRestaurantsByState(stateSlug)

  // Supplement-only state (no DB rows) — build page from Places supplement data
  if (!allRestaurants.length) {
    const supplementCities = getSupplementCitiesByState(stateSlug).filter(c => c.count >= 2).sort((a, b) => a.city.localeCompare(b.city))
    if (!supplementCities.length) notFound()

    const stateName = getSupplementStateName(stateSlug)
    const stateCode = STATE_SLUG_TO_CODE[stateSlug] ?? ''
    const total = supplementCities.reduce((s, c) => s + c.count, 0)
    const pageUrl = `https://www.ramennearyou.com/${stateSlug}`

    const breadcrumbSchema = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.ramennearyou.com' },
        { '@type': 'ListItem', position: 2, name: `Best Ramen Restaurants in ${stateName}`, item: pageUrl },
      ],
    }

    // No DB rows for this state — pull every Google Places supplement listing
    // across its cities so the listicle is individual restaurants, same as
    // the DB-backed branch below, not just a city index.
    const allPlaces = supplementCities.flatMap(c => getSupplementListings(c.citySlug, stateCode))
    const rankedPlaces = [...allPlaces].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0))
    const listicleItems = placesToListicleItems(rankedPlaces)

    const mapSlot = (
      <ErrorBoundary fallback={null}>
        <HomeMapHero
          mapOnly={false}
          regionBoundary={{ cityName: stateName, stateName, citySlug: '', stateSlug, isState: true }}
          pageTitle={ctr?.h1 ?? `Best Ramen Restaurants In ${stateName}`}
          pageDescription={ctr?.description ?? `Find ramen restaurants across ${stateName}. Enter your ZIP or use your location to sort by distance, then filter by broth type, price, and hours.`}
        />
      </ErrorBoundary>
    )

    return (
      <main className="min-h-screen bg-surface">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
        <Navbar />

        <PseoListicle
          breadcrumb={[
            { label: 'Ramen Near You', href: '/' },
            { label: 'Browse Cities & States', href: '/cities' },
            { label: stateName },
          ]}
          title={ctr ? ctr.h1 : `${total} Ramen Restaurants in ${stateName}`}
          subtitle={ctr
            ? `${total} ramen restaurants across ${supplementCities.length} cities, ranked by rating and review volume. Updated November 12, 2026.`
            : `Every ramen restaurant we track across ${stateName}, ranked by rating and review volume. Search by name or town, or switch to the map.`}
          items={listicleItems}
          noun="ramen restaurant"
          nounPlural="ramen restaurants"
          searchPlaceholder="Search by name or town..."
          filterLabel="Feature"
          primaryCtaLabel="View details"
          placementPin="state"
          mapSlot={mapSlot}
        />

        {ctr && (
          <div className="bg-surface">
            <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
              <CtrGuide copy={ctr} />
            </section>
          </div>
        )}
        {spotlight && <CtrLinkBox intro={spotlight.intro} links={spotlight.links} />}

        <BrothStyleLinks place={stateName} />
        <Footer />
      </main>
    )
  }

  const { state } = allRestaurants[0]
  const cityCount = new Set(allRestaurants.map(r => r.citySlug)).size

  // Rough center so the map doesn't flash a full-USA view before the state
  // boundary fetch resolves and fits the real outline.
  const withCoords = allRestaurants.filter(r => r.latitude && r.longitude)
  const initialCenter = withCoords.length
    ? {
        lat: withCoords.reduce((s, r) => s + (r.latitude ?? 0), 0) / withCoords.length,
        lng: withCoords.reduce((s, r) => s + (r.longitude ?? 0), 0) / withCoords.length,
      }
    : undefined

  const pageUrl = `https://www.ramennearyou.com/${stateSlug}`

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.ramennearyou.com' },
      { '@type': 'ListItem', position: 2, name: `Best Ramen Restaurants in ${state}`, item: pageUrl },
    ],
  }

  const ranked = [...allRestaurants].sort((a, b) => (b.rating ?? 0) - (a.rating ?? 0) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0))
  const verifiedSlugs = await getAllVerifiedSlugs()
  const listicleItems = restaurantsToListicleItems(ranked, { verifiedSlugs, featuredSlugs: getFeaturedSlugSet() })

  const mapSlot = (
    <ErrorBoundary fallback={null}>
      <HomeMapHero
        initialCenter={initialCenter}
        mapOnly={false}
        regionBoundary={{ cityName: state, stateName: state, citySlug: '', stateSlug, isState: true }}
        pageTitle={`Best Ramen Restaurants In ${state}`}
        pageDescription={`Find ramen restaurants across ${state}. Enter your ZIP or use your location to sort by distance, then filter by broth type, price, and hours.`}
      />
    </ErrorBoundary>
  )

  return (
    <main className="min-h-screen bg-surface">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }} />
      <Navbar />

      <PseoListicle
        breadcrumb={[
          { label: 'Ramen Near You', href: '/' },
          { label: 'Browse Cities & States', href: '/cities' },
          { label: state },
        ]}
        title={`${allRestaurants.length} Ramen Restaurants in ${state}`}
        subtitle={`Every ramen restaurant we track across ${state}'s ${cityCount} ${cityCount === 1 ? 'city' : 'cities'}, ranked by rating and review volume. Search by name or town, or switch to the map.`}
        items={listicleItems}
        noun="ramen restaurant"
        nounPlural="ramen restaurants"
        searchPlaceholder="Search by name or town..."
        filterLabel="Feature"
        primaryCtaLabel="View details"
        placementPin="state"
        mapSlot={mapSlot}
      />

      {spotlight && <CtrLinkBox intro={spotlight.intro} links={spotlight.links} />}

      <section className="bg-surface">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
          <h2 className="font-serif text-2xl font-bold text-ink mb-3">
            What this {state} directory includes
          </h2>
          <p className="text-ink-soft text-sm leading-relaxed mb-4">
            RamenNearYou tracks {allRestaurants.length.toLocaleString()} ramen {allRestaurants.length === 1 ? 'listing' : 'listings'} in {state}, across {cityCount} {cityCount === 1 ? 'city' : 'cities'}.
            {ranked[0] ? ` The highest public Google rating on file is ${ranked[0].name} in ${ranked[0].city}${ranked[0].rating != null ? ` at ${ranked[0].rating.toFixed(1)} stars` : ''}${ranked[0].reviewCount ? ` from ${ranked[0].reviewCount.toLocaleString()} reviews` : ''}.` : ''}
            {' '}Those stars are Google&apos;s. This page does not add diner quotes. Open a city for hours, addresses, and the same rating.
          </p>
          <p className="text-ink-soft text-sm leading-relaxed">
            To report a closed shop or a wrong address, email{' '}
            <a href="mailto:hello@ramennearyououtreach.com" className="text-brand-ink hover:underline">hello@ramennearyououtreach.com</a>.
          </p>
        </div>
      </section>

      <BrothStyleLinks place={state} />
      <Footer />
    </main>
  )
}
