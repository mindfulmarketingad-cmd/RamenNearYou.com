'use client'

import { useEffect } from 'react'
import { X } from 'lucide-react'
import { getOpenStatusAt, getTodayHoursLabelAt } from '@/lib/hours'
import type { FinderPlace } from '@/lib/finder-index'
import { directionsDataAttrs } from '@/lib/directions'
import { directionsUrl, shopAddress } from '@/lib/finder-spot'

type RankedPlace = FinderPlace & { d?: number | null }

function milesText(place: RankedPlace): string {
  if (typeof place.d !== 'number') return '—'
  const mi = place.d * 0.621371
  if (mi < 0.1) return '< 0.1 mi'
  if (mi < 10) return `${mi.toFixed(1)} mi`
  return `${Math.round(mi)} mi`
}

function statusText(place: RankedPlace, mounted: boolean): string {
  if (!mounted) return '—'
  const status = getOpenStatusAt(place.hr, place.la, place.lo)
  const hours = place.hr ? getTodayHoursLabelAt(place.hr, place.la, place.lo) : 'Hours unavailable'
  if (!status) return hours
  if (status.status === 'closed') return `Closed · ${hours}`
  if (status.status === 'closing-soon') return `Closes in ${status.minutesLeft} min · ${hours}`
  return `Open · ${hours}`
}

export function FinderCompareBar({
  count,
  onCompare,
  onClear,
}: {
  count: number
  onCompare: () => void
  onClear: () => void
}) {
  if (count < 1) return null
  return (
    <div className="finder-compare-bar fixed inset-x-0 bottom-0 z-[1500] border-t border-line/10 bg-white/95 backdrop-blur px-4 py-3">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-ink">Compare ({count})</p>
        <div className="flex gap-2">
          <button type="button" onClick={onClear} className="h-11 px-4 rounded-full border border-line/15 text-sm font-semibold text-ink">
            Clear
          </button>
          <button
            type="button"
            onClick={onCompare}
            disabled={count < 2}
            className="h-11 px-4 rounded-full bg-ink text-white text-sm font-semibold disabled:opacity-40"
          >
            Compare
          </button>
        </div>
      </div>
    </div>
  )
}

export function FinderCompareModal({
  places,
  mounted,
  onClose,
}: {
  places: RankedPlace[]
  mounted: boolean
  onClose: () => void
}) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-[2000] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button type="button" aria-label="Close compare" className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="compare-title" className="relative w-full sm:max-w-5xl max-h-[90vh] overflow-auto rounded-t-2xl sm:rounded-2xl bg-white shadow-2xl p-5">
        <div className="flex items-start justify-between gap-3">
          <h2 id="compare-title" className="font-serif text-2xl font-bold text-ink">Compare shops</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="w-11 h-11 grid place-items-center rounded-full hover:bg-sunken">
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className={`mt-4 grid gap-3 ${places.length === 3 ? 'md:grid-cols-3' : 'md:grid-cols-2'}`}>
          {places.map((place) => (
            <article key={`${place.n}|${place.la}`} className="rounded-2xl border border-line/10 p-4">
              <h3 className="font-semibold text-ink leading-snug">{place.n}</h3>
              <dl className="mt-3 space-y-2 text-sm">
                <div>
                  <dt className="text-ink-faint">Rating</dt>
                  <dd className="text-ink">{place.r != null ? `${place.r.toFixed(1)} · ${place.rc.toLocaleString()} reviews` : 'No rating'}</dd>
                </div>
                <div>
                  <dt className="text-ink-faint">Distance</dt>
                  <dd className="text-ink">{milesText(place)}</dd>
                </div>
                <div>
                  <dt className="text-ink-faint">Today</dt>
                  <dd className="text-ink">{statusText(place, mounted)}</dd>
                </div>
                <div>
                  <dt className="text-ink-faint">Highlights</dt>
                  <dd className="text-ink">{place.tg?.join(', ') || '—'}</dd>
                </div>
                <div>
                  <dt className="text-ink-faint">Amenities</dt>
                  <dd className="text-ink">{place.am?.slice(0, 6).join(', ') || '—'}</dd>
                </div>
              </dl>
              <a
                href={directionsUrl(place)}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 inline-flex h-11 px-4 items-center rounded-full bg-ink text-white text-sm font-semibold"
                {...directionsDataAttrs({ lat: place.la, lng: place.lo, address: shopAddress(place), name: place.n })}
              >
                Directions
              </a>
            </article>
          ))}
        </div>
      </div>
    </div>
  )
}
