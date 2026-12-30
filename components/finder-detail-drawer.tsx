'use client'

import { useEffect, useRef, useState } from 'react'
import { MapPin, Phone, X } from 'lucide-react'
import FinderShareButton from '@/components/finder-share-button'
import DirectionsLink from '@/components/directions-link'
import { Action, SpotPhoto } from '@/components/finder-spot-card'
import { getOpenStatusAt, todayNameAt } from '@/lib/hours'
import type { FinderPlace } from '@/lib/finder-index'
import {
  copyText,
  googleReviewsUrl,
  shopAddress,
} from '@/lib/finder-spot'

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function statusLabel(place: FinderPlace, mounted: boolean): string | null {
  if (!mounted) return null
  const status = getOpenStatusAt(place.hr, place.la, place.lo)
  if (!status) return null
  if (status.status === 'closed') return 'Closed'
  if (status.status === 'closing-soon') return `Closes soon · ${status.closesAt}`
  return status.closesAt === 'midnight' ? 'Open' : `Open · closes ${status.closesAt}`
}

export default function FinderDetailDrawer({
  place,
  miles,
  mounted,
  onClose,
}: {
  place: FinderPlace
  miles: string | null
  mounted: boolean
  onClose: () => void
}) {
  const closeRef = useRef<HTMLButtonElement>(null)
  const [copied, setCopied] = useState(false)
  const today = mounted ? todayNameAt(place.la, place.lo) : null
  const live = statusLabel(place, mounted)
  const address = shopAddress(place)

  useEffect(() => {
    closeRef.current?.focus()
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = prev
    }
  }, [onClose])

  async function copyAddress() {
    const ok = await copyText(address)
    if (!ok) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <div className="fixed inset-0 z-[2000] flex justify-end">
      <button type="button" aria-label="Close details" className="absolute inset-0 bg-ink/40" onClick={onClose} />
      <div role="dialog" aria-modal="true" aria-labelledby="spot-title" className="finder-drawer relative h-full w-full sm:max-w-md bg-white shadow-2xl overflow-y-auto">
        <SpotPhoto place={place} eager className="w-full h-52" />
        <div className="p-5 pb-10">
          <div className="flex items-start justify-between gap-3">
            <h2 id="spot-title" className="font-serif text-2xl font-bold text-ink leading-tight">{place.n}</h2>
            <button ref={closeRef} type="button" onClick={onClose} aria-label="Close" className="w-11 h-11 grid place-items-center rounded-full hover:bg-sunken shrink-0">
              <X className="w-5 h-5" />
            </button>
          </div>
          {miles && <p className="mt-2 text-xl font-bold text-ink">{miles} away</p>}
          <p className="mt-2 text-sm text-ink-soft flex items-start gap-2">
            <MapPin className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span className="flex-1">{address}{place.nb ? ` · ${place.nb}` : ''}</span>
            <button type="button" onClick={() => void copyAddress()} className="shrink-0 text-sm font-semibold text-brand-ink">
              {copied ? 'Copied!' : 'Copy Address'}
            </button>
          </p>
          <p className="mt-2 text-sm text-ink">
            {place.r != null && <span className="font-semibold">{place.r.toFixed(1)}</span>}
            <span className="text-ink-soft"> · {place.rc.toLocaleString()} reviews</span>
            {live && <span className={live.startsWith('Closed') ? 'text-ink-soft' : live.startsWith('Closes') ? 'text-amber-800' : 'text-emerald-800'}> · {live}</span>}
          </p>
          {place.tg && place.tg.length > 0 && (
            <p className="mt-3 flex flex-wrap gap-1.5">
              {place.tg.map((label) => (
                <span key={label} className="text-[11px] tracking-wide px-2 py-0.5 rounded-full bg-sunken text-ink-soft">{label}</span>
              ))}
            </p>
          )}
          {place.blurb && <p className="mt-4 text-sm leading-relaxed text-ink-soft">{place.blurb}</p>}
          {place.am && place.am.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-semibold text-ink">Amenities</h3>
              <p className="mt-2 flex flex-wrap gap-1.5">
                {place.am.map((label) => (
                  <span key={label} className="text-[11px] tracking-wide px-2 py-0.5 rounded-full border border-line/10 text-ink-soft">{label}</span>
                ))}
              </p>
            </div>
          )}
          {place.hr && (
            <table className="mt-5 w-full text-sm">
              <tbody>
                {WEEK.map((day) => {
                  const isToday = day === today
                  return (
                    <tr key={day} className={`border-t border-line/10 ${isToday ? 'bg-sunken/80' : ''}`}>
                      <th className={`py-1.5 pr-3 text-left ${isToday ? 'font-bold text-ink' : 'font-medium text-ink'}`}>
                        {day}{isToday ? ' · Today' : ''}
                      </th>
                      <td className={`py-1.5 ${isToday ? 'text-ink font-medium' : 'text-ink-soft'}`}>{(place.hr?.[day] ?? ['Hours unavailable']).join(', ')}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <DirectionsLink
              lat={place.la}
              lng={place.lo}
              address={shopAddress(place)}
              name={place.n}
              className="h-11 px-4 inline-flex items-center rounded-full bg-ink text-white text-sm font-semibold"
            >
              Directions
            </DirectionsLink>
            {place.tel && (
              <a href={`tel:${place.tel.replace(/[^\d+]/g, '')}`} className="h-11 px-4 inline-flex items-center gap-2 rounded-full border border-line/15 text-sm font-semibold text-ink">
                <Phone className="w-4 h-4" aria-hidden="true" />
                Call
              </a>
            )}
            {place.w && <Action href={place.w}>Website</Action>}
            {place.menu && <Action href={place.menu}>Menu</Action>}
            {place.h && place.h !== '/' ? <Action href={place.h}>View details</Action> : null}
            <Action href={googleReviewsUrl(place)}>Read Google Reviews</Action>
            <FinderShareButton place={place} className="h-11 px-4 inline-flex items-center gap-2 rounded-full border border-line/15 text-sm font-semibold text-ink" />
          </div>
        </div>
      </div>
    </div>
  )
}
