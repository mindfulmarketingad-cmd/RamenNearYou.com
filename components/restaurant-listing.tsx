import Link from 'next/link'
import { Clock, ExternalLink, Globe, MapPin, Phone, Star } from 'lucide-react'
import AdUnit from '@/components/ads/ad-unit'
import DirectionsLink from '@/components/directions-link'
import Footer from '@/components/footer'
import GuidesBlock from '@/components/guides-block'
import ListingMinimap from '@/components/listing-minimap'
import ListingPhoto from '@/components/listing-photo'
import SiteHeader from '@/components/site-header'
import SpotActions from '@/components/plus/spot-actions'
import WhereToStay from '@/components/where-to-stay'
import { jsonLdString } from '@/lib/json-ld'
import {
  googleMapsEmbedUrl,
  hasListingCoords,
  listingHasMapLocation,
  listingMapLabel,
} from '@/lib/listing-location'
import {
  firstHttpUrl,
  listingCanonical,
  listingH1,
  listingMapUrl,
  listingPath,
  nearbyListingPages,
} from '@/lib/listing-pages'
import type { Restaurant } from '@/lib/restaurants'

const DAY_ORDER = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function amenityLabels(r: Restaurant): string[] {
  const a = r.amenities
  if (!a) return []
  const labels: Array<[boolean | undefined, string]> = [
    [a.dineIn, 'Dine-in'],
    [a.takeout, 'Takeout'],
    [a.delivery, 'Delivery'],
    [a.outdoorSeating, 'Outdoor seating'],
    [a.vegetarianOptions, 'Vegetarian options'],
    [a.veganOptions, 'Vegan options'],
    [a.wheelchairAccessible, 'Wheelchair accessible'],
    [a.acceptsReservations, 'Reservations'],
    [a.parking, 'Parking'],
    [a.familyFriendly, 'Family-friendly'],
  ]
  return labels.filter(([on]) => on).map(([, label]) => label)
}

function restaurantSchema(r: Restaurant) {
  const url = listingCanonical(r)
  const schema: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    name: r.name,
    url,
    servesCuisine: 'Ramen',
    address: {
      '@type': 'PostalAddress',
      streetAddress: r.street || undefined,
      addressLocality: r.city,
      addressRegion: r.stateCode,
      postalCode: r.postalCode || undefined,
      addressCountry: 'US',
    },
  }
  if (r.photo) schema.image = r.photo
  if (r.phone) schema.telephone = r.phone
  if (r.website) schema.sameAs = r.website
  if (r.priceRange) schema.priceRange = r.priceRange
  if (r.latitude != null && r.longitude != null) {
    schema.geo = { '@type': 'GeoCoordinates', latitude: r.latitude, longitude: r.longitude }
    schema.hasMap = listingMapUrl(r)
  }
  if (r.rating != null && r.reviewCount > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: r.rating.toFixed(1),
      reviewCount: r.reviewCount,
      bestRating: '5',
      worstRating: '1',
    }
  }
  return schema
}

function breadcrumbSchema(r: Restaurant) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: 'https://www.ramennearyou.com' },
      { '@type': 'ListItem', position: 2, name: r.name, item: listingCanonical(r) },
    ],
  }
}

