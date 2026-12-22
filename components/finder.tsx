'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { LocateFixed, MapPin, Phone, Search, Star, X } from 'lucide-react'
import AdUnit from '@/components/ads/ad-unit'
import { finderListAdSlot } from '@/components/ads/should-place-list-ad'
import { getTodayHoursLabel, isOpenNow } from '@/lib/hours'
import type { FinderPlace } from '@/lib/finder-index'
import { isTopRatedHighlight } from '@/lib/top-rated'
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
  filterLabel,
  milesLabel,
  readQuery,
  runSearch,
  type Geo,
  type QueryRead,
  type SearchPlace,
  type SortKey,
} from '@/lib/search-places'

type FinderMode = 'idle' | 'list' | 'lucky'

const PAGE = 20

const FILTERS: Array<{ key: string; label: string }> = [
  { key: 'spicy-miso', label: 'Spicy' },
  { key: 'tonkotsu', label: 'Tonkotsu' },
  { key: 'miso', label: 'Miso' },
  { key: 'shoyu', label: 'Shoyu' },
  { key: 'vegan', label: 'Vegan' },
  { key: 'vegetarian', label: 'Vegetarian' },
  { key: 'open-now', label: 'Open now' },
  { key: 'rating-45', label: '4.5+ stars' },
  { key: 'budget', label: 'Budget' },
  { key: 'price-2', label: '$$' },
]

const TAGS = new Set(['tonkotsu', 'spicy-miso', 'miso', 'shoyu', 'shio', 'tsukemen', 'tantanmen', 'vegan', 'vegetarian', 'halal', 'open-late', 'mazemen', 'budget', 'price-2', 'delivers', 'takeout'])

