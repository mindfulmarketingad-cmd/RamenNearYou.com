import Link from 'next/link'
import {
  MapPin, Phone, Globe, Star, Clock, ChevronRight, ExternalLink,
  ShoppingBag, BookOpen, QrCode, ShieldCheck,
} from 'lucide-react'
import Navbar from '@/components/navbar'
import Footer from '@/components/footer'
import AdSidebar from '@/components/ads/ad-sidebar'
import RestaurantImage from '@/components/restaurant-image'
import RestaurantMapPaneClient from '@/components/restaurant-map-pane-client'
import ShareButton from '@/components/share-button'
import ListingActionRow from '@/components/listing-action-row'
import LiveListingPerks from '@/components/live-listing-perks'
import PageViewTracker from '@/components/page-view-tracker'
import OpenNowBadge from '@/components/open-now-badge'
import { expandDescription } from '@/lib/expand-description'
import { getReviewSlug, hasReviewPage, generateReviewSummary } from '@/lib/reviews'
import { isRetiredPage } from '@/lib/retired-pages'
import { jsonLdString } from '@/lib/json-ld'
import { getRelatedGroups, getNearbyCityLinks } from '@/lib/related-listings'
import type { Restaurant } from '@/lib/restaurants'
import { ownerClaimHref } from '@/lib/owner-links'
import { listingDirectionsUrl, listingMapUrl } from '@/lib/listing-pages'
import { CLAIM_CTA_LABEL, CLAIM_PLAN } from '@/lib/paid-listings'

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function StarRating({ rating }: { rating: number | null }) {
  if (!rating) return null
  const full = Math.floor(rating)
  const almostFull = rating - full >= 0.8
  const half = rating - full >= 0.3 && rating - full < 0.8
  return (
    <span className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((i) => {
        const filled = i <= full || (i === full + 1 && almostFull)
        const isHalf = i === full + 1 && half
        return (
          <svg key={i} className="w-4 h-4" viewBox="0 0 24 24" fill="none">
            {filled ? (
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="#f59e0b" stroke="#f59e0b" strokeWidth="1.5" strokeLinejoin="round" />
            ) : isHalf ? (
              <>
                <defs>
                  <linearGradient id={`hs-${i}`} x1="0" x2="1" y1="0" y2="0">
                    <stop offset="50%" stopColor="#f59e0b" />
                    <stop offset="50%" stopColor="transparent" />
                  </linearGradient>
                </defs>
                <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill={`url(#hs-${i})`} stroke="#f59e0b" strokeWidth="1.5" strokeLinejoin="round" />
              </>
            ) : (
              <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="none" stroke="#e5e7eb" strokeWidth="1.5" strokeLinejoin="round" />
            )}
          </svg>
        )
      })}
    </span>
  )
}

function firstUrl(raw: unknown): string {
  if (!raw) return ''
  // Some scraped restaurants store this as an array of {name, url} objects
  // instead of a plain string — guard so those don't crash the page.
  if (Array.isArray(raw)) {
    for (const entry of raw) {
      if (entry && typeof entry === 'object' && typeof (entry as { url?: unknown }).url === 'string') {
        return (entry as { url: string }).url
      }
      if (typeof entry === 'string') return entry
    }
    return ''
  }
  if (typeof raw !== 'string') return ''
  const m = raw.match(/https?:\/\/[^\s,]+/)
  return m ? m[0] : ''
}

// Converts the human-readable hours ("11:30AM-3PM") into schema.org
// OpeningHoursSpecification entries. Unparseable slots are skipped.
function hoursToSchema(hours: Record<string, string[]>): object[] {
  const specs: object[] = []
  for (const [day, slots] of Object.entries(hours)) {
    if (!slots || slots[0] === 'Closed') continue
    for (const slot of slots) {
      if (typeof slot !== 'string') continue
      const m = slot.match(/^(\d+(?::\d+)?)\s*(AM|PM)?\s*-\s*(\d+(?::\d+)?)\s*(AM|PM)$/i)
      if (!m) continue
      const [, sStr, sMer, eStr, eMer] = m
      const toMin = (t: string, mer: string | undefined): number => {
        const [h, mi] = t.split(':')
        let hh = parseInt(h); const mm = mi ? parseInt(mi) : 0
        const mer2 = mer?.toUpperCase()
        if (mer2 === 'PM' && hh !== 12) hh += 12
        else if (mer2 === 'AM' && hh === 12) hh = 0
        return hh * 60 + mm
      }
      const end = toMin(eStr, eMer)
      let sm = sMer
      if (!sm) { const sh = parseInt(sStr); sm = sh < 6 && Math.floor(end / 60) >= 12 ? 'PM' : 'AM' }
      const start = toMin(sStr, sm)
      const fmt = (min: number) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
      specs.push({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: `https://schema.org/${day}`,
        opens: fmt(start),
        closes: fmt(end),
      })
    }
  }
  return specs
}

