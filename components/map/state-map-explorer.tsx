'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { Lock } from 'lucide-react'
import PlusFilterBar from '@/components/plus/plus-filter-bar'
import SpotActions from '@/components/plus/spot-actions'
import { usePlus } from '@/components/plus/plus-provider'
import { listingMatchesPlusFilters, type PlusFilterId } from '@/lib/plus-filters'
import type { MapCityCount, MapPin } from '@/lib/map-pages'
import MapFrame from './map-frame'

export default function StateMapExplorer({
  stateName,
  pins,
  cities,
  hoursAvailable,
}: {
  stateName: string
  pins: MapPin[]
  cities: MapCityCount[]
  hoursAvailable: boolean
}) {
  const { plus, requirePlus } = usePlus()
  const [city, setCity] = useState('all')
  const [selected, setSelected] = useState<PlusFilterId[]>([])

  const visible = useMemo(() => {
    return pins.filter((pin) => {
      if (city !== 'all' && pin.citySlug !== city) return false
      return listingMatchesPlusFilters(
        {
          name: pin.name,
          text: pin.text,
          rating: pin.rating,
          reviewCount: pin.reviewCount,
          priceRange: pin.priceRange,
          phone: pin.phone,
          website: pin.website,
          hours: pin.hours,
          veganOptions: pin.vegan,
          lat: pin.lat,
          lng: pin.lng,
        },
        selected,
      )
    })
  }, [pins, city, selected])

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-end mb-4">
        <label className="flex-1 min-w-0 text-sm text-ink">
          <span className="block font-semibold mb-1">Filter by city</span>
          <select
            value={city}
            onChange={(event) => {
              if (!requirePlus()) return
              setCity(event.target.value)
            }}
            className="w-full h-11 rounded-xl border border-line/15 bg-white px-3 text-ink"
          >
            <option value="all">All cities ({pins.length})</option>
            {cities.map((item) => (
              <option key={item.citySlug} value={item.citySlug}>
                {item.city} ({item.count})
              </option>
            ))}
          </select>
        </label>
        {hoursAvailable ? (
          <button
            type="button"
            onClick={() => {
              if (!requirePlus()) return
              setSelected((rows) => (rows.includes('open-now') ? rows.filter((id) => id !== 'open-now') : [...rows, 'open-now']))
            }}
            className="inline-flex items-center gap-2 h-11 px-3 rounded-xl border border-line/15 bg-white text-sm text-ink"
          >
            {!plus && <Lock className="w-3.5 h-3.5" aria-hidden="true" />}
            Open now
          </button>
        ) : null}
      </div>
      <div className="mb-4">
        <PlusFilterBar
          selected={selected}
          onChange={setSelected}
        />
      </div>
      <p className="text-sm text-ink-soft mb-3">
        Showing {visible.length} of {pins.length} mapped shops in {stateName}.
      </p>
      <MapFrame
        pins={visible}
        cluster={pins.length >= 40}
        ariaLabel={`Map of ramen restaurants in ${stateName}`}
      />

      <section className="mt-10" aria-labelledby="state-map-list-heading">
        <h2 id="state-map-list-heading" className="font-serif text-2xl font-bold text-ink">
          Ramen restaurants in {stateName}
        </h2>
        <p className="mt-2 text-sm text-ink-soft">
          {visible.length} listing {visible.length === 1 ? 'page' : 'pages'}
          {visible.length !== pins.length ? ` matching the current filters` : ' from the current directory'}.
        </p>
        <ol className="mt-4 space-y-2">
          {visible.map((listing) => (
            <li key={listing.href} className="rounded-xl border border-line/10 bg-white px-3 py-2.5">
              <Link href={listing.href} className="font-semibold text-ink hover:text-brand-ink hover:underline">
                {listing.name}
              </Link>
              <p className="text-sm text-ink-soft mt-0.5">
                {listing.city}
                {listing.rating != null ? ` · ${listing.rating.toFixed(1)}` : ''}
                {listing.reviewCount > 0 ? ` · ${listing.reviewCount.toLocaleString('en-US')} reviews` : ''}
              </p>
              <div className="mt-2">
                <SpotActions
                  name={listing.name}
                  href={listing.href}
                  city={listing.city}
                  stateCode={listing.stateCode}
                  lat={listing.lat}
                  lng={listing.lng}
                  compact
                />
              </div>
            </li>
          ))}
        </ol>
        {/* Full unfiltered list stays in the document for crawlers and no-JS readers. */}
        <noscript>
          <ol className="mt-4 space-y-2">
            {pins.map((listing) => (
              <li key={`noscript-${listing.href}`}>
                <a href={listing.href}>{listing.name}</a> — {listing.city}
              </li>
            ))}
          </ol>
        </noscript>
      </section>
    </div>
  )
}
