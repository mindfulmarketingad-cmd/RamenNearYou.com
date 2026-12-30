import Link from 'next/link'
import SiteHeader from '@/components/site-header'
import Footer from '@/components/footer'
import AdLayout from '@/components/ads/ad-layout'
import AdUnit from '@/components/ads/ad-unit'
import { cityGuideMapHref, relatedCityGuides, type CityGuide } from '@/lib/restored-city-guides'
import { firstHttpUrl, listingHrefForRestaurant } from '@/lib/listing-pages'
import { isThinSourceDescription } from '@/lib/expand-description'
import type { Restaurant } from '@/lib/restaurants'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const ORIGIN = 'https://www.ramennearyou.com'

function clean(value: string | null | undefined): string {
  return (value ?? '').replace(/[\p{Extended_Pictographic}\uFE0F\u200D]/gu, '').replace(/\s+/g, ' ').trim()
}

function ratingText(r: Restaurant): string {
  if (r.rating == null) return 'No rating on file'
  return r.reviewCount > 0
    ? `${r.rating.toFixed(1)} stars (${r.reviewCount.toLocaleString('en-US')} reviews)`
    : `${r.rating.toFixed(1)} stars`
}

function features(r: Restaurant): string[] {
  const a = r.amenities
  if (!a) return []
  const list: string[] = []
  if (a.delivery) list.push('delivery')
  if (a.takeout) list.push('takeout')
  if (a.dineIn) list.push('dine-in')
  if (a.acceptsReservations) list.push('reservations')
  if (a.outdoorSeating) list.push('outdoor seating')
  if (a.veganOptions) list.push('vegan options')
  if (a.vegetarianOptions) list.push('vegetarian options')
  if (a.wheelchairAccessible) list.push('wheelchair accessibility')
  return list
}

