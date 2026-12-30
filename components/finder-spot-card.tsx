'use client'

import { useState } from 'react'
import { Phone, Star } from 'lucide-react'
import FinderShareButton from '@/components/finder-share-button'
import SpotActions from '@/components/plus/spot-actions'
import { getOpenStatusAt, getTodayHoursLabelAt } from '@/lib/hours'
import type { FinderPlace } from '@/lib/finder-index'
import DirectionsLink from '@/components/directions-link'
import { shopAddress } from '@/lib/finder-spot'
import { isTopRatedHighlight } from '@/lib/top-rated'
import { filterLabel, type SearchPlace } from '@/lib/search-places'

const TAGS = new Set(['tonkotsu', 'spicy-miso', 'miso', 'shoyu', 'shio', 'tsukemen', 'tantanmen', 'vegan', 'vegetarian', 'halal', 'open-late', 'quick-lunch', 'mazemen', 'budget', 'price-2', 'delivers', 'takeout'])

const TAG_LABEL: Record<string, string> = {
  'price-2': '$$',
  budget: 'Budget',
  'quick-lunch': 'Quick lunch',
  'open-late': 'Open late',
}

export function prettyMiles(p: SearchPlace & { d?: number | null }, milesLabel: (km: number) => string): string | null {
  if (typeof p.d !== 'number') return null
  const mi = p.d * 0.621371
  if (mi < 0.1) return '< 0.1 mi'
  return milesLabel(p.d)
}

export function SpotPhoto({ place, className, eager }: { place: FinderPlace; className: string; eager?: boolean }) {
  const [ok, setOk] = useState(true)
  if (!place.ph || !ok) {
    return (
      <div className={`${className} bg-sunken grid place-items-center`}>
        <img src="/ramen-bowl.svg" alt="" className="w-10 h-10 opacity-80" />
      </div>
    )
  }
  return (
    <img
      src={place.ph}
      alt={`${place.n} in ${place.c}, ${place.s}`}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setOk(false)}
      className={`${className} object-cover bg-sunken`}
    />
  )
}

export function Action({ href, children }: { href: string; children: string }) {
  const external = href.startsWith('http')
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="h-11 px-4 inline-flex items-center rounded-full bg-ink text-white text-sm font-semibold">
      {children}
    </a>
  )
}