export default function RestaurantListing({ r }: { r: Restaurant }) {
  const h1 = listingH1(r)
  const mapUrl = listingMapUrl(r)
  const orderUrl = firstHttpUrl(r.orderLinks)
  const menuUrl = r.menuLink?.trim() ?? ''
  const nearby = nearbyListingPages(r)
  const amenities = amenityLabels(r)
  const description = r.description?.replace(/\s+/g, ' ').trim() ?? ''
  const showMap = listingHasMapLocation(r)
  const mapHasCoords = hasListingCoords(r.latitude, r.longitude)

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(restaurantSchema(r)) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdString(breadcrumbSchema(r)) }} />
      <SiteHeader />
      <main className="min-h-screen bg-surface">
        <article className="max-w-3xl mx-auto px-4 py-8 sm:py-10">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-ink-soft mb-4 flex-wrap">
            <Link href="/" className="font-semibold text-brand-ink hover:underline">Home</Link>
            <span aria-hidden="true">/</span>
            <span>{r.city}, {r.stateCode}</span>
            <span aria-hidden="true">/</span>
            <span className="truncate max-w-[16rem]">{r.name}</span>
          </nav>

          <p className="text-sm font-semibold text-brand-ink">Ramen in {r.city}, {r.stateCode}</p>
          <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-bold text-ink leading-tight">{h1}</h1>

          {r.rating != null && (
            <p className="mt-3 flex items-center gap-2 text-ink">
              <Star className="w-4 h-4 fill-brand text-brand" aria-hidden="true" />
              <strong>{r.rating.toFixed(1)}</strong>
              <span className="text-ink-soft">({(r.reviewCount ?? 0).toLocaleString('en-US')} Google reviews)</span>
            </p>
          )}

          {r.address && (
            <p className="mt-3 flex items-start gap-2 text-ink-deep">
              <MapPin className="w-4 h-4 mt-1 text-brand-ink shrink-0" aria-hidden="true" />
              <span>{r.address}</span>
            </p>
          )}

          {showMap ? (
            <ListingMinimap
              name={r.name}
              city={r.city}
              stateCode={r.stateCode}
              address={r.address}
              lat={r.latitude}
              lng={r.longitude}
              embedUrl={googleMapsEmbedUrl(r)}
              label={listingMapLabel(r)}
              hasCoords={mapHasCoords}
            />
          ) : null}

          <div className="mt-5">
            <SpotActions
              name={r.name}
              href={listingPath(r)}
              city={r.city}
              stateCode={r.stateCode}
              lat={r.latitude}
              lng={r.longitude}
            />
          </div>

          <div className="mt-5 flex flex-wrap gap-2">
            {orderUrl ? (
              <a href={orderUrl} target="_blank" rel="noopener noreferrer" className="h-11 px-4 inline-flex items-center rounded-full bg-ink text-white text-sm font-semibold">
                Order Now
              </a>
            ) : null}
            <DirectionsLink
              lat={r.latitude}
              lng={r.longitude}
              address={r.address}
              name={r.name}
              className="h-11 px-4 inline-flex items-center rounded-full bg-ink text-white text-sm font-semibold"
            >
              Directions
            </DirectionsLink>
            <a href={mapUrl} target="_blank" rel="noopener noreferrer" className="h-11 px-4 inline-flex items-center rounded-full border border-line/15 text-sm font-semibold text-ink">
              Map
            </a>
            {r.website ? (
              <a href={r.website} target="_blank" rel="noopener noreferrer" className="h-11 px-4 inline-flex items-center rounded-full border border-line/15 text-sm font-semibold text-ink">
                Website
              </a>
            ) : null}
            {r.phone ? (
              <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} className="h-11 px-4 inline-flex items-center gap-2 rounded-full border border-line/15 text-sm font-semibold text-ink">
                <Phone className="w-4 h-4" aria-hidden="true" />
                {r.phone}
              </a>
            ) : null}
            {menuUrl ? (
              <a href={menuUrl} target="_blank" rel="noopener noreferrer" className="h-11 px-4 inline-flex items-center rounded-full border border-line/15 text-sm font-semibold text-ink">
                Menu
              </a>
            ) : null}
          </div>

          {r.photo ? <ListingPhoto src={r.photo} alt={`${r.name} in ${r.city}, ${r.stateCode}`} /> : null}

          {description ? (
            <section className="mt-8">
              <h2 className="font-serif text-xl font-bold text-ink">About {r.name}</h2>
              <p className="mt-3 text-ink-soft leading-relaxed">{description}</p>
            </section>
          ) : null}

          {r.hours && Object.keys(r.hours).length > 0 ? (
            <section className="mt-8 rounded-2xl border border-line/10 bg-white p-5">
              <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-ink">
                <Clock className="w-5 h-5 text-brand-ink" aria-hidden="true" />
                Hours
              </h2>
              <table className="mt-4 w-full text-sm">
                <tbody>
                  {DAY_ORDER.map((day) => {
                    const slots = r.hours?.[day]
                    return (
                      <tr key={day} className="border-b border-line/8 last:border-0">
                        <th scope="row" className="text-left font-semibold py-2 text-ink">{day}</th>
                        <td className="text-right py-2 text-ink-soft">{!slots || slots[0] === 'Closed' ? 'Closed' : slots.join(', ')}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </section>
          ) : null}

          {(r.phone || r.website) ? (
            <section className="mt-8 rounded-2xl border border-line/10 bg-white p-5">
              <h2 className="font-serif text-xl font-bold text-ink">Contact</h2>
              <div className="mt-4 space-y-3 text-sm">
                {r.phone ? (
                  <a href={`tel:${r.phone.replace(/[^\d+]/g, '')}`} className="flex items-center gap-2 text-ink hover:text-brand-ink">
                    <Phone className="w-4 h-4 text-brand-ink" aria-hidden="true" />
                    {r.phone}
                  </a>
                ) : null}
                {r.website ? (
                  <a href={r.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-ink hover:text-brand-ink">
                    <Globe className="w-4 h-4 text-brand-ink" aria-hidden="true" />
                    <span className="truncate">{r.website.replace(/^https?:\/\/(www\.)?/, '')}</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                ) : null}
              </div>
            </section>
          ) : null}

          {amenities.length > 0 ? (
            <section className="mt-8">
              <h2 className="font-serif text-xl font-bold text-ink">Amenities</h2>
              <ul className="mt-3 flex flex-wrap gap-2">
                {amenities.map((label) => (
                  <li key={label} className="px-2.5 py-1 rounded-full bg-sunken text-sm text-ink-soft">{label}</li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="mt-10">
            <AdUnit placement="content" slot="6149087205" slotKey="listing-after-details" />
          </div>

          {nearby.length > 0 ? (
            <section className="mt-10" aria-labelledby="more-ramen-nearby">
              <h2 id="more-ramen-nearby" className="font-serif text-2xl font-bold text-ink">
                More ramen near {r.city}
              </h2>
              <ul className="mt-4 divide-y divide-line/10 rounded-2xl border border-line/10 bg-white">
                {nearby.map((item) => (
                  <li key={listingPath(item)}>
                    <Link href={listingPath(item)} className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-sunken">
                      <span className="min-w-0">
                        <span className="block font-semibold text-ink">{item.name}</span>
                        <span className="block text-sm text-ink-soft">{item.address || `${item.city}, ${item.stateCode}`}</span>
                      </span>
                      {item.rating != null ? (
                        <span className="shrink-0 text-sm font-semibold text-ink">{item.rating.toFixed(1)}</span>
                      ) : null}
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="mt-10">
            <AdUnit placement="content" slot="6149087205" slotKey="listing-before-end" />
          </div>

          <WhereToStay r={r} />
          <GuidesBlock intro="If you want to cook a similar bowl at home, these guides cover tableware, instant noodles, and a starter pantry." />
        </article>
        <Footer />
      </main>
    </>
  )
}