interface Props {
  r: Restaurant
  city: string
  state: string
  nearby: Restaurant[]
  isVerified?: boolean
  /** Paid Featured/Premium listing (lib/paid-listings.ts): adds a Featured badge. */
  isFeatured?: boolean
  /** Real pageviews on this listing in the last 30 days, for the claim
   *  banner's traffic pitch. Null when analytics is unreachable or the
   *  listing is verified (banner doesn't render, so it's not fetched). */
  monthlyViews?: number | null
}

// Google-Maps-style single-restaurant listing: a scrollable details panel on
// the left, a single-pin map on the right. Mirrors the searchmap layout.
// Per-visitor owner state (manage button, self-link panel) resolves
// client-side so this page can be statically cached.
export default function RestaurantListingPage({ r, city, state, nearby, isVerified = false, isFeatured = false, monthlyViews = null }: Props) {
  const url = `https://www.ramennearyou.com/${city}/${state}/${r.slug}`
  const category = (r.subtypes?.split(',')[0] ?? 'Ramen restaurant').trim()
  const menuUrl = r.menuLink?.trim() ?? ''
  const orderUrl = firstUrl(r.orderLinks)
  const directionsUrl = listingDirectionsUrl(r)
  // Grouped onward links. Falls back to the flat `nearby` list the page was
  // already given when grouping finds nothing (e.g. a one-restaurant city).
  const groups = getRelatedGroups(r)
  const relatedGroups = groups.length > 0
    ? groups
    : nearby.length > 0
      ? [{ key: 'city', heading: `More ramen in ${r.city}`, items: nearby }]
      : []
  const nearbyCities = getNearbyCityLinks(r)

  const about = expandDescription(r)
  const aboutParas = about ? about.split('\n\n').filter(Boolean) : []
  const reviewSlug = getReviewSlug(r)
  const hasLiveReview = hasReviewPage(reviewSlug) && !isRetiredPage(`/reviews/${reviewSlug}`)

  // Factual notes from the public rating and listing fields. Not diner quotes.
  let dinersSay: { paragraph: string; pros: string[]; cons: string[] } | null = null
  try {
    dinersSay = generateReviewSummary(r)
  } catch {
    dinersSay = null
  }

  const features = [
    { active: r.amenities?.dineIn, label: '🍜 Dine-in' },
    { active: r.amenities?.takeout, label: '🥡 Takeout' },
    { active: r.amenities?.delivery, label: '🛵 Delivery' },
    { active: r.amenities?.outdoorSeating, label: '🌿 Outdoor Seating' },
    { active: r.amenities?.alcohol, label: '🍺 Alcohol' },
    { active: r.amenities?.veganOptions, label: '🌱 Vegan Options' },
    { active: r.amenities?.vegetarianOptions, label: '🥦 Vegetarian' },
    { active: r.amenities?.acceptsReservations, label: '📅 Reservations' },
    { active: r.amenities?.wheelchairAccessible, label: '♿ Accessible' },
    { active: r.amenities?.familyFriendly, label: '👨‍👩‍👧 Family Friendly' },
    { active: r.amenities?.parking, label: '🅿️ Parking' },
    { active: r.amenities?.creditCards, label: '💳 Credit Cards' },
  ].filter(a => a.active)

  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: r.name,
    address: {
      '@type': 'PostalAddress',
      streetAddress: r.street || undefined,
      addressLocality: r.city,
      addressRegion: r.stateCode,
      postalCode: r.postalCode || undefined,
      addressCountry: 'US',
    },
    url,
    servesCuisine: 'Ramen',
    ...(r.photo ? { image: r.photo } : {}),
    ...(r.latitude && r.longitude ? {
      geo: { '@type': 'GeoCoordinates', latitude: r.latitude, longitude: r.longitude },
      hasMap: listingMapUrl(r),
    } : {}),
    ...(r.phone ? { telephone: r.phone } : {}),
    ...(r.priceRange ? { priceRange: r.priceRange } : {}),
    ...(r.website ? { sameAs: r.website } : {}),
    ...(menuUrl ? { menu: menuUrl } : {}),
    ...(r.amenities?.acceptsReservations != null ? { acceptsReservations: !!r.amenities.acceptsReservations } : {}),
    ...(r.hours && Object.keys(r.hours).length > 0 ? { openingHoursSpecification: hoursToSchema(r.hours) } : {}),
    ...(r.rating && r.reviewCount > 0 ? {
      aggregateRating: { '@type': 'AggregateRating', ratingValue: r.rating.toFixed(1), reviewCount: r.reviewCount, bestRating: '5', worstRating: '1' },
    } : {}),
  }


  // Own this business? The site's main passive-claim lever.
  const ClaimBox = () => (
                  <div className="rounded-2xl border-2 border-amber-400/60 bg-gradient-to-br from-amber-50 dark:from-amber-500/10 to-brand/10 p-5 shadow-sm shadow-amber-500/10">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-bold uppercase tracking-widest">
                        Unclaimed
                      </span>
                    </div>
                    <p className="text-base font-bold text-ink mb-1">Own {r.name}?</p>
                    {monthlyViews != null && monthlyViews > 0 ? (
                      <p className="text-xs text-ink-soft leading-relaxed mb-3">
                        This page got{' '}
                        <strong className="text-ink">{monthlyViews.toLocaleString()} view{monthlyViews === 1 ? '' : 's'}</strong>{' '}
                        in the last 30 days — diners looking for a restaurant just like yours. Claim it to
                        control what they see and get a verified badge.
                      </p>
                    ) : (
                      <p className="text-xs text-ink-soft leading-relaxed mb-3">
                        This listing hasn&apos;t been claimed yet. Claim and verify it for {CLAIM_PLAN.price}/{CLAIM_PLAN.period} and manage it from your own owner dashboard.
                      </p>
                    )}
                    <ul className="space-y-1.5 mb-4">
                      {[
                        `${CLAIM_PLAN.price}/${CLAIM_PLAN.period} — sign in with your email, no password`,
                        'Verified Owner badge on this page and on city directory cards',
                        'Featured spot at the top of your city page, your state page, and a gold crown pin on the maps',
                        'Edit hours, phone, website, menu, online ordering link, and description yourself',
                        'Ad-free listing page, plus Menu / Order / Website buttons diners can tap',
                      ].map((b) => (
                        <li key={b} className="flex items-start gap-2 text-xs text-ink">
                          <span className="text-brand-ink shrink-0">✓</span>
                          {b}
                        </li>
                      ))}
                    </ul>
                    <a
                      href={ownerClaimHref(r.slug, r.name, r.city, r.stateCode)}
                      rel="nofollow"
                      className="inline-flex items-center justify-center w-full px-4 py-3 rounded-none bg-amber-500 hover:bg-amber-400 text-white text-sm font-bold transition-colors"
                    >
                      {CLAIM_CTA_LABEL}
                    </a>
                  </div>
  )

  const CARD = 'mt-5 rounded-2xl border border-line/10 bg-surface p-5 sm:p-6'
  const CARD_H2 = 'flex items-center gap-2 font-serif text-xl font-bold text-ink mb-4'

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(schema) }} />
      {/* Records one page view per browser session for owner analytics */}
      <PageViewTracker slug={r.slug} name={r.name} city={r.city} />
      <main className="min-h-screen bg-surface">
        <Navbar />

        {/* Golf-site listing layout: an article column (breadcrumb, status
            chips, big serif name, address, rating, actions, photo, then the
            detail cards) beside a sidebar (map, owner box, nearby ramen).
            URLs, title, meta and schema are unchanged. */}
        <div className="pt-16 bg-sunken">
          <article className="max-w-[1180px] mx-auto px-4 sm:px-6 pt-5 pb-12 grid lg:grid-cols-[minmax(0,1fr)_368px] gap-6 lg:gap-8 items-start">

          {/* ── Main column ── */}
          <div className="min-w-0">
              {/* Breadcrumb */}
              <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] text-ink-soft mb-3 flex-wrap">
                <Link href="/" className="font-semibold text-brand-ink hover:underline">Home</Link>
                <span aria-hidden="true">/</span>
                <Link href={`/${state}`} className="font-semibold text-brand-ink hover:underline">{r.state}</Link>
                <span aria-hidden="true">/</span>
                <Link href={`/${city}/${state}`} className="font-semibold text-brand-ink hover:underline">{r.city}</Link>
                <span aria-hidden="true">/</span>
                <span className="truncate max-w-[16rem]">{r.name}</span>
              </nav>

              {/* Type + open-status chips */}
              <div className="flex items-center gap-2 flex-wrap mb-2">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-brand/12 text-brand-ink text-[13px] font-semibold">
                  {category}{r.priceRange ? ` · ${r.priceRange}` : ''}
                </span>
                {r.businessStatus === 'OPERATIONAL' && <OpenNowBadge hours={r.hours} variant="chip" />}
              </div>

              {/* Name + meta */}
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="font-serif text-[34px] sm:text-[46px] font-bold text-ink leading-[1.08]">{r.name}</h1>
                <LiveListingPerks slug={r.slug} bakedVerified={isVerified} bakedFeatured={isFeatured} />
              </div>
              {r.address && (
                <p className="flex items-start gap-2 mt-3 text-[15px] sm:text-base text-ink-deep">
                  <MapPin className="w-4 h-4 text-brand-ink mt-1 shrink-0" aria-hidden="true" />
                  <span>{r.address}</span>
                </p>
              )}
              {(r.rating || r.reviewCount > 0) && (
                <p className="flex items-center gap-2 mt-2 flex-wrap text-[15px] sm:text-base">
                  <Star className="w-4 h-4 fill-amber-400 text-amber-400" aria-hidden="true" />
                  <strong className="text-ink">{r.rating?.toFixed(1) ?? '—'}</strong>
                  <span className="text-ink-soft">({(r.reviewCount ?? 0).toLocaleString()} Google reviews)</span>
                  {hasLiveReview && (
                    <Link href={`/reviews/${reviewSlug}`} className="text-sm text-brand-ink font-medium hover:underline">
                      Read reviews →
                    </Link>
                  )}
                </p>
              )}

              {/* Action row (Directions, Website, Call, Save, Claim). */}
              <ListingActionRow
                slug={r.slug}
                restaurantName={r.name}
                city={city}
                state={state}
                displayCity={r.city}
                stateCode={r.stateCode}
                directionsUrl={directionsUrl}
                lat={r.latitude}
                lng={r.longitude}
                address={r.address}
                website={r.website ?? ''}
                phone={r.phone ?? ''}
                menuUrl={menuUrl}
                isVerified={isVerified}
              />

              {isVerified && (
                <p className="mt-3 text-sm text-ink-soft">
                  Verified owner listing — hours, links, and description are maintained by the restaurant.
                </p>
              )}

              {/* Hero photo */}
              <figure className="mt-5">
                <div className="relative h-56 sm:h-[340px] rounded-2xl overflow-hidden bg-surface border border-line/8">
                  <RestaurantImage src={r.photo} alt={`${r.name} ramen in ${r.city}, ${r.state}`} fill className="object-cover" sizes="(min-width: 1024px) 760px, 100vw" priority />
                </div>
              </figure>

              {/* Journey content selector (#page-list-view): ads are
                  auto-placed between these sections, never above the name and
                  action row. Verified listings are promised an ad-free page
                  (see the claim box), so they get no ad selectors. */}
              <div id={isVerified ? undefined : 'page-list-view'}>

              {/* Own this business? On phones it sits right under the photo
                  (the sidebar copy is below everything there); on desktop the
                  sidebar copy is in view beside the name. */}
              {!isVerified && (
                <div className="mt-5 lg:hidden" id="unclaimed-listing">
                  <ClaimBox />
                </div>
              )}

              {/* Primary CTAs — verified listings also surface Website when present. */}
              {(orderUrl || menuUrl || (isVerified && r.website)) && (
                <div className="flex flex-col sm:flex-row gap-2.5 mt-5">
                  {orderUrl && (
                    <a href={orderUrl} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 px-4 py-3 rounded-xl bg-brand hover:bg-brand-hi text-white text-sm font-bold transition-colors">
                      <ShoppingBag className="w-4 h-4" /> Order Now
                    </a>
                  )}
                  {menuUrl && (
                    <a href={menuUrl} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 px-4 py-3 rounded-xl bg-surface border-2 border-brand text-brand-ink hover:bg-brand/8 text-sm font-bold transition-colors">
                      <BookOpen className="w-4 h-4" /> View Full Menu
                    </a>
                  )}
                  {isVerified && r.website && (
                    <a href={r.website} target="_blank" rel="noopener noreferrer" className="flex flex-1 items-center justify-center gap-2 px-4 py-3 rounded-xl bg-surface border-2 border-brand text-brand-ink hover:bg-brand/8 text-sm font-bold transition-colors">
                      <Globe className="w-4 h-4" /> Website
                    </a>
                  )}
                </div>
              )}

              {/* Features */}
              {features.length > 0 && (
                <section className={CARD}>
                  <h2 className={CARD_H2}><ShieldCheck className="w-5 h-5 text-brand-ink" aria-hidden="true" /> Features &amp; Amenities</h2>
                  <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5">
                    {features.map(a => (
                      <li key={a.label} className="flex items-center gap-2.5 text-[15px] text-ink">
                        <span className="w-5 h-5 rounded-full bg-emerald-500/12 text-emerald-700 dark:text-emerald-400 grid place-items-center text-xs shrink-0" aria-hidden="true">✓</span>
                        {a.label}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {/* Hours */}
              {r.hours && Object.keys(r.hours).length > 0 && (
                <section className={CARD}>
                  <h2 className={CARD_H2}>
                    <Clock className="w-5 h-5 text-brand-ink" aria-hidden="true" /> Opening Hours
                    {r.businessStatus === 'OPERATIONAL' && <OpenNowBadge hours={r.hours} variant="pill" />}
                  </h2>
                  <table className="w-full text-[15px]">
                    <tbody>
                      {DAY_ORDER.map((day) => {
                        const slots = r.hours?.[day]
                        const isToday = day === DOW[new Date().getDay()]
                        return (
                          <tr key={day} className={`border-b border-line/6 last:border-0 ${isToday ? 'bg-brand/6' : ''}`}>
                            <th scope="row" className={`text-left font-semibold py-2 pl-1 ${isToday ? 'text-brand-ink' : 'text-ink'}`}>{day}</th>
                            <td className={`text-right py-2 pr-1 ${!slots || slots[0] === 'Closed' ? 'text-red-500' : isToday ? 'text-brand-ink' : 'text-ink-soft'}`}>
                              {!slots || slots[0] === 'Closed' ? 'Closed' : slots.join(' · ')}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                  <p className="text-xs text-ink-soft mt-3">Hours come from the restaurant&apos;s Google listing. Holiday hours can differ, so call ahead on holidays.</p>
                </section>
              )}

              {/* Contact */}
              {(r.phone || r.website) && (
                <section className={CARD}>
                  <h2 className={CARD_H2}><Phone className="w-5 h-5 text-brand-ink" aria-hidden="true" /> Contact</h2>
                  <div className="space-y-3">
                    {r.phone && (
                      <a href={`tel:${r.phone}`} className="flex items-center gap-3 text-[15px] text-ink-deep hover:text-brand-ink transition-colors">
                        <Phone className="w-4 h-4 text-brand-ink shrink-0" />
                        {r.phone}
                      </a>
                    )}
                    {r.website && (
                      <a href={r.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-3 text-[15px] text-ink-deep hover:text-brand-ink transition-colors">
                        <Globe className="w-4 h-4 text-brand-ink shrink-0" />
                        <span className="truncate">{r.website.replace(/^https?:\/\/(www\.)?/, '')}</span>
                        <ExternalLink className="w-3 h-3 shrink-0 text-ink-soft" />
                      </a>
                    )}
                  </div>
                </section>
              )}

              {/* About */}
              {aboutParas.length > 0 && (
                <section className={CARD}>
                  <h2 className={CARD_H2}>About {r.name}</h2>
                  <div className="space-y-3">
                    {aboutParas.map((p, i) => (
                      <p key={i} className="text-ink-deep leading-relaxed text-[15px]">{p}</p>
                    ))}
                  </div>
                </section>
              )}

              {dinersSay && (
                <section className={CARD}>
                  <h2 className={CARD_H2}>Public rating</h2>
                  <p className="text-ink-soft text-xs leading-relaxed mb-3">
                    Star ratings and review counts are Google&apos;s. This site does not write diner quotes.
                  </p>
                  <p className="text-ink-deep leading-relaxed text-[15px] mb-3">{dinersSay.paragraph}</p>
                  {dinersSay.pros.length > 0 && (
                    <ul className="space-y-1.5 mb-3">
                      {dinersSay.pros.slice(0, 3).map((p) => (
                        <li key={p} className="flex items-start gap-2 text-[15px] text-ink-deep">
                          <span className="text-emerald-500 shrink-0 mt-px">✓</span>
                          {p}
                        </li>
                      ))}
                    </ul>
                  )}
                  {hasLiveReview && (
                    <Link href={`/reviews/${reviewSlug}`} className="text-sm text-brand-ink font-medium hover:underline">
                      See the public rating for {r.name} →
                    </Link>
                  )}
                </section>
              )}

              {/* City callout + share */}
              <aside className="mt-5 rounded-2xl border border-brand/25 bg-brand/6 p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[15px] text-ink">{r.name} is one of the ramen spots we list in {r.city}, {r.stateCode}.</p>
                  <Link href={`/${city}/${state}`} className="inline-block mt-1 text-[15px] font-bold text-brand-ink hover:underline">
                    Best ramen in {r.city} →
                  </Link>
                </div>
                <ShareButton title={r.name} url={url} />
              </aside>
              </div>
          </div>

          {/* ── Sidebar ── */}
          <aside className="flex flex-col gap-5 min-w-0">
            <div className="relative h-64 rounded-2xl overflow-hidden border border-line/10 bg-surface" role="region" aria-label={`Map showing ${r.name}`}>
              {r.latitude && r.longitude ? (
                <RestaurantMapPaneClient lat={r.latitude} lng={r.longitude} name={r.name} address={r.address} />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-sunken text-ink-soft text-sm">
                  Location not available
                </div>
              )}
            </div>

            {!isVerified && (
              <div className="hidden lg:block" id="unclaimed-listing-desktop">
                <ClaimBox />
              </div>
            )}

            {(relatedGroups.length > 0 || nearbyCities.length > 0) && (
              <div className="rounded-2xl border border-line/10 bg-surface p-5 space-y-5">
                {relatedGroups.map((group) => (
                  <div key={group.key}>
                    <h2 className="font-serif text-lg font-bold text-ink mb-1">{group.heading}</h2>
                    <ul>
                      {group.items.map((n) => (
                        <li key={n.slug} className="border-b border-line/8 last:border-0">
                          <Link href={`/${n.citySlug}/${n.stateSlug}/${n.slug}`} className="flex items-start justify-between gap-3 py-2.5 group">
                            <span className="min-w-0">
                              <span className="block font-semibold text-[15px] text-brand-ink group-hover:underline truncate">{n.name}</span>
                              <span className="block text-[13px] text-ink-soft">{n.city}, {n.stateCode}</span>
                            </span>
                            {n.rating ? (
                              <span className="flex items-center gap-1 text-[13px] font-semibold text-ink shrink-0 mt-0.5">
                                <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />{n.rating.toFixed(1)}
                              </span>
                            ) : null}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}

                {nearbyCities.length > 0 && (
                  <div>
                    <h2 className="font-serif text-lg font-bold text-ink mb-2">Ramen in nearby cities</h2>
                    <div className="flex flex-wrap gap-1.5">
                      {nearbyCities.map((c) => (
                        <Link
                          key={`${c.citySlug}-${c.stateSlug}`}
                          href={`/find/${c.citySlug}-${c.stateCode.toLowerCase()}`}
                          className="px-2.5 py-1 rounded-full border border-line/12 text-xs font-medium text-ink hover:border-brand hover:text-brand-ink transition-colors"
                        >
                          {c.city}, {c.stateCode}
                        </Link>
                      ))}
                    </div>
                  </div>
                )}

                <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <Link href={`/${city}/${state}`} className="text-brand-ink font-semibold hover:underline">Ramen in {r.city}</Link>
                  <Link href="/map" className="text-brand-ink font-semibold hover:underline">See the full map</Link>
                </p>
              </div>
            )}

            {!isVerified && (
              <div className="lg:sticky lg:top-[calc(var(--total-header-h,4rem)+1rem)]">
                <AdSidebar />
              </div>
            )}
          </aside>
          </article>
        </div>

        <Footer />
      </main>
    </>
  )
}
