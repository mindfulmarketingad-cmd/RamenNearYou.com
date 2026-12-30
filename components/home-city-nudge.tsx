'use client'

import { useEffect, useState } from 'react'
import {
  parseVisitorGeoResponse,
  visitorNearmeHref,
  visitorPlaceLabel,
  type VisitorGeoHit,
} from '@/lib/visitor-geo'

export default function HomeCityNudge() {
  const [place, setPlace] = useState<VisitorGeoHit | null>(null)

  useEffect(() => {
    let cancel = false
    fetch('/api/geo', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : { city: null }))
      .then((data: unknown) => {
        if (cancel) return
        setPlace(parseVisitorGeoResponse(data))
      })
      .catch(() => {
        /* Localhost, bots, and blocked requests stay on the empty slot. */
      })
    return () => {
      cancel = true
    }
  }, [])

  const label = place ? visitorPlaceLabel(place.city, place.region) : ''

  return (
    <div
      className="mt-4 min-h-[4.75rem] flex items-start justify-center"
      data-city-nudge=""
      aria-live="polite"
    >
      {place ? (
        <p className="inline-flex max-w-full flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-full border border-line/15 bg-white px-4 py-2 text-sm text-ink-soft">
          <span>Looking for ramen in {label}?</span>
          <a
            href={visitorNearmeHref(place.city, place.region, place.lat, place.lng)}
            className="font-semibold text-brand-ink hover:underline"
          >
            See spots near {place.city} →
          </a>
        </p>
      ) : null}
    </div>
  )
}
