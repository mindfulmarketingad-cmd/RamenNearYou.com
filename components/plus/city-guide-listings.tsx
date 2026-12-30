'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import PlusFilterBar from '@/components/plus/plus-filter-bar'
import SpotActions from '@/components/plus/spot-actions'
import { listingMatchesPlusFilters, type PlusFilterId, type PlusFilterListing } from '@/lib/plus-filters'

export type CityGuideListing = PlusFilterListing & {
  slug: string
  href: string | null
  city: string
  stateCode: string
  address: string
  ratingLabel: string
  body: string
  hourGroups: Array<{ days: string; value: string }>
  hours: Record<string, string[]> | null
  phone: string
  website: string
  features: string[]
}

export default function CityGuideListings({
  top,
  more,
  cityName,
}: {
  top: CityGuideListing[]
  more: CityGuideListing[]
  cityName: string
}) {
  const [selected, setSelected] = useState<PlusFilterId[]>([])

  const visibleTop = useMemo(
    () => top.filter((item) => listingMatchesPlusFilters(item, selected)),
    [top, selected],
  )
  const visibleMore = useMemo(
    () => more.filter((item) => listingMatchesPlusFilters(item, selected)),
    [more, selected],
  )

  return (
    <div>
      <div className="mb-6">
        <p className="text-sm font-semibold text-ink mb-2">Filter this list</p>
        <PlusFilterBar selected={selected} onChange={setSelected} />
      </div>

      <div id="page-list-view" className="space-y-6">
        {visibleTop.map((r, i) => (
          <section key={r.slug} id={r.slug} className="scroll-mt-24 rounded-2xl border border-line/10 bg-surface p-5 sm:p-6">
            <h2 className="font-serif text-2xl font-bold text-ink mb-2">{i + 1}. {r.name}</h2>
            <p className="text-sm text-ink-soft mb-3">{r.ratingLabel}</p>
            <p className="text-ink-soft leading-relaxed mb-3">{r.body}</p>
            {r.features.length > 0 && (
              <p className="text-ink-soft leading-relaxed mb-3">Listed features: {r.features.join(', ')}.</p>
            )}
            {r.hourGroups.length > 0 && (
              <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm text-ink-soft mb-3">
                {r.hourGroups.map((h) => (
                  <div key={h.days} className="contents">
                    <dt className="font-medium text-ink">{h.days}</dt>
                    <dd>{h.value}</dd>
                  </div>
                ))}
              </dl>
            )}
            {r.phone && <p className="text-sm text-ink-soft mb-3">Phone: {r.phone}</p>}
            <div className="mb-3">
              <SpotActions
                name={r.name}
                href={r.href || '#'}
                city={r.city}
                stateCode={r.stateCode}
                lat={r.lat}
                lng={r.lng}
                compact
              />
            </div>
            <p className="text-sm flex flex-wrap gap-x-5 gap-y-2">
              {r.href && <Link prefetch={false} href={r.href} className="font-medium text-brand-ink underline underline-offset-2">{r.name} details and directions</Link>}
              {r.website && <a href={r.website} target="_blank" rel="noopener noreferrer" className="text-ink-soft underline underline-offset-2">Official website</a>}
            </p>
          </section>
        ))}
      </div>

      {visibleMore.length > 0 && (
        <section className="mt-10">
          <h2 className="font-serif text-2xl font-bold text-ink mb-3">More ramen restaurants in {cityName}</h2>
          <ul className="space-y-3">
            {visibleMore.map((r) => (
              <li key={r.slug} className="text-sm text-ink-soft leading-relaxed">
                {r.href
                  ? <Link prefetch={false} href={r.href} className="font-medium text-brand-ink underline underline-offset-2">{r.name}</Link>
                  : <span className="font-medium text-ink">{r.name}</span>}
                {' — '}{r.ratingLabel}{r.address ? ` · ${r.address}` : ''}
                <span className="mt-2 block">
                  <SpotActions name={r.name} href={r.href || '#'} city={r.city} stateCode={r.stateCode} lat={r.lat} lng={r.lng} compact />
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {selected.length > 0 && visibleTop.length === 0 && visibleMore.length === 0 && (
        <p className="mt-4 text-sm text-ink-soft">No listings match those filters.</p>
      )}

      {/* Full unfiltered list stays in the document for crawlers. */}
      <noscript>
        <ol>
          {[...top, ...more].map((r) => (
            <li key={`noscript-${r.slug}`}>{r.href ? <a href={r.href}>{r.name}</a> : r.name}</li>
          ))}
        </ol>
      </noscript>
    </div>
  )
}
