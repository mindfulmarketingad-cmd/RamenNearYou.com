import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import Navbar from '@/components/navbar'
import Footer from '@/components/footer'
import FindCrossLinks from '@/components/find-cross-links'
import HomeMapHero from '@/components/home-map-hero'
import ErrorBoundary from '@/components/error-boundary'
import UgcFeature from '@/components/ugc-feature'
import PseoListicle from '@/components/pseo-listicle'
import { restaurantsToListicleItems, placesToListicleItems } from '@/lib/listicle-items'
import { getFeaturedSlugSet } from '@/lib/paid-listings'
import { getAllVerifiedSlugs } from '@/lib/verified-listings'
import type { Restaurant } from '@/lib/restaurants'
import type { SupplementListing } from '@/lib/places-supplements'
import { CAPITAL_BY_PARAM } from '@/lib/capital-cities'
import { getCities, getRestaurantsByCity } from '@/lib/restaurants'
import { compareForRamen } from '@/lib/ramen-relevance'
import { getSupplementListings, getSupplementCitiesByState } from '@/lib/places-supplements'
import { STATE_CODE_TO_SLUG, STATE_CODE_TO_NAME } from '@/lib/state-lookups'
import { MAJOR_CITIES_PARAMS } from '@/lib/major-cities-list'
import { getFindCityParams, resolveFindCity } from '@/lib/find-city'
import { matchModifier, FIND_MODIFIERS } from '@/lib/find-modifiers'
import { restaurantMatchesModifier } from '@/lib/modifier-match'
import ModifierCityFindPage from '@/components/modifier-city-find-page'
import { matchNeighborhood, getNeighborhoodParams, getNeighborhoodRestaurants, neighborhoodStateName, getNeighborhoodsForCity, neighborhoodParam } from '@/lib/neighborhoods'
import NeighborhoodFindPage from '@/components/neighborhood-find-page'
import { matchPhoCity, getPhoCityParams, getNearbyPhoCities, phoCityParam } from '@/lib/pho'
import PhoCityFindPage from '@/components/pho-city-find-page'
import { getCityFilterLinks, getMajorCity } from '@/lib/city-filter-pages'
import { getBlogPost } from '@/lib/blog-posts'
import { CITY_GUIDE_CONTENT_SOURCE } from '@/lib/city-guide-migration'
import { splitLongParagraphs } from '@/lib/split-paragraphs'
import { isThinFindPage, NOINDEX_ROBOTS } from '@/lib/thin-pages'
import { isRetiredPage, isLiveFindModifier, getLiveFindModifierParams, getLiveFindSmallCityParams } from '@/lib/retired-pages'
import { getFindModifierCtr, citySpotlightLinks } from '@/lib/ctr-pages'
import { CtrLinkBox } from '@/components/ctr-guide'
import { claimsUnverifiedVisit } from '@/lib/unverified-visit'

function parseParam(cityState: string): { citySlug: string; stateCode: string } | null {
  const lastHyphen = cityState.lastIndexOf('-')
  if (lastHyphen < 1) return null
  const stateCode = cityState.slice(lastHyphen + 1).toUpperCase()
  const citySlug = cityState.slice(0, lastHyphen)
  if (!STATE_CODE_TO_SLUG[stateCode]) return null
  return { citySlug, stateCode }
}

const MAJOR_SET = new Set(MAJOR_CITIES_PARAMS)

// Build-only: every page this route serves is in the list below, and
// dynamicParams = false makes anything else a plain 404 rather than an
// on-demand render. Before this, any URL shaped like /find/{x}-{st} rendered
// and was cached on first hit, so crawlers and junk links minted tens of
// thousands of cache entries.
//
// Which city, modifier, neighborhood and pho pages get built is decided by
// search traffic (lib/retired-pages.ts); proxy.ts redirects the rest.
export const dynamicParams = false

export async function generateStaticParams() {
  return [
    ...liveParams(getFindCityParams().map(p => p.cityState)),
    ...getLiveFindSmallCityParams().map(cityState => ({ cityState })),
    ...liveParams(getNeighborhoodParams()),
    ...liveParams(getPhoCityParams()),
    ...getLiveFindModifierParams().map(cityState => ({ cityState })),
  ]
}

