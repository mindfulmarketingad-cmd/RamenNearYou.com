import Link from 'next/link'
import RestaurantImage from '@/components/restaurant-image'
import { BRAND_LISTINGS, postedHoursSummary } from '@/lib/brand-listings'
import { getRestaurant, type Restaurant } from '@/lib/restaurants'

function ratingLine(r: Restaurant): string | null {
  if (r.rating == null || r.reviewCount <= 0) return null
  return `${r.rating.toFixed(1)} from ${r.reviewCount.toLocaleString()} reviews`
}

// Homepage links for brand queries that currently resolve to the homepage.
// Copy uses only the listing record: name, address, rating, subtypes, hours.
export default function BrandListingLinks() {
  const shops = BRAND_LISTINGS.map((listing) => {
    const restaurant = getRestaurant(listing.citySlug, listing.stateSlug, listing.slug)
    return restaurant ? { listing, restaurant } : null
  }).filter((row): row is { listing: (typeof BRAND_LISTINGS)[number]; restaurant: Restaurant } => row != null)

  if (shops.length === 0) return null

  return (
    <section className="bg-surface py-12 sm:py-16 border-b border-line/8" aria-labelledby="brand-listings-heading">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <p className="text-brand-ink text-xs font-semibold uppercase tracking-widest mb-2">Shops by name</p>
        <h2 id="brand-listings-heading" className="font-serif text-3xl sm:text-4xl font-bold text-ink mb-3">
          Momi Ramen and Chef Mak Noodle House
        </h2>
        <p className="text-ink-soft text-sm sm:text-base max-w-2xl mb-8 leading-relaxed">
          Searching for one of these shops by name? Each listing has the address, the public rating, and the hours stored on that page.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {shops.map(({ listing, restaurant: r }) => {
            const href = `/${r.citySlug}/${r.stateSlug}/${r.slug}`
            const cityHref = `/find/${r.citySlug}-${r.stateCode.toLowerCase()}`
            const score = ratingLine(r)
            return (
              <article key={href} className="bg-sunken rounded-2xl overflow-hidden border border-line/8 flex flex-col">
                <h3 className="text-lg font-semibold text-ink">
                  <Link href={href} className="block hover:text-brand-ink transition-colors">
                    <span className="relative block h-44 bg-page">
                      <RestaurantImage src={r.photo} alt="" fill className="object-cover" sizes="(max-width: 768px) 100vw, 50vw" />
                    </span>
                    <span className="block px-5 pt-4">{r.name}</span>
                  </Link>
                </h3>
                <div className="px-5 pb-5 pt-2 flex flex-col gap-2 text-sm text-ink-soft flex-1">
                  <p className="text-ink">{r.city}, {r.stateCode}</p>
                  <p>{r.address}</p>
                  {score && <p>{score}</p>}
                  {r.subtypes && <p>{r.subtypes}</p>}
                  {r.phone && <p>{r.phone}</p>}
                  <p>{postedHoursSummary(r.hours)}</p>
                  <div className="mt-auto pt-3 flex flex-col gap-2">
                    <Link href={href} className="text-brand-ink font-semibold hover:underline">
                      {listing.title}
                    </Link>
                    <Link href={cityHref} className="text-ink-soft hover:text-brand-ink hover:underline">
                      Ramen in {r.city}
                    </Link>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </div>
    </section>
  )
}
