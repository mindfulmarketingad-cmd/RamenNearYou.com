'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { isOpenNowAt } from '@/lib/hours'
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
  const [city, setCity] = useState('all')
  const [openNow, setOpenNow] = useState(false)

  const visible = useMemo(() => {
    return pins.filter((pin) => {
      if (city !== 'all' && pin.citySlug !== city) return false
      if (openNow) {
        const open = isOpenNowAt(pin.hours, pin.lat, pin.lng)
        if (open !== true) return false
      }
      return true
    })
  }, [pins, city, openNow])

  return (
    <div>
      <div className="flex flex-col sm:flex-row gap-3 sm:items-end mb-4">
        <label className="flex-1 min-w-0 text-sm text-ink">
          <span className="block font-semibold mb-1">Filter by city</span>
          <select
            value={city}
            onChange={(event) => setCity(event.target.value)}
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
          <label className="inline-flex items-center gap-2 h-11 px-3 rounded-xl border border-line/15 bg-white text-sm text-ink">
            <input
              type="checkbox"
              checked={openNow}
              onChange={(event) => setOpenNow(event.target.checked)}
            />
            Open now
          </label>
        ) : null}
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