function liveParams(params: string[]): Array<{ cityState: string }> {
  return params.filter(p => !isRetiredPage(`/find/${p}`)).map(cityState => ({ cityState }))
}

function clipMeta(text: string, max = 155): string {
  if (text.length <= max) return text
  const sliced = text.slice(0, max - 1)
  const trimmed = sliced.replace(/\s+\S*$/, '')
  return `${trimmed || sliced}…`
}

function titleWithCount(base: string, count: number): string {
  if (count <= 0) return base
  const next = `${base} (${count} Spot${count === 1 ? '' : 's'})`
  return next.length <= 60 ? next : base
}

/** Keep the document title inside ~60 characters once the brand suffix is added. */
function serpTitle(title: string): string | { absolute: string } {
  return title.length > 42 ? { absolute: title } : title
}

function searchPhrase(metaNoun: string): string {
  return metaNoun.startsWith('best ') ? `the ${metaNoun}` : metaNoun
}

export async function generateMetadata(
  { params }: { params: Promise<{ cityState: string }> }
): Promise<Metadata> {
  const { cityState } = await params

  // Pho city page (e.g. pho-restaurants-atlanta-ga)
  const phoCity = matchPhoCity(cityState)
  if (phoCity) {
    const count = phoCity.listings.length
    const title = `Pho Restaurants in ${phoCity.cityName} ${phoCity.stateCode}`
    const description = `There ${count === 1 ? 'is' : 'are'} ${count} pho ${count === 1 ? 'restaurant' : 'restaurants'} in ${phoCity.cityName} ${phoCity.stateName}`
    return {
      title,
      description,
      alternates: { canonical: `https://www.ramennearyou.com/find/${cityState}` },
    ...(isThinFindPage(cityState) ? { robots: NOINDEX_ROBOTS } : {}),
      openGraph: { title, description, url: `https://www.ramennearyou.com/find/${cityState}`, siteName: 'RamenNearYou', type: 'website' },
    }
  }

  // Neighborhood page (e.g. ramen-restaurants-midtown-ga)
  const hood = matchNeighborhood(cityState)
  if (hood) {
    const stateName = neighborhoodStateName(hood)
    const count = getNeighborhoodRestaurants(hood).length
    const title = `Ramen Restaurants in ${hood.name}`
    const description = `There are ${count} ramen restaurants in ${hood.name} ${stateName}`
    return {
      title,
      description,
      alternates: { canonical: `https://www.ramennearyou.com/find/${cityState}` },
    ...(isThinFindPage(cityState) ? { robots: NOINDEX_ROBOTS } : {}),
      openGraph: { title, description, url: `https://www.ramennearyou.com/find/${cityState}`, siteName: 'RamenNearYou', type: 'website' },
    }
  }

  // Modifier page (e.g. tonkotsu-ramen-in-dallas-tx)
  const mod = matchModifier(cityState)
  if (mod) {
    const city = resolveFindCity(mod.rest)
    if (!city || !city.known) return {}
    // Title and description overrides stay on the named URL. Every other
    // modifier page keeps the shared template.
    const ctr = getFindModifierCtr(cityState)
    const dbRestaurants = getRestaurantsByCity(city.citySlug, city.stateSlug).filter(r => restaurantMatchesModifier(r, mod.modifier.filter))
    const placesResults = dbRestaurants.length === 0 ? getSupplementListings(city.citySlug, city.stateCode) : []
    const ranked = [...(dbRestaurants.length > 0 ? dbRestaurants : placesResults)].sort(compareForRamen)
    const count = dbRestaurants.length > 0 ? dbRestaurants.length : placesResults.length
    const top = ranked[0]
    const phrase = searchPhrase(mod.modifier.metaNoun)
    const title = ctr?.title ?? titleWithCount(mod.modifier.title(city.cityName, city.stateCode), count)
    const description = ctr?.description ?? clipMeta(
      count > 0 && top?.name
        ? `${top.name}${top.rating ? ` (${Number(top.rating).toFixed(1)}★)` : ''} ranks first for ${phrase} in ${city.cityName}, ${city.stateCode}. Compare ${count} ${count === 1 ? 'spot' : 'spots'}, hours, and a map.`
        : `Find ${phrase} near you in ${city.cityName}, ${city.stateName}. Filter by location, price, and hours.`
    )
    return {
      title: ctr ? { absolute: title } : serpTitle(title),
      description,
      alternates: { canonical: `https://www.ramennearyou.com/find/${cityState}` },
    ...(isThinFindPage(cityState) ? { robots: NOINDEX_ROBOTS } : {}),
      openGraph: { title, description, url: `https://www.ramennearyou.com/find/${cityState}`, siteName: 'RamenNearYou', type: 'website' },
    }
  }

  const parsed = parseParam(cityState)
  if (!parsed) return {}

  const { citySlug, stateCode } = parsed
  const stateSlug = STATE_CODE_TO_SLUG[stateCode]
  const stateName = STATE_CODE_TO_NAME[stateCode] ?? stateCode
  const restaurants = getRestaurantsByCity(citySlug, stateSlug)
  const supplements = restaurants.length === 0 ? getSupplementListings(citySlug, stateCode) : []
  // Skip metadata for unrecognized cities (junk URLs 404 in the page body).
  const isKnown = restaurants.length > 0 || supplements.length > 0 || !!CAPITAL_BY_PARAM[cityState] || MAJOR_SET.has(cityState)
  if (!isKnown) return {}
  // Title-case the slug as a last resort so the title never shows a raw slug
  // (e.g. "quebec" → "Quebec", "maple-grove" → "Maple Grove").
  const citySlugTitle = citySlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  const cityName = restaurants[0]?.city ?? CAPITAL_BY_PARAM[cityState]?.city ?? supplements[0]?.city ?? citySlugTitle

  // Listing count drives the title. The wording matches the queries these
  // pages actually earn ("ramen near me", "best ramen near me") — the old
  // "Best Ramen Restaurants In {City}" title ranked in the top 10 and barely
  // got clicks.
  const count = restaurants.length + supplements.length
  const ranked = [...(restaurants.length > 0 ? restaurants : supplements)].sort(compareForRamen)
  const top = ranked[0]
  const title = titleWithCount(`Best Ramen Near Me in ${cityName}, ${stateCode}`, count)
  const description = clipMeta(
    count > 0 && top?.name
      ? `${top.name}${top.rating ? ` (${Number(top.rating).toFixed(1)}★)` : ''} leads ${count} ramen ${count === 1 ? 'spot' : 'spots'} in ${cityName}, ${stateCode}. Ratings, hours, and a map for the best ramen near you.`
      : count > 0
        ? `Compare ${count} ramen ${count === 1 ? 'restaurant' : 'restaurants'} in ${cityName}, ${stateCode} — ratings, hours, and a map. Filter tonkotsu, miso, shoyu, spicy, and open-now bowls near you.`
        : `Find ramen near you in ${cityName}, ${stateCode}. Browse spots with ratings, hours, and directions.`
  )

  return {
    title: serpTitle(title),
    description,
    alternates: { canonical: `https://www.ramennearyou.com/find/${cityState}` },
    ...(isThinFindPage(cityState) ? { robots: NOINDEX_ROBOTS } : {}),
    openGraph: {
      title,
      description,
      url: `https://www.ramennearyou.com/find/${cityState}`,
      siteName: 'RamenNearYou',
      type: 'website',
    },
  }
}

