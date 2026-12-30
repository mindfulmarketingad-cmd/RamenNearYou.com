'use client'

import { useEffect, useId, useState } from 'react'
import { LocateFixed } from 'lucide-react'
import HomeCityNudge from '@/components/home-city-nudge'
import { goNearme, type NearmeMode } from '@/lib/nearme-session'

export default function Finder({ total }: { total: number }) {
  const placeId = useId()
  const [placeDraft, setPlaceDraft] = useState('')
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState('')
  const [needPlace, setNeedPlace] = useState(false)
  const [pendingMode, setPendingMode] = useState<NearmeMode>('list')

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')?.trim()
    if (q) window.location.replace(`/nearme?q=${encodeURIComponent(q)}`)
  }, [])

  function askLocation(nextMode: NearmeMode) {
    setPendingMode(nextMode)
    setLocError('')
    if (!navigator.geolocation) {
      setNeedPlace(true)
      setLocError('This browser cannot share a location. Enter a ZIP code or city instead.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        goNearme({
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
          mode: nextMode,
        })
      },
      () => {
        setLocating(false)
        setNeedPlace(true)
        setLocError('Location is blocked. Enter a ZIP code or city instead.')
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    )
  }

  function submitPlace(raw: string) {
    const next = raw.trim()
    if (!next) return
    goNearme({ q: next, mode: pendingMode })
  }

  return (
    <section className="min-h-[calc(100svh-3.5rem)] px-4 flex flex-col items-center justify-center text-center">
      <div className="w-full max-w-3xl mx-auto">
        <h1 className="font-serif font-bold text-ink leading-none tracking-tight whitespace-nowrap text-[clamp(1.35rem,6.1vw,3.35rem)]">
          Find Ramen Near Me
        </h1>
        <p className="mt-3 text-ink-soft text-base sm:text-lg">
          {total.toLocaleString()} shops. Closest first.
        </p>
        <div className="w-full max-w-md mx-auto">
          <button
            type="button"
            id="use-my-location"
            onClick={() => askLocation('list')}
            className="mt-8 w-full h-[4.5rem] sm:h-20 rounded-full bg-ink text-white text-xl sm:text-2xl font-semibold shadow-[0_12px_40px_rgba(30,32,38,0.18)] inline-flex items-center justify-center gap-3 hover:bg-ink-mid"
          >
            <LocateFixed className={`w-7 h-7 ${locating && pendingMode === 'list' ? 'animate-spin' : ''}`} aria-hidden="true" />
            {locating && pendingMode === 'list' ? 'Finding you…' : 'Find Ramen'}
          </button>
          <button
            type="button"
            id="feeling-lucky"
            onClick={() => askLocation('lucky')}
            className="mt-3 w-full h-12 sm:h-14 rounded-full border border-line/20 bg-white text-ink text-base sm:text-lg font-semibold inline-flex items-center justify-center hover:bg-sunken"
          >
            {locating && pendingMode === 'lucky' ? 'Picking a nearby shop…' : "I'm Feeling Lucky"}
          </button>
          <HomeCityNudge />
          {locError && <p className="mt-3 text-sm text-ink-soft" role="status">{locError}</p>}
          {needPlace && (
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                submitPlace(placeDraft)
              }}
            >
              <label htmlFor={placeId} className="sr-only">ZIP code or city</label>
              <input
                id={placeId}
                value={placeDraft}
                onChange={(e) => setPlaceDraft(e.target.value)}
                placeholder="ZIP code or city"
                autoComplete="postal-code"
                enterKeyHint="search"
                className="flex-1 min-w-0 h-12 px-4 rounded-full bg-white border border-line/15 text-ink text-base outline-none focus:border-ink"
              />
              <button type="submit" className="h-12 px-5 rounded-full border border-line/20 bg-white font-semibold text-ink shrink-0">
                Go
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}