const TAG_LABEL: Record<string, string> = {
  'price-2': '$$',
  budget: 'Budget',
}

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

  const ranked = run?.results ?? []
  const visible = ranked.slice(0, shown)
  const selected = openKey == null
    ? null
    : ranked.find((p) => placeKey(p) === openKey)
      ?? (luckyPick && placeKey(luckyPick) === openKey ? luckyPick : null)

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
              <SpotCard
                place={luckyPick}
                miles={prettyMiles(luckyPick)}
                mounted={mounted}
                eager
                onOpen={() => setOpenKey(placeKey(luckyPick))}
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
        <section ref={listRef} id="nearby-list" className="max-w-7xl mx-auto px-4 pt-4 pb-8 scroll-mt-16" aria-live="polite">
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

          <p className="mt-4 text-sm text-ink-soft">
            {`${ranked.length.toLocaleString()} spots · closest first${run?.where ? ` · ${run.where}` : ''}`}
          </p>
          <ul className="mt-3 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 items-stretch">
            {visible.flatMap((place, index) => {
              const adSlot = finderListAdSlot(index, visible.length)
              const items = [
                <li key={placeKey(place)} className="min-w-0">
                  <SpotCard
                    place={place}
                    miles={prettyMiles(place)}
                    mounted={mounted}
                    eager={index < 3}
                    onOpen={() => setOpenKey(placeKey(place))}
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
          <AdUnit placement="content" slotKey="finder-results-end" className="mt-6" />
        </section>
      )}

      {selected && <DetailDrawer place={selected} miles={prettyMiles(selected)} mounted={mounted} onClose={() => setOpenKey(null)} />}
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

function placeKey(p: SearchPlace): string {
  return `${p.n}|${p.c}|${p.s}|${p.z ?? ''}|${p.la}`
}

function prettyMiles(p: SearchPlace & { d?: number | null }): string | null {
  if (typeof p.d !== 'number') return null
  const mi = p.d * 0.621371
  if (mi < 0.1) return '< 0.1 mi'
  return milesLabel(p.d)
}

function SpotCard({
  place,
  miles,
  mounted,
  eager,
  onOpen,
}: {
  place: FinderPlace
  miles: string | null
  mounted: boolean
  eager?: boolean
  onOpen: () => void
}) {
  const open = mounted ? isOpenNow(place.hr) : null
  const hours = mounted && place.hr ? getTodayHoursLabel(place.hr) : null
  const tags = place.k.filter((k) => TAGS.has(k))
  const [expanded, setExpanded] = useState(false)
  const blurb = place.blurb ?? ''
  const long = blurb.length > 140
  const topRated = isTopRatedHighlight(place.r)
  return (
    <article
      className={`finder-card h-full flex flex-col rounded-2xl border p-3 sm:p-4 ${topRated ? 'finder-card-top' : 'border-line/10 bg-white'}`}
      data-top-rated={topRated ? 'true' : 'false'}
    >
      <div className="flex gap-3 min-w-0">
        <SpotPhoto place={place} eager={eager} className="w-[92px] h-[92px] sm:w-28 sm:h-28 rounded-xl shrink-0" />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-semibold text-ink text-lg leading-snug">{place.n}</h2>
            {miles && <p className="text-lg sm:text-xl font-bold text-ink tabular-nums shrink-0">{miles}</p>}
          </div>
          <p className="mt-1 text-sm text-ink-soft flex flex-wrap items-center gap-x-2 gap-y-1">
            {topRated && (
              <span className="finder-top-rated-badge">Top Rated</span>
            )}
            {place.r != null && (
              <span className={topRated ? 'finder-rating-pill' : 'inline-flex items-center gap-1 text-ink'}>
                <Star className={`w-3.5 h-3.5 ${topRated ? 'fill-[#8A6A12] text-[#8A6A12]' : 'fill-brand text-brand'}`} aria-hidden="true" />
                {place.r.toFixed(1)}
                <span className={topRated ? 'finder-rating-reviews' : 'text-ink-soft'}>({place.rc.toLocaleString()} reviews)</span>
              </span>
            )}
            {place.p && <span className="text-ink">{place.p}</span>}
            {open === true && <span className="text-emerald-800">Open now</span>}
            {open === false && <span>Closed now</span>}
          </p>
          {hours && <p className="mt-1 text-sm text-ink-soft">Today: {hours}</p>}
          <p className="mt-1 text-sm text-ink-soft">{place.a || `${place.c}, ${place.s}`}{place.nb ? ` · ${place.nb}` : ''}</p>
          {place.t && <p className={`mt-1 text-xs ${topRated ? 'text-ink-soft' : 'text-ink-faint'}`}>{place.t}</p>}
          {tags.length > 0 && (
            <p className="mt-2 flex flex-wrap gap-1.5">
              {tags.map((key) => (
                <span key={key} className={`text-[11px] uppercase tracking-wide px-2 py-0.5 rounded-full ${topRated ? 'finder-top-rated-tag' : 'bg-sunken text-ink-soft'}`}>{TAG_LABEL[key] ?? filterLabel(key)}</span>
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
        <Action href={directionsUrl(place)}>Directions</Action>
        {place.w && <Action href={place.w}>Website</Action>}
        {place.tel && (
          <a href={`tel:${place.tel.replace(/[^\d+]/g, '')}`} className="h-11 px-4 inline-flex items-center gap-2 rounded-full border border-line/15 text-sm font-semibold text-ink">
            <Phone className="w-4 h-4" aria-hidden="true" />
            {place.tel}
          </a>
        )}
        <button type="button" onClick={onOpen} className="h-11 px-4 rounded-full border border-line/15 text-sm font-semibold text-ink">
          Full hours
        </button>
      </div>
    </article>
  )
}

function Action({ href, children }: { href: string; children: string }) {
  const external = href.startsWith('http')
  return (
    <a href={href} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="h-11 px-4 inline-flex items-center rounded-full bg-ink text-white text-sm font-semibold">
      {children}
    </a>
  )
}

function SpotPhoto({ place, className, eager }: { place: FinderPlace; className: string; eager?: boolean }) {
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

function directionsUrl(place: SearchPlace): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${place.la},${place.lo}`)}`
}

const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

function DetailDrawer({ place, miles, mounted, onClose }: { place: FinderPlace; miles: string | null; mounted: boolean; onClose: () => void }) {
  const closeRef = useRef<HTMLButtonElement>(null)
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
  const open = mounted ? isOpenNow(place.hr) : null
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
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
            {place.a || `${place.c}, ${place.s}`}
            {place.nb ? ` · ${place.nb}` : ''}
          </p>
          <p className="mt-2 text-sm text-ink">
            {place.r != null && <span className="font-semibold">{place.r.toFixed(1)}</span>}
            <span className="text-ink-soft"> · {place.rc.toLocaleString()} reviews</span>
            {open === true && <span className="text-emerald-800"> · Open now</span>}
            {open === false && <span className="text-ink-soft"> · Closed now</span>}
          </p>
          {place.blurb && <p className="mt-4 text-sm leading-relaxed text-ink-soft">{place.blurb}</p>}
          {place.hr && (
            <table className="mt-5 w-full text-sm">
              <tbody>
                {WEEK.map((day) => (
                  <tr key={day} className="border-t border-line/10">
                    <th className="py-1.5 pr-3 text-left font-medium text-ink">{day}</th>
                    <td className="py-1.5 text-ink-soft">{(place.hr?.[day] ?? ['Hours unavailable']).join(', ')}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <div className="mt-5 flex flex-wrap gap-2">
            <Action href={directionsUrl(place)}>Directions</Action>
            {place.w && <Action href={place.w}>Website</Action>}
            {place.tel && (
              <a href={`tel:${place.tel.replace(/[^\d+]/g, '')}`} className="h-11 px-4 inline-flex items-center gap-2 rounded-full border border-line/15 text-sm font-semibold text-ink">
                <Phone className="w-4 h-4" aria-hidden="true" />
                {place.tel}
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