export default async function CityFindPage(
  { params }: { params: Promise<{ cityState: string }> }
) {
  const { cityState } = await params

  // Pho city page (e.g. pho-restaurants-atlanta-ga) — rendered by the shared
  // PhoCityFindPage. Lives in this catch-all for the same reason as the
  // modifier and neighborhood pages below: Next does not support partial
  // dynamic route segments.
  const phoCity = matchPhoCity(cityState)
  if (phoCity) {
    const nearby = getNearbyPhoCities(phoCity.citySlug, phoCity.stateCode)
    return <PhoCityFindPage city={phoCity} nearbyCities={nearby} />
  }

  // Neighborhood page (e.g. ramen-restaurants-midtown-ga) — rendered by the
  // shared NeighborhoodFindPage. Lives in this catch-all for the same reason
  // as the modifier pages below: Next does not support partial dynamic
  // route segments.
  const hood = matchNeighborhood(cityState)
  if (hood) return <NeighborhoodFindPage hood={hood} />

  // Modifier page (e.g. tonkotsu-ramen-in-dallas-tx) — rendered by the shared
  // ModifierCityFindPage. Lives in this catch-all because Next does not support
  // partial dynamic route segments.
  const mod = matchModifier(cityState)
  if (mod) {
    const city = resolveFindCity(mod.rest)
    if (!city || !city.known || !isLiveFindModifier(cityState)) notFound()
    return <ModifierCityFindPage modifier={mod.modifier} city={city} cityState={cityState} />
  }

  const parsed = parseParam(cityState)
  if (!parsed) notFound()

  // Preserved editorial content from a migrated /blog/ "Best Ramen in X" post,
  // if this city has one — spliced into the page rather than lost.
  const cityGuideSlug = CITY_GUIDE_CONTENT_SOURCE[cityState]
  const cityGuidePost = cityGuideSlug ? getBlogPost(cityGuideSlug) : undefined

  const { citySlug, stateCode } = parsed!
  const stateSlug = STATE_CODE_TO_SLUG[stateCode]
  const stateName = STATE_CODE_TO_NAME[stateCode] ?? stateCode

  const dbRestaurants = getRestaurantsByCity(citySlug, stateSlug)
  const placesResults = dbRestaurants.length === 0 ? getSupplementListings(citySlug, stateCode) : []

  // Guard: 404 unrecognized "{junk}-{state}" URLs (e.g. japanese-ramen-near-va)
  // instead of rendering an empty city page. A city is real if it has DB or
  // supplement listings, or is a known capital or major city.
  const capital = CAPITAL_BY_PARAM[cityState]
  if (dbRestaurants.length === 0 && placesResults.length === 0 && !capital && !MAJOR_SET.has(cityState)) {
    notFound()
  }

  // Title-case the citySlug as a fallback name ("green-river" → "Green River")
  const citySlugTitle = citySlug.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')
  const cityName = dbRestaurants[0]?.city ?? capital?.city ?? citySlugTitle

  // Map center: capital → DB restaurant → first supplement result → USA center
  const lat = capital?.lat ?? dbRestaurants.find(r => r.latitude)?.latitude ?? placesResults.find(r => r.latitude)?.latitude ?? 39.5
  const lng = capital?.lng ?? dbRestaurants.find(r => r.longitude)?.longitude ?? placesResults.find(r => r.longitude)?.longitude ?? -98.35

  const count = dbRestaurants.length + placesResults.length

  // Per-city facts so the editorial copy below is unique to each city rather
  // than boilerplate: the top-rated spot by name, and a price/known-for hint.
  const ranked = [...(dbRestaurants.length > 0 ? dbRestaurants : placesResults)]
    .sort(compareForRamen)
  const topSpot = ranked[0] as (typeof ranked[number] & { rating?: number | null; reviewCount?: number }) | undefined
  const topName = topSpot?.name ?? ''
  const topRating = topSpot?.rating ?? null
  const runnerUp = ranked[1]?.name ?? ''

  // Nearby ramen cities in the same state — used for keyword-rich internal links.
  const nearbyCitiesMap = new Map<string, { city: string; citySlug: string; stateCode: string }>()
  for (const c of getCities().filter(c => c.stateSlug === stateSlug && c.citySlug !== citySlug)) {
    nearbyCitiesMap.set(c.citySlug, { city: c.city, citySlug: c.citySlug, stateCode: c.stateCode })
  }
  for (const c of getSupplementCitiesByState(stateSlug).filter(c => c.citySlug !== citySlug)) {
    if (!nearbyCitiesMap.has(c.citySlug)) nearbyCitiesMap.set(c.citySlug, { city: c.city, citySlug: c.citySlug, stateCode: c.stateCode })
  }
  const nearbyCities = Array.from(nearbyCitiesMap.values()).slice(0, 12)

  // City-filter pages that exist for this city (major cities only) — e.g.
  // /{city}/{state}/tonkotsu-ramen — so they have a real inbound link.
  const majorCity = getMajorCity(citySlug, stateSlug)
  const filterLinks = majorCity ? getCityFilterLinks(citySlug, stateSlug).filter(l => !isRetiredPage(l.href)) : []
  const cityNeighborhoods = getNeighborhoodsForCity(citySlug, stateCode)
    .filter(n => !isRetiredPage(`/find/${neighborhoodParam(n)}`))
  // Real pho city page for this exact city+state, if we have one.
  const phoParam = phoCityParam(citySlug, stateCode)
  const cityPhoParam = getPhoCityParams().includes(phoParam) && !isRetiredPage(`/find/${phoParam}`) ? phoParam : null
  const brothFilterLinks = filterLinks.filter(l => l.group === 'broth')
  const dietFilterLinks = filterLinks.filter(l => l.group === 'diet')

  // The /find/{modifier}-in-{city}-{state} variants still built for this
  // city, linked from their base city page.
  const modifierLinks = FIND_MODIFIERS
    .filter(m => isLiveFindModifier(`${m.prefix}-${cityState}`))
    .map(m => ({
      href: `/find/${m.prefix}-${cityState}`,
      label: m.title(cityName, stateCode),
    }))

  // Single source of truth for the FAQ — rendered on the page and emitted as
  // FAQPage schema, so the structured data always matches the visible content.
  const faqs: { q: string; a: string }[] = [
    {
      q: `What is the best ramen restaurant in ${cityName}, ${stateCode}?`,
      a: topName
        ? `By the public Google rating stored here, ${topName} is the highest-rated ramen listing in ${cityName}${topRating ? ` at ${topRating.toFixed(1)} stars` : ''}${topSpot && 'reviewCount' in topSpot && topSpot.reviewCount ? ` from ${topSpot.reviewCount.toLocaleString()} reviews` : ''}. Open a couple of listings for hours and address, then sort the map by rating or distance.`
        : `Use the map above to find ramen restaurants near ${cityName}, ${stateCode}, sorted by rating and distance, then confirm hours on the listing.`,
    },
    {
      q: `How many ramen restaurants are in ${cityName}, ${stateCode}?`,
      a: count > 0
        ? `There ${count === 1 ? 'is' : 'are'} ${count} ramen ${count === 1 ? 'spot' : 'spots'} listed in ${cityName}, ${stateCode} on RamenNearYou — from quick counter shops to sit-down ramen bars. The map keeps the closest ones at the top once you set your location.`
        : `We are still building out ${cityName}, ${stateCode}, so the map pulls in the nearest ramen spots around it. Enter your ZIP to sort them by distance.`,
    },
    {
      q: `What types of ramen are available in ${cityName}?`,
      a: `You will typically find the classic broths in ${cityName} — tonkotsu, miso, shoyu, and shio — plus styles like tsukemen and spicy bowls at some shops. Use the filter bar above the map to narrow by broth type, price, and dietary preference like vegan or vegetarian.`,
    },
    {
      q: `Is there ramen open late or open now in ${cityName}?`,
      a: `Often, yes. Add the "Open Now" filter to see what is serving this minute in ${cityName}, or "Open Late" for spots going past 10 PM. Hours are checked against each restaurant's posted schedule, and a green "Open" badge confirms it.`,
    },
    {
      q: `How do I find ramen delivery near ${cityName}?`,
      a: `Add the "Delivers" filter above the map to show ${cityName} spots that offer delivery, then open a listing to order. For the freshest bowl, choose a place close to you or one that packs broth and noodles separately.`,
    },
  ]

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  }

  // Listicle is the default, SEO-crawlable view; the interactive map only
  // mounts (fetches, loads Leaflet) once a visitor actually taps "Map" —
  // see components/pseo-listicle.tsx's conditional render of mapSlot.
  const verifiedSlugs = dbRestaurants.length > 0 ? await getAllVerifiedSlugs() : undefined
  const listicleItems = dbRestaurants.length > 0
    ? restaurantsToListicleItems(ranked as Restaurant[], { verifiedSlugs, featuredSlugs: getFeaturedSlugSet() })
    : placesToListicleItems(ranked as SupplementListing[])

  const mapSlot = (
    <ErrorBoundary fallback={null}>
      <HomeMapHero
        initialCenter={{ lat, lng }}
        regionBoundary={{ cityName, stateName, citySlug, stateSlug }}
        pageTitle={`Best Ramen Near Me in ${cityName}, ${stateCode}`}
        pageDescription={`Find ramen restaurants in ${cityName}, ${stateName}. Enter your ZIP or use your location to sort by distance, then filter by broth type, price, and hours.`}
      />
    </ErrorBoundary>
  )

  const deliveryCount = dbRestaurants.filter(r => r.amenities?.delivery).length
  const veganCount = dbRestaurants.filter(r => r.amenities?.veganOptions).length
  const withHours = dbRestaurants.filter(r => r.hours && Object.keys(r.hours).length > 0).length
  const topReviewCount = topSpot && 'reviewCount' in topSpot ? topSpot.reviewCount ?? 0 : 0
  const showCityGuide = !!cityGuidePost && !claimsUnverifiedVisit(`${cityGuidePost.content} ${cityGuidePost.outroContent ?? ''}`, cityGuidePost.category)

  const spotlight = citySpotlightLinks(cityState)

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }} />
      <main className="min-h-screen bg-surface">
        <Navbar />

        <PseoListicle
          breadcrumb={[
            { label: 'Ramen Near You', href: '/' },
            { label: 'Browse Cities & States', href: '/cities' },
            { label: stateName, href: `/${stateSlug}` },
            { label: cityName },
          ]}
          title={count > 0 ? `Best Ramen Near Me in ${cityName}, ${stateCode} — ${count} ${count === 1 ? 'Spot' : 'Spots'}` : `Best Ramen Near Me in ${cityName}, ${stateCode}`}
          subtitle={
            count > 0
              ? `Every ramen restaurant we track in ${cityName}, ramen shops first, then ranked by rating and review volume. Search by name, filter by feature, or switch to the map. Always confirm hours before you go.`
              : `We don't have ramen listings for ${cityName} yet — switch to the map to find the nearest ramen restaurants.`
          }
          items={listicleItems}
          noun="ramen restaurant"
          nounPlural="ramen restaurants"
          searchPlaceholder="Search by name..."
          filterLabel="Feature"
          primaryCtaLabel="View details"
          guideCityLabel={`${cityName}, ${stateCode}`}
          guideCitySlug={`${citySlug}-${stateCode.toLowerCase()}`}
          placementPin="city"
          initialSort="best"
          sortOptions={[
            { value: 'best', label: 'Best match' },
            { value: 'rating', label: 'Top rated' },
            { value: 'reviews', label: 'Most reviewed' },
            { value: 'name', label: 'Name (A–Z)' },
          ]}
          mapSlot={mapSlot}
        />

        <div className="relative z-10 bg-surface">
          {spotlight && <CtrLinkBox intro={spotlight.intro} links={spotlight.links} />}
          <section className="max-w-3xl mx-auto px-4 sm:px-6 py-12">

            {/* Preserved editorial guide content, if this city has one */}
            {showCityGuide && cityGuidePost && (
              <div className="prose-ramen mb-10 pb-8 border-b border-line/8" dangerouslySetInnerHTML={{ __html: splitLongParagraphs(cityGuidePost.content) }} />
            )}

            <h2 className="font-serif text-xl font-bold text-ink mb-3">
              Ramen listings in {cityName}, {stateName}
            </h2>
            <p className="text-ink-soft text-sm leading-relaxed mb-4">
              {count > 0
                ? `This page lists ${count} ramen ${count === 1 ? 'restaurant' : 'restaurants'} RamenNearYou tracks in ${cityName}, ${stateCode}. Ramen shops are listed first, then noodle and Japanese spots, each ranked by public Google rating weighted by review count. Switch to the map or use “Show distance from me” to sort by where you are.`
                : `${cityName} does not have ramen listings in this directory yet. The map can still show the nearest restaurants around it.`}
              {withHours > 0 ? ` ${withHours} of these listings include posted hours.` : ''}
              {deliveryCount > 0 ? ` ${deliveryCount} ${deliveryCount === 1 ? 'is' : 'are'} flagged for delivery.` : ''}
              {veganCount > 0 ? ` ${veganCount} ${veganCount === 1 ? 'is' : 'are'} flagged for vegan options.` : ''}
            </p>
            {topName && (
              <p className="text-ink-soft text-sm leading-relaxed mb-4">
                By that public rating, {topName}
                {topRating ? ` is the highest-rated listing in ${cityName} at ${topRating.toFixed(1)} stars` : ` leads the ${cityName} list`}
                {topReviewCount ? ` from ${topReviewCount.toLocaleString()} Google reviews` : ''}
                {runnerUp ? `. ${runnerUp} is next` : ''}.
                Ratings are Google&apos;s. This page does not add a tasting note or a quote. Open the listing for the address and hours, and confirm both before you go.
              </p>
            )}
            <h3 className="text-ink font-semibold text-base mb-2 mt-6">How to use the {cityName} filters</h3>
            <p className="text-ink-soft text-sm leading-relaxed mb-4">
              The map filters use the fields on each listing. Broth filters match words in the restaurant&apos;s
              name or listing text, not a menu this site tasted. Start with{' '}
              <Link href="/find/tonkotsu-ramen" className="text-brand-ink hover:underline">tonkotsu</Link>,{' '}
              <Link href="/find/miso-ramen" className="text-brand-ink hover:underline">miso</Link>,{' '}
              <Link href="/find/shoyu-ramen" className="text-brand-ink hover:underline">shoyu</Link>, or{' '}
              <Link href="/find/shio-ramen" className="text-brand-ink hover:underline">shio</Link>, then add hours or price.
            </p>
            <h3 className="text-ink font-semibold text-base mb-2 mt-6">Hours, heat, and dietary flags</h3>
            <p className="text-ink-soft text-sm leading-relaxed mb-4">
              For {cityName}, the same map can show{' '}
              <Link href="/find/ramen-open-now" className="text-brand-ink hover:underline">ramen open now</Link>,{' '}
              <Link href="/find/ramen-open-late" className="text-brand-ink hover:underline">ramen open late</Link>,{' '}
              <Link href="/find/spicy-ramen" className="text-brand-ink hover:underline">spicy ramen</Link>,{' '}
              <Link href="/find/vegan-ramen" className="text-brand-ink hover:underline">vegan ramen</Link>, or{' '}
              <Link href="/find/top-rated-ramen" className="text-brand-ink hover:underline">top-rated ramen</Link>.
              “Open now” compares the clock to the hours on file. If hours are missing, the listing says so.
            </p>
            <p className="text-ink-soft text-sm leading-relaxed mb-8">
              More places: <Link href={`/${stateSlug}`} className="text-brand-ink hover:underline">ramen restaurants in {stateName}</Link> or{' '}
              <Link href="/cities" className="text-brand-ink hover:underline">every city and state</Link>.
              To correct a listing, email{' '}
              <a href="mailto:hello@ramennearyououtreach.com" className="text-brand-ink hover:underline">hello@ramennearyououtreach.com</a>.
            </p>

            {/* Nearby cities — keyword-rich internal links */}
            {nearbyCities.length > 0 && (
              <div className="mb-10">
                <h2 className="font-serif text-xl font-bold text-ink mb-3">
                  More Ramen Near {cityName} in {stateName}
                </h2>
                <p className="text-ink-soft text-sm leading-relaxed mb-4">
                  Browse ramen restaurants in other {stateName} cities near {cityName}:
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {nearbyCities.map(c => (
                    <Link
                      key={c.citySlug}
                      href={`/find/${c.citySlug}-${c.stateCode.toLowerCase()}`}
                      className="text-sm text-brand-ink hover:underline"
                    >
                      Ramen in {c.city}, {c.stateCode}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* City-filter pages (major cities only) — broth & diet type links */}
            {filterLinks.length > 0 && (
              <div className="mb-10">
                <h2 className="font-serif text-xl font-bold text-ink mb-3">
                  Ramen in {cityName} by Type &amp; Diet
                </h2>
                <p className="text-ink-soft text-sm leading-relaxed mb-4">
                  Narrow down what you&apos;re craving in {cityName} with these focused guides:
                </p>
                {brothFilterLinks.length > 0 && (
                  <div className="flex flex-wrap gap-x-4 gap-y-2 mb-3">
                    {brothFilterLinks.map(l => (
                      <Link key={l.href} href={l.href} className="text-sm text-brand-ink hover:underline">
                        {l.label} in {cityName}
                      </Link>
                    ))}
                  </div>
                )}
                {dietFilterLinks.length > 0 && (
                  <div className="flex flex-wrap gap-x-4 gap-y-2">
                    {dietFilterLinks.map(l => (
                      <Link key={l.href} href={l.href} className="text-sm text-brand-ink hover:underline">
                        {l.label} in {cityName}
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Curated neighborhood pages for this city */}
            {cityNeighborhoods.length > 0 && (
              <div className="mb-10">
                <h2 className="font-serif text-xl font-bold text-ink mb-3">
                  Ramen by Neighborhood in {cityName}
                </h2>
                <p className="text-ink-soft text-sm leading-relaxed mb-4">
                  Looking for something closer to a specific part of town? These neighborhood pages only show
                  restaurants actually near that area:
                </p>
                <div className="flex flex-wrap gap-x-4 gap-y-2">
                  {cityNeighborhoods.map(n => (
                    <Link
                      key={n.slug}
                      href={`/find/${neighborhoodParam(n)}`}
                      className="text-sm text-brand-ink hover:underline"
                    >
                      Ramen in {n.name}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Pho page for this city, if we track any pho restaurants here */}
            {cityPhoParam && (
              <div className="mb-10">
                <h2 className="font-serif text-xl font-bold text-ink mb-3">
                  Looking for Pho Instead?
                </h2>
                <p className="text-ink-soft text-sm leading-relaxed mb-4">
                  We also track pho restaurants in {cityName} on a separate map —{' '}
                  <Link href={`/find/${cityPhoParam}`} className="text-brand-ink hover:underline">
                    pho restaurants in {cityName}, {stateCode}
                  </Link>.
                </p>
              </div>
            )}

            {/* Modifier variants (open now, tonkotsu-in-city, etc.) for this city */}
            {modifierLinks.length > 0 && (
            <div className="mb-10">
              <h2 className="font-serif text-xl font-bold text-ink mb-3">
                More Ramen Searches in {cityName}
              </h2>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {modifierLinks.map(l => (
                  <Link key={l.href} href={l.href} className="text-sm text-brand-ink hover:underline">
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>
            )}

            {showCityGuide && cityGuidePost?.outroContent && (
              <div className="prose-ramen mb-10 pt-2" dangerouslySetInnerHTML={{ __html: splitLongParagraphs(cityGuidePost.outroContent) }} />
            )}

            <h2 className="font-serif text-xl font-bold text-ink mb-5">
              Frequently Asked Questions
            </h2>
            <div className="space-y-4">
              {faqs.map(({ q, a }) => (
                <details key={q} className="group border border-line/8 rounded-xl overflow-hidden">
                  <summary className="flex items-center justify-between gap-3 px-4 py-3.5 cursor-pointer font-semibold text-sm text-ink list-none">
                    {q}
                    <span className="text-brand-ink shrink-0 group-open:rotate-45 transition-transform">+</span>
                  </summary>
                  <p className="px-4 pb-4 text-sm text-ink-soft leading-relaxed">{a}</p>
                </details>
              ))}
            </div>
          </section>

          <UgcFeature seed={`/find/${cityState}`} />
          <FindCrossLinks />
          <Footer />
        </div>
      </main>
    </>
  )
}
