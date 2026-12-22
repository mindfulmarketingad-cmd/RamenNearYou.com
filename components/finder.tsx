'use client'

import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from 'react'
import { LocateFixed, Search, X } from 'lucide-react'
import AdUnit from '@/components/ads/ad-unit'
import { finderListAdSlot } from '@/components/ads/should-place-list-ad'
import { FinderCompareBar, FinderCompareModal } from '@/components/finder-compare'
import FinderDetailDrawer from '@/components/finder-detail-drawer'
import FinderSpotCard, { prettyMiles as formatPrettyMiles } from '@/components/finder-spot-card'
import type { FinderPlace } from '@/lib/finder-index'
import { placeKey } from '@/lib/finder-spot'
import {
  luckyPlaceKey,
  nearbyLuckyPool,
  pickLuckyFromPool,
  rankNearbyPlaces,
  type LuckyRanked,
} from '@/lib/lucky-pick'
import {
  buildGeo,
  correctQuery,
  milesLabel,
  readQuery,
  runSearch,
  type Geo,
  type QueryRead,
  type SearchPlace,
  type SortKey,
} from '@/lib/search-places'

const FinderResultsMap = lazy(() => import('@/components/finder-results-map'))

type FinderMode = 'idle' | 'list' | 'lucky'
type ResultsView = 'list' | 'map'

const PAGE = 20
const COMPARE_MAX = 3

const FILTERS: Array<{ key: string; label: string }> = [
  { key: 'spicy-miso', label: 'Spicy' },
  { key: 'tonkotsu', label: 'Tonkotsu' },
  { key: 'miso', label: 'Miso' },
  { key: 'shoyu', label: 'Shoyu' },
  { key: 'vegan', label: 'Vegan' },
  { key: 'vegetarian', label: 'Vegetarian' },
  { key: 'open-now', label: 'Open now' },
  { key: 'open-late', label: 'Open Late' },
  { key: 'quick-lunch', label: 'Quick Lunch' },
  { key: 'rating-45', label: '4.5+ stars' },
  { key: 'budget', label: 'Budget' },
  { key: 'price-2', label: '$$' },
]