export default function FinderSpotCard({
  place,
  miles,
  mounted,
  eager,
  compareOn,
  compareFull,
  onOpen,
  onCompare,
}: {
  place: FinderPlace
  miles: string | null
  mounted: boolean
  eager?: boolean
  compareOn: boolean
  compareFull: boolean
  onOpen: () => void
  onCompare: () => void
}) {
  const status = mounted ? getOpenStatusAt(place.hr, place.la, place.lo) : null
  const hours = mounted && place.hr ? getTodayHoursLabelAt(place.hr, place.la, place.lo) : null
  const highlight = (place.tg && place.tg.length ? place.tg : place.k.filter((k) => TAGS.has(k)).map((key) => TAG_LABEL[key] ?? filterLabel(key))).slice(0, 3)
  const [expanded, setExpanded] = useState(false)
  const blurb = place.blurb ?? ''
  const long = blurb.length > 140
  const topRated = isTopRatedHighlight(place.r)
  const closing = status?.status === 'closing-soon'
  return (
    <article
      className={`finder-card h-full flex flex-col rounded-2xl border p-3 sm:p-4 ${topRated ? 'finder-card-top' : 'border-line/10 bg-white'}`}
      data-top-rated={topRated ? 'true' : 'false'}
    >
      <div className="flex gap-3 min-w-0">
        <SpotPhoto place={place} eager={eager} className="w-[92px] h-[92px] sm:w-28 sm:h-28 rounded-xl shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-semibold text-ink text-lg leading-snug">
              <button type="button" onClick={onOpen} className="text-left hover:underline">
                {place.n}
              </button>
            </h2>
            {miles && <p className="text-lg sm:text-xl font-bold text-ink tabular-nums shrink-0">{miles}</p>}
          </div>
          <p className="mt-1 text-sm text-ink-soft flex flex-wrap items-center gap-x-2 gap-y-1">
            {topRated && <span className="finder-top-rated-badge">Top Rated</span>}
            {place.r != null && (
              <span className={topRated ? 'finder-rating-pill' : 'inline-flex items-center gap-1 text-ink'}>
                <Star className={`w-3.5 h-3.5 ${topRated ? 'fill-[#8A6A12] text-[#8A6A12]' : 'fill-brand text-brand'}`} aria-hidden="true" />
                {place.r.toFixed(1)}
                <span className={topRated ? 'finder-rating-reviews' : 'text-ink-soft'}>({place.rc.toLocaleString()} reviews)</span>
              </span>
            )}
            {place.p && <span className="text-ink">{place.p}</span>}
            {status?.status === 'open' && <span className="text-emerald-800">Open now</span>}
            {closing && (
              <span className="finder-closes-soon">Closes in {status.minutesLeft} min</span>
            )}
            {status?.status === 'closed' && <span>Closed now</span>}
          </p>
          {hours && <p className="mt-1 text-sm text-ink-soft">Today: {hours}</p>}
          <p className="mt-1 text-sm text-ink-soft">{place.a || `${place.c}, ${place.s}`}{place.nb ? ` · ${place.nb}` : ''}</p>
          {place.t && <p className={`mt-1 text-xs ${topRated ? 'text-ink-soft' : 'text-ink-faint'}`}>{place.t}</p>}
          {highlight.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-1.5">
              {highlight.map((label) => (
                <span key={label} className={`text-[11px] tracking-wide px-2 py-0.5 rounded-full ${topRated ? 'finder-top-rated-tag' : 'bg-sunken text-ink-soft'}`}>{label}</span>
              ))}
            </p>
          )}
        </div>
      </div>
      {blurb && (
        <div className="mt-3">
          <p className="text-sm leading-relaxed text-ink-soft">{expanded || !long ? blurb : `${blurb.slice(0, 140).trim()}…`}</p>
          {long && (
            <button type="button" onClick={() => setExpanded((v) => !v)} className="mt-1 text-sm font-semibold text-brand-ink">
              {expanded ? 'Show less' : 'More details'}
            </button>
          )}
        </div>
      )}
      {expanded && place.rs && (
        <p className="mt-2 text-xs text-ink-soft">
          Rating breakdown: {[5, 4, 3, 2, 1].map((star) => `${star}★ ${(place.rs?.[String(star)] ?? 0).toLocaleString()}`).join(' · ')}
        </p>
      )}
      <div className="mt-auto pt-3 flex flex-wrap gap-2">
        <DirectionsLink
          lat={place.la}
          lng={place.lo}
          address={shopAddress(place)}
          name={place.n}
          className="h-11 px-4 inline-flex items-center rounded-full bg-ink text-white text-sm font-semibold"
        >
          Directions
        </DirectionsLink>
        {place.w && <Action href={place.w}>Website</Action>}
        {place.tel && (
          <a href={`tel:${place.tel.replace(/[^\d+]/g, '')}`} className="h-11 px-4 inline-flex items-center gap-2 rounded-full border border-line/15 text-sm font-semibold text-ink">
            <Phone className="w-4 h-4" aria-hidden="true" />
            {place.tel}
          </a>
        )}
        {place.h && place.h !== '/' ? (
          <a href={place.h} className="h-11 px-4 inline-flex items-center rounded-full border border-line/15 text-sm font-semibold text-ink">
            View details
          </a>
        ) : (
          <button type="button" onClick={onOpen} className="h-11 px-4 rounded-full border border-line/15 text-sm font-semibold text-ink">
            Details
          </button>
        )}
        <button
          type="button"
          aria-pressed={compareOn}
          disabled={!compareOn && compareFull}
          onClick={onCompare}
          className={`h-11 px-4 rounded-full border text-sm font-semibold ${compareOn ? 'bg-ink text-white border-ink' : 'border-line/15 text-ink'} disabled:opacity-40`}
        >
          {compareOn ? 'Comparing' : 'Compare'}
        </button>
        <FinderShareButton place={place} />
        <SpotActions
          name={place.n}
          href={place.h}
          city={place.c}
          stateCode={place.s}
          lat={place.la}
          lng={place.lo}
          compact
        />
      </div>
    </article>
  )
}