function joinList(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

function hourGroups(r: Restaurant): Array<{ days: string; value: string }> {
  if (!r.hours) return []
  const out: Array<{ start: string; end: string; value: string }> = []
  for (const day of DAYS) {
    const h = r.hours[day]
    if (!h || h.length === 0) continue
    const value = clean(h.join(', '))
    const short = day.slice(0, 3)
    const last = out[out.length - 1]
    if (last && last.value === value && DAYS.indexOf(day) > 0 && r.hours[DAYS[DAYS.indexOf(day) - 1]]?.length) {
      last.end = short
    } else {
      out.push({ start: short, end: short, value })
    }
  }
  return out.map((g) => ({ days: g.start === g.end ? g.start : `${g.start}–${g.end}`, value: g.value }))
}

function json(data: object): string {
  return JSON.stringify(data).replace(/</g, '\\u003c')
}

export default function CityRamenGuide({ city }: { city: CityGuide }) {
  const { cityName, stateCode, stateName, top5, ranked, h1 } = city
  const url = `${ORIGIN}${city.href}`
  const local = `${cityName}, ${stateCode}`
  const mostReviewed = [...top5].sort((a, b) => (b.reviewCount ?? 0) - (a.reviewCount ?? 0))[0]
  const more = ranked.slice(5, 15)
  const related = relatedCityGuides(city)
  const mapHref = cityGuideMapHref(city)
  const delivery = ranked.filter((r) => r.amenities?.delivery)
  const vegan = ranked.filter((r) => r.amenities?.veganOptions)
  const first = top5[0]

  const faqs: Array<{ q: string; a: string }> = []
  if (first) {
    faqs.push({
      q: `Which ramen restaurant in ${local} has the highest rating?`,
      a: first.rating != null
        ? `${clean(first.name)} is first in this guide with ${ratingText(first)}. The list is ordered by Google rating, then by number of reviews.`
        : `${clean(first.name)} is the first restaurant listed in this guide.`,
    })
  }
  if (delivery.length) {
    faqs.push({
      q: `Which ramen restaurants in ${cityName} offer delivery?`,
      a: `Restaurants listing delivery include ${joinList(delivery.slice(0, 4).map((r) => clean(r.name)))}.`,
    })
  }
  if (vegan.length) {
    faqs.push({
      q: `Are there vegan ramen options in ${cityName}?`,
      a: `${joinList(vegan.slice(0, 4).map((r) => clean(r.name)))} ${vegan.length === 1 ? 'lists' : 'list'} vegan options.`,
    })
  }

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: h1,
    url,
    itemListElement: top5.map((r, i) => {
      const href = listingHrefForRestaurant(r)
      return {
        '@type': 'ListItem',
        position: i + 1,
        name: clean(r.name),
        ...(href ? { url: `${ORIGIN}${href}` } : {}),
      }
    }),
  }
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: ORIGIN },
      { '@type': 'ListItem', position: 2, name: 'Blog', item: `${ORIGIN}/blog` },
      { '@type': 'ListItem', position: 3, name: h1, item: url },
    ],
  }
  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((q) => ({
      '@type': 'Question',
      name: q.q,
      acceptedAnswer: { '@type': 'Answer', text: q.a },
    })),
  }

  const card = (r: Restaurant, i: number) => {
    const href = listingHrefForRestaurant(r)
    const website = firstHttpUrl(r.website)
    const perks = features(r)
    const hours = hourGroups(r)
    const desc = clean(r.description)
    return (
      <section key={r.slug} id={r.slug} className="scroll-mt-24 rounded-2xl border border-line/10 bg-surface p-5 sm:p-6">
        <h2 className="font-serif text-2xl font-bold text-ink mb-2">{i + 1}. {clean(r.name)}</h2>
        <p className="text-sm text-ink-soft mb-3">
          {ratingText(r)}
          {r.priceRange && r.priceRange !== 'None' ? ` · ${clean(r.priceRange)}` : ''}
          {r.businessStatus === 'CLOSED_TEMPORARILY' ? ' · Temporarily closed' : ''}
        </p>
        <p className="text-ink-soft leading-relaxed mb-3">
          {clean(r.name)} is at {clean(r.address) || local}.
          {desc && !isThinSourceDescription(desc) ? ` ${desc}` : ''}
        </p>
        {perks.length > 0 && (
          <p className="text-ink-soft leading-relaxed mb-3">Listed features: {joinList(perks)}.</p>
        )}
        {hours.length > 0 && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-ink-soft mb-3">
            {hours.map((h) => (
              <div key={h.days} className="contents">
                <dt className="font-medium text-ink">{h.days}</dt>
                <dd>{h.value}</dd>
              </div>
            ))}
          </dl>
        )}
        {r.phone && <p className="text-sm text-ink-soft mb-3">Phone: {clean(r.phone)}</p>}
        <p className="text-sm flex flex-wrap gap-x-5 gap-y-2">
          {href && <Link prefetch={false} href={href} className="font-medium text-brand-ink underline underline-offset-2">{clean(r.name)} details and directions</Link>}
          {website && <a href={website} target="_blank" rel="noopener noreferrer" className="text-ink-soft underline underline-offset-2">Official website</a>}
        </p>
      </section>
    )
  }

  return (
    <>
      {[itemList, breadcrumbs, faqSchema].map((schema, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: json(schema) }} />
      ))}
      <SiteHeader />
      <main className="min-h-screen bg-page pt-10 pb-20 px-4 sm:px-6 lg:px-8">
        <AdLayout className="max-w-3xl lg:max-w-ad-page-3xl mx-auto">
          <div>
            <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-ink-soft mb-6 flex-wrap pt-2">
              <Link href="/" className="hover:text-ink">Home</Link>
              <span aria-hidden="true">/</span>
              <Link href="/blog" className="hover:text-ink">Blog</Link>
              <span aria-hidden="true">/</span>
              <span className="text-ink">{h1}</span>
            </nav>
            <article>
              <header className="mb-8">
                <h1 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-ink leading-tight mb-4">{h1}</h1>
                <p className="text-ink-soft text-lg leading-relaxed">
                  Looking for the best ramen in {cityName}, {stateName}? We compared {ranked.length} ramen listings
                  in {local} and picked these {top5.length} by Google rating, using review count to break ties.
                  {mostReviewed && mostReviewed.reviewCount > 0
                    ? ` The most reviewed of these is ${clean(mostReviewed.name)}, with ${mostReviewed.reviewCount.toLocaleString('en-US')} reviews.`
                    : ''}
                </p>
              </header>

              <section className="mb-10">
                <h2 className="font-serif text-2xl font-bold text-ink mb-3">Top-rated ramen in {cityName} at a glance</h2>
                <div className="overflow-x-auto rounded-xl border border-line/10">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-sunken text-ink">
                      <tr>
                        <th scope="col" className="px-3 py-2 font-semibold">Restaurant</th>
                        <th scope="col" className="px-3 py-2 font-semibold">Rating</th>
                        <th scope="col" className="px-3 py-2 font-semibold">Reviews</th>
                      </tr>
                    </thead>
                    <tbody>
                      {top5.map((r, i) => (
                        <tr key={r.slug} className="border-t border-line/10">
                          <td className="px-3 py-2"><a href={`#${r.slug}`} className="text-brand-ink underline underline-offset-2">{i + 1}. {clean(r.name)}</a></td>
                          <td className="px-3 py-2 text-ink-soft">{r.rating != null ? r.rating.toFixed(1) : 'N/A'}</td>
                          <td className="px-3 py-2 text-ink-soft">{r.reviewCount > 0 ? r.reviewCount.toLocaleString('en-US') : 'N/A'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              <div id="page-list-view" className="space-y-6">
                {top5.slice(0, 2).map((r, i) => card(r, i))}
                <div className="py-6">
                  <AdUnit placement="content" slotKey={`city-guide-${city.slug}`} />
                </div>
                {top5.slice(2).map((r, i) => card(r, i + 2))}
              </div>

              {more.length > 0 && (
                <section className="mt-10">
                  <h2 className="font-serif text-2xl font-bold text-ink mb-3">More ramen restaurants in {local}</h2>
                  <ul className="space-y-3">
                    {more.map((r) => {
                      const href = listingHrefForRestaurant(r)
                      return (
                        <li key={r.slug} className="text-sm text-ink-soft leading-relaxed">
                          {href
                            ? <Link prefetch={false} href={href} className="font-medium text-brand-ink underline underline-offset-2">{clean(r.name)}</Link>
                            : <span className="font-medium text-ink">{clean(r.name)}</span>}
                          {' — '}{ratingText(r)}{r.address ? ` · ${clean(r.address)}` : ''}
                        </li>
                      )
                    })}
                  </ul>
                </section>
              )}

              <section className="mt-10">
                <h2 className="font-serif text-2xl font-bold text-ink mb-4">Ramen in {cityName}: frequently asked questions</h2>
                <div className="space-y-5">
                  {faqs.map((q) => (
                    <div key={q.q}>
                      <h3 className="font-semibold text-lg text-ink mb-1">{q.q}</h3>
                      <p className="text-ink-soft leading-relaxed">{q.a}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-5 text-sm text-ink-soft">
                  Ratings, features, and hours come from the restaurant information in our directory. Permanently closed restaurants are excluded.
                </p>
              </section>

              <section className="mt-10 rounded-2xl border border-line/10 bg-surface p-5 sm:p-6">
                <h2 className="font-serif text-xl font-bold text-ink mb-3">More city ramen guides</h2>
                <ul className="grid gap-2 sm:grid-cols-2 text-sm">
                  {related.map((c) => (
                    <li key={c.slug}><Link prefetch={false} href={c.href} className="text-brand-ink hover:underline">{c.h1}</Link></li>
                  ))}
                </ul>
                <p className="mt-5 text-sm flex flex-wrap gap-x-5 gap-y-2">
                  {mapHref && <Link prefetch={false} href={mapHref} className="text-ink underline underline-offset-2">Map of ramen restaurants in {stateName}</Link>}
                  <Link prefetch={false} href="/blog#ramen-by-city" className="text-ink underline underline-offset-2">All city ramen guides</Link>
                </p>
              </section>
            </article>
          </div>
        </AdLayout>
      </main>
      <Footer />
    </>
  )
}