export default function Finder({ total }: { total: number }) {
  const placeId = useId()
  const filterId = useId()
  const listRef = useRef<HTMLElement>(null)
  const wasActive = useRef(false)
  const wasWaiting = useRef(false)
  const [places, setPlaces] = useState<FinderPlace[] | null>(null)
  const [geo, setGeo] = useState<Geo | null>(null)
  const [failed, setFailed] = useState(false)
  const [placeDraft, setPlaceDraft] = useState('')
  const [placeQuery, setPlaceQuery] = useState('')
  const [filterQuery, setFilterQuery] = useState('')
  const [chipsOn, setChipsOn] = useState<string[]>([])
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null)
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState('')
  const [needPlace, setNeedPlace] = useState(false)
  const [sort, setSort] = useState<SortKey | null>(null)
  const [shown, setShown] = useState(PAGE)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [holdUntil, setHoldUntil] = useState(0)
  const [mode, setMode] = useState<FinderMode>('idle')
  const [pendingMode, setPendingMode] = useState<FinderMode>('list')
  const [luckyPick, setLuckyPick] = useState<LuckyRanked<FinderPlace> | null>(null)
  const [resultsView, setResultsView] = useState<ResultsView>('list')
  const [compareKeys, setCompareKeys] = useState<string[]>([])
  const [compareOpen, setCompareOpen] = useState(false)
  const luckySeen = useRef<Set<string>>(new Set())
  const luckyLast = useRef<string | null>(null)
  const luckyRef = useRef<HTMLElement>(null)

  function holdLoader() {
    setHoldUntil(Date.now() + 750)
  }

  useEffect(() => {
    if (!holdUntil) return
    const wait = Math.max(0, holdUntil - Date.now())
    const timer = window.setTimeout(() => setHoldUntil(0), wait)
    return () => window.clearTimeout(timer)
  }, [holdUntil])

  useEffect(() => {
    const q = new URLSearchParams(window.location.search).get('q')
    if (q) {
      setPlaceQuery(q)
      setPlaceDraft(q)
      setMode('list')
    }
    setMounted(true)
    setHydrated(true)
  }, [])

  useEffect(() => {
    let cancel = false
    fetch('/data/finder.json')
      .then((res) => {
        if (!res.ok) throw new Error(String(res.status))
        return res.json() as Promise<{ spots: FinderPlace[] }>
      })
      .then((data) => {
        if (cancel) return
        setPlaces(data.spots)
        setGeo(buildGeo(data.spots))
      })
      .catch(() => {
        if (!cancel) setFailed(true)
      })
    return () => {
      cancel = true
    }
  }, [])

  useEffect(() => {
    if (!hydrated) return
    const shared = placeQuery.trim()
    const next = shared ? `/?q=${encodeURIComponent(shared)}` : '/'
    const current = `${window.location.pathname}${window.location.search}`
    if (current !== next) window.history.replaceState(null, '', next)
  }, [placeQuery, hydrated])

  function resetLucky() {
    luckySeen.current = new Set()
    luckyLast.current = null
    setLuckyPick(null)
  }

  function askLocation(nextMode: FinderMode) {
    setPendingMode(nextMode)
    setLocError('')
    if (origin) {
      holdLoader()
      setMode(nextMode)
      setNeedPlace(false)
      setSort('distance')
      if (nextMode === 'lucky') resetLucky()
      return
    }
    if (!navigator.geolocation) {
      setNeedPlace(true)
      setLocError('This browser cannot share a location. Enter a ZIP code or city instead.')
      return
    }
    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        holdLoader()
        setOrigin({ lat: pos.coords.latitude, lng: pos.coords.longitude })
        setLocating(false)
        setNeedPlace(false)
        setSort('distance')
        setMode(nextMode)
        if (nextMode === 'lucky') resetLucky()
      },
      () => {
        setLocating(false)
        setNeedPlace(true)
        setLocError('Location is blocked. Enter a ZIP code or city instead.')
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    )
  }

  const active = Boolean(origin || placeQuery.trim())

  const read = useMemo(() => {
    if (!geo || !active) return null
    const placeFixed = correctQuery(placeQuery, geo) ?? placeQuery
    const filterFixed = correctQuery(filterQuery, geo) ?? filterQuery
    const placeRead = readQuery(placeFixed, geo)
    const filterRead = readQuery(filterFixed, geo)
    const merged: QueryRead = {
      ...filterRead,
      filters: [...new Set([...placeRead.filters, ...filterRead.filters, ...chipsOn.filter((k) => k !== 'rating-45')])],
      place: filterRead.place ?? placeRead.place,
      nearMe: filterRead.nearMe || placeRead.nearMe || Boolean(origin),
      nameWords: [...filterRead.nameWords, ...placeRead.nameWords.filter((w) => !filterRead.nameWords.includes(w))],
      wantsBest: filterRead.wantsBest || placeRead.wantsBest,
      minRating: Math.max(filterRead.minRating ?? 0, placeRead.minRating ?? 0, chipsOn.includes('rating-45') ? 4.5 : 0) || null,
      unknownZip: filterRead.unknownZip ?? placeRead.unknownZip,
    }
    return { placeFixed, filterFixed, read: merged }
  }, [geo, active, placeQuery, filterQuery, chipsOn, origin])

  useEffect(() => {
    setShown(PAGE)
  }, [placeQuery, filterQuery, chipsOn, origin, sort])

  const holding = holdUntil > Date.now()
  const waiting = locating || holding || (active && (!places || !geo) && !failed)

  useEffect(() => {
    if (waiting) {
      document.getElementById('slurp-loader')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    } else if (active && (wasWaiting.current || !wasActive.current)) {
      const target = mode === 'lucky' ? luckyRef.current : listRef.current
      target?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
    wasWaiting.current = waiting
    wasActive.current = active
  }, [active, waiting, mode])
  const run = useMemo(() => {
    if (!active || !places || !read) return null
    const sortKey: SortKey = sort ?? 'distance'
    return runSearch(places, read.read, { filters: read.read.filters, sort: sortKey, user: origin })
  }, [active, places, read, sort, origin])

  const ranked = (run?.results ?? []) as Array<FinderPlace & { d: number | null; score: number }>
  const visible = ranked.slice(0, shown)
  const selected = openKey == null
    ? null
    : ranked.find((p) => placeKey(p) === openKey)
      ?? (luckyPick && placeKey(luckyPick) === openKey ? luckyPick : null)
  const comparePlaces = compareKeys.flatMap((key) => {
    const found = ranked.find((p) => placeKey(p) === key) ?? (luckyPick && placeKey(luckyPick) === key ? luckyPick : null)
    return found ? [found] : []
  })

  const notes = [...(run?.notes ?? [])]
  if (read && read.filterFixed && read.filterFixed !== filterQuery.trim().toLowerCase() && filterQuery.trim()) {
    notes.unshift(`Showing results for “${read.filterFixed}”.`)
  }
  if (failed && active) notes.push('The full list did not load. Refresh the page and try again.')

  function reset() {
    setPlaceQuery('')
    setPlaceDraft('')
    setFilterQuery('')
    setChipsOn([])
    setOrigin(null)
    setSort(null)
    setLocError('')
    setNeedPlace(false)
    setOpenKey(null)
    setMode('idle')
    setPendingMode('list')
    setResultsView('list')
    setCompareKeys([])
    setCompareOpen(false)
    resetLucky()
  }

  const luckyCenter = origin ?? run?.center ?? null

  function spinLucky() {
    if (!places || !luckyCenter) return
    const pool = nearbyLuckyPool(rankNearbyPlaces(places, luckyCenter))
    const next = pickLuckyFromPool(pool, luckySeen.current, luckyPlaceKey, Math.random, luckyLast.current)
    if (!next) {
      setLuckyPick(null)
      return
    }
    luckySeen.current = next.seen
    luckyLast.current = luckyPlaceKey(next.pick)
    setLuckyPick(next.pick)
  }

  useEffect(() => {
    if (mode !== 'lucky' || waiting || !places || !luckyCenter || luckyPick) return
    spinLucky()
    // Pick once the nearby center and listing index are ready.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, waiting, places, luckyCenter, luckyPick])

  function toggleChip(key: string) {
    setChipsOn((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]))
  }

  function toggleCompare(key: string) {
    setCompareKeys((list) => {
      if (list.includes(key)) return list.filter((k) => k !== key)
      if (list.length >= COMPARE_MAX) return list
      return [...list, key]
    })
  }

  function milesFor(place: SearchPlace & { d?: number | null }) {
    return formatPrettyMiles(place, milesLabel)
  }

  return (
    <>
      <section className={active ? 'px-4 pt-8 pb-2' : 'min-h-[calc(100svh-3.5rem)] px-4 flex flex-col items-center justify-center text-center'}>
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
            {locating && pendingMode === 'list' ? 'Finding you…' : origin ? 'Update my location' : 'Find Ramen'}
          </button>
          <button
            type="button"
            id="feeling-lucky"
            onClick={() => askLocation('lucky')}
            className="mt-3 w-full h-12 sm:h-14 rounded-full border border-line/20 bg-white text-ink text-base sm:text-lg font-semibold inline-flex items-center justify-center hover:bg-sunken"
          >
            {locating && pendingMode === 'lucky' ? 'Picking a nearby shop…' : "I'm Feeling Lucky"}
          </button>
          {locError && <p className="mt-3 text-sm text-ink-soft" role="status">{locError}</p>}
          {needPlace && (
            <form
              className="mt-4 flex gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                const next = placeDraft.trim()
                if (!next) return
                setPlaceQuery(next)
                setSort('distance')
                setMode(pendingMode === 'lucky' ? 'lucky' : 'list')
                if (pendingMode === 'lucky') resetLucky()
                holdLoader()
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
          {waiting && <SlurpLoader locating={locating} />}
        </div>
      </section>

      {active && !waiting && mode === 'lucky' && (
        <section ref={luckyRef} id="lucky-spotlight" className="max-w-3xl mx-auto px-4 pt-4 pb-8 scroll-mt-16" aria-live="polite">
          <p className="text-sm text-ink-soft text-center">
            {luckyPick
              ? `A nearby shop, picked at random${run?.where ? ` · ${run.where}` : ''}`
              : 'No nearby ramen shop to spotlight. Try See all nearby or another ZIP.'}
          </p>
          {luckyPick && (
            <div className="mt-4 mx-auto w-full max-w-xl">
              <FinderSpotCard
                place={luckyPick}
                miles={milesFor(luckyPick)}
                mounted={mounted}
                eager
                compareOn={compareKeys.includes(placeKey(luckyPick))}
                compareFull={compareKeys.length >= COMPARE_MAX}
                onOpen={() => setOpenKey(placeKey(luckyPick))}
                onCompare={() => toggleCompare(placeKey(luckyPick))}
              />
            </div>
          )}
          <div className="mt-4 flex flex-col sm:flex-row gap-2 justify-center">
            <button
              type="button"
              id="lucky-try-another"
              onClick={() => spinLucky()}
              className="h-12 px-5 rounded-full bg-ink text-white font-semibold"
            >
              Try another
            </button>
            <button
              type="button"
              id="lucky-see-all"
              onClick={() => setMode('list')}
              className="h-12 px-5 rounded-full border border-line/20 bg-white font-semibold text-ink"
            >
              See all nearby
            </button>
          </div>
          <div className="mt-3 text-center">
            <button type="button" onClick={reset} className="h-9 px-3 rounded-full text-sm text-ink-soft">
              Start over
            </button>
          </div>
          <AdUnit placement="content" slotKey="finder-lucky-end" className="mt-6" />
        </section>
      )}

      {active && !waiting && mode !== 'lucky' && (
        <section ref={listRef} id="nearby-list" className={`max-w-7xl mx-auto px-4 pt-4 scroll-mt-16 ${compareKeys.length ? 'pb-28' : 'pb-8'}`} aria-live="polite">
          <div className="sticky top-14 z-30 -mx-4 px-4 py-3 bg-surface/95 backdrop-blur border-b border-line/10">
            <form role="search" onSubmit={(e) => e.preventDefault()} className="flex items-center h-12 px-4 gap-2 rounded-full bg-white border border-line/15">
              <Search className="w-4 h-4 text-ink-faint shrink-0" aria-hidden="true" />
              <label htmlFor={filterId} className="sr-only">Filter nearby ramen</label>
              <input
                id={filterId}
                value={filterQuery}
                onChange={(e) => setFilterQuery(e.target.value)}
                placeholder="Filter: spicy, tonkotsu, vegan, open now"
                autoComplete="off"
                className="flex-1 min-w-0 bg-transparent outline-none text-ink text-base placeholder:text-ink-faint"
              />
              {filterQuery && (
                <button type="button" aria-label="Clear filter" onClick={() => setFilterQuery('')} className="w-10 h-10 grid place-items-center rounded-full text-ink-faint">
                  <X className="w-4 h-4" />
                </button>
              )}
            </form>
            <div className="mt-2 flex flex-wrap gap-2">
              {FILTERS.map((item) => {
                const on = chipsOn.includes(item.key) || Boolean(read?.read.filters.includes(item.key))
                return (
                  <button
                    key={item.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => toggleChip(item.key)}
                    className={`h-9 px-3 rounded-full text-sm border shrink-0 ${on ? 'bg-ink text-white border-ink' : 'bg-white text-ink border-line/15'}`}
                  >
                    {item.label}
                  </button>
                )
              })}
              <button type="button" onClick={reset} className="h-9 px-3 rounded-full text-sm text-ink-soft shrink-0">
                Start over
              </button>
            </div>
          </div>

          {notes.length > 0 && (
            <div className="mt-4 rounded-2xl bg-brand/10 border border-brand/25 px-4 py-3 text-sm text-ink" role="status">
              {notes.map((note) => <p key={note}>{note}</p>)}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">
              {`${ranked.length.toLocaleString()} spots · closest first${run?.where ? ` · ${run.where}` : ''}`}
            </p>
            <div className="inline-flex rounded-full border border-line/15 bg-white p-1" role="group" aria-label="Results view">
              <button
                type="button"
                aria-pressed={resultsView === 'list'}
                onClick={() => setResultsView('list')}
                className={`h-9 px-4 rounded-full text-sm font-semibold ${resultsView === 'list' ? 'bg-ink text-white' : 'text-ink'}`}
              >
                List
              </button>
              <button
                type="button"
                aria-pressed={resultsView === 'map'}
                onClick={() => setResultsView('map')}
                className={`h-9 px-4 rounded-full text-sm font-semibold ${resultsView === 'map' ? 'bg-ink text-white' : 'text-ink'}`}
              >
                Map
              </button>
            </div>
          </div>
          {resultsView === 'map' ? (
            <Suspense fallback={<div className="mt-3 h-[70vh] min-h-[360px] rounded-2xl border border-line/10 bg-sunken grid place-items-center text-sm text-ink-soft">Loading map…</div>}>
              <FinderResultsMap places={ranked} onOpen={setOpenKey} />
            </Suspense>
          ) : (
            <>
              <ul className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-stretch">
                {visible.flatMap((place, index) => {
                  const adSlot = finderListAdSlot(index, visible.length)
                  const key = placeKey(place)
                  const items = [
                    <li key={key} className="min-w-0">
                      <FinderSpotCard
                        place={place}
                        miles={milesFor(place)}
                        mounted={mounted}
                        eager={index < 3}
                        compareOn={compareKeys.includes(key)}
                        compareFull={compareKeys.length >= COMPARE_MAX}
                        onOpen={() => setOpenKey(key)}
                        onCompare={() => toggleCompare(key)}
                      />
                    </li>,
                  ]
                  if (adSlot != null) {
                    items.push(
                      <li key={`finder-feed-${adSlot}`} className="finder-ad-slot col-span-full">
                        <AdUnit placement="feed" slotKey={`finder-feed-${adSlot}`} />
                      </li>,
                    )
                  }
                  return items
                })}
              </ul>
              {shown < ranked.length && (
                <button type="button" onClick={() => setShown((n) => n + PAGE)} className="mt-4 h-12 w-full rounded-full border border-line/15 bg-white font-semibold text-ink">
                  Show more
                </button>
              )}
            </>
          )}
          <AdUnit placement="content" slotKey="finder-results-end" className="mt-6" />
        </section>
      )}

      {selected && <FinderDetailDrawer place={selected} miles={milesFor(selected)} mounted={mounted} onClose={() => setOpenKey(null)} />}
      <FinderCompareBar
        count={comparePlaces.length}
        onClear={() => { setCompareKeys([]); setCompareOpen(false) }}
        onCompare={() => setCompareOpen(true)}
      />
      {compareOpen && comparePlaces.length >= 2 && (
        <FinderCompareModal places={comparePlaces} mounted={mounted} onClose={() => setCompareOpen(false)} />
      )}
    </>
  )
}

function SlurpLoader({ locating }: { locating: boolean }) {
  return (
    <div id="slurp-loader" className="max-w-md mx-auto px-4 py-8 text-center" role="status" aria-live="polite">
      <svg viewBox="0 0 160 120" className="w-36 h-28 mx-auto" aria-hidden="true">
        <g className="slurp-steam" fill="none" stroke="#B57F50" strokeWidth="2.5" strokeLinecap="round">
          <path d="M58 28c0-8 8-8 8-16" />
          <path d="M78 26c0-9 8-9 8-18" />
          <path d="M98 28c0-8 8-8 8-16" />
        </g>
        <g className="slurp-sticks" fill="none" stroke="#1E2026" strokeWidth="3" strokeLinecap="round">
          <path d="M96 18 L118 62" />
          <path d="M108 14 L124 60" />
        </g>
        <g className="slurp-noodles" fill="none" stroke="#E7C27A" strokeWidth="3" strokeLinecap="round">
          <path d="M62 70c8-10 6-22 16-28" />
          <path d="M72 72c6-12 4-24 14-32" />
          <path d="M82 72c4-10 8-22 16-30" />
        </g>
        <path d="M36 68h88c0 22-18 36-44 36S36 90 36 68z" fill="#F4EFE8" stroke="#1E2026" strokeWidth="3" />
        <path d="M42 68h76" stroke="#B57F50" strokeWidth="4" strokeLinecap="round" />
        <ellipse cx="80" cy="104" rx="28" ry="4" fill="#1E2026" opacity="0.08" />
      </svg>
      <p className="mt-2 text-base font-medium text-ink">
        {locating ? 'Slurping up the closest ramen spots…' : 'Slurping up the closest ramen spots…'}
      </p>
    </div>
  )
}
