'use client'

import Link from 'next/link'
import MapFrame from '@/components/map/map-frame'
import PlusCtaButton from '@/components/plus/plus-cta-button'
import { usePlus } from '@/components/plus/plus-provider'
import { passportBadges } from '@/lib/plus-storage'
import type { MapPin } from '@/lib/map-pages'

export default function PlusPassportClient() {
  const { plus, passport } = usePlus()
  const badges = passportBadges(passport)
  const pins: MapPin[] = passport
    .filter((spot) => spot.lat != null && spot.lng != null)
    .map((spot) => ({
      name: spot.name,
      href: spot.href,
      city: spot.city,
      citySlug: spot.city.toLowerCase().replace(/\s+/g, '-'),
      stateCode: spot.stateCode,
      lat: spot.lat as number,
      lng: spot.lng as number,
      rating: null,
      reviewCount: 0,
      hours: null,
      vegan: false,
    }))

  if (!plus) {
    return (
      <div className="mt-4">
        <p className="text-ink-soft">The Ramen Passport is part of Ramen Near You Plus.</p>
        <PlusCtaButton className="mt-4 inline-flex h-12 px-6 items-center justify-center rounded-full bg-brand text-white font-semibold" />
      </div>
    )
  }

  return (
    <div className="mt-4">
      <p className="text-ink-soft">
        {passport.length} {passport.length === 1 ? 'shop' : 'shops'} tried
        {' · '}
        {(() => {
          const states = new Set(passport.map((spot) => spot.stateCode)).size
          return `${states} ${states === 1 ? 'state' : 'states'}`
        })()}
      </p>

      <ul className="mt-4 flex flex-wrap gap-2">
        {badges.map((badge) => (
          <li
            key={badge.id}
            className={`h-9 px-3 rounded-full text-sm inline-flex items-center border ${
              badge.earned ? 'bg-ink text-white border-ink' : 'bg-white text-ink-soft border-line/15'
            }`}
          >
            {badge.label}
          </li>
        ))}
      </ul>

      {pins.length > 0 ? (
        <div className="mt-6">
          <MapFrame pins={pins} cluster={pins.length >= 40} ariaLabel="Map of ramen shops you have tried" />
        </div>
      ) : (
        <p className="mt-6 text-sm text-ink-soft">Tried shops with coordinates appear on this map.</p>
      )}

      {passport.length === 0 ? (
        <p className="mt-6 text-ink-soft">No check-ins yet. Tap Tried it on a listing.</p>
      ) : (
        <ol className="mt-6 space-y-2">
          {passport.map((spot) => (
            <li key={spot.key} className="rounded-xl border border-line/10 bg-white px-4 py-3">
              <Link href={spot.href} className="font-semibold text-ink hover:text-brand-ink hover:underline">
                {spot.name}
              </Link>
              <p className="text-sm text-ink-soft">{spot.city}, {spot.stateCode}</p>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}
