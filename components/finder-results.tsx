'use client'

import { lazy, Suspense, useEffect, useId, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { ChevronDown, ChevronUp, LocateFixed, Lock, Search, X } from 'lucide-react'
import AdUnit from '@/components/ads/ad-unit'
import PlusFilterBar from '@/components/plus/plus-filter-bar'
import { usePlus } from '@/components/plus/plus-provider'
import { listingMatchesPlusFilters, type PlusFilterId } from '@/lib/plus-filters'
import { finderListAdSlot } from '@/components/ads/should-place-list-ad'
import { FinderCompareBar, FinderCompareModal } from '@/components/finder-compare'
import FinderDetailDrawer from '@/components/finder-detail-drawer'
import FinderSlurpLoader from '@/components/finder-slurp-loader'
import FinderSpotCard, { prettyMiles as formatPrettyMiles } from '@/components/finder-spot-card'
import type { FinderPlace } from '@/lib/finder-index'
import {
  FINDER_FILTERS_HIDDEN_KEY,
  FINDER_FILTERS_PANEL_ID,
  countActiveFinderFilters,
  finderFiltersToggleLabel,
  readFinderFiltersHidden,
  writeFinderFiltersHidden,
} from '@/lib/finder-filters-ui'
import { placeKey } from '@/lib/finder-spot'
import {
  luckyPlaceKey,
  nearbyLuckyPool,
  pickLuckyFromPool,
  rankNearbyPlaces,
  type LuckyRanked,
} from '@/lib/lucky-pick'
import {
  clearNearmeSession,
  goNearme,
  isNearmeMode,
  nearmeHref,
  parseNearmeCoords,
  readNearmeSession,
  type NearmeMode,
} from '@/lib/nearme-session'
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

function startOver() {
  clearNearmeSession()
  window.location.assign('/')
}

export default function FinderResults() {
  const placeId = useId()
  const filterId = useId()
  const [places, setPlaces] = useState<FinderPlace[] | null>(null)
  const [geo, setGeo] = useState<Geo | null>(null)
  const [failed, setFailed] = useState(false)
  const [placeDraft, setPlaceDraft] = useState('')
  const [placeQuery, setPlaceQuery] = useState('')
  const [filterQuery, setFilterQuery] = useState('')
  const [chipsOn, setChipsOn] = useState<string[]>([])
  const [origin, setOrigin] = useState<{ lat: number; lng: number } | null>(null)
  const [originLabel, setOriginLabel] = useState('')
  const [originFromUrl, setOriginFromUrl] = useState(false)
  const [locating, setLocating] = useState(false)
  const [locError, setLocError] = useState('')
  const [sort, setSort] = useState<SortKey | null>(null)
  const [shown, setShown] = useState(PAGE)
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [mounted, setMounted] = useState(false)
  const [hydrated, setHydrated] = useState(false)
  const [mode, setMode] = useState<NearmeMode>('list')
  const [pendingMode, setPendingMode] = useState<NearmeMode>('list')
  const [luckyPick, setLuckyPick] = useState<LuckyRanked<FinderPlace> | null>(null)
  const [resultsView, setResultsView] = useState<ResultsView>('list')
  const [compareKeys, setCompareKeys] = useState<string[]>([])
  const [compareOpen, setCompareOpen] = useState(false)
  const [filtersHidden, setFiltersHidden] = useState(false)
  const [plusFilters, setPlusFilters] = useState<PlusFilterId[]>([])
  const { plus, requirePlus } = usePlus()
  const luckySeen = useRef<Set<string>>(new Set())
  const luckyLast = useRef<string | null>(null)
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const q = params.get('q')?.trim() ?? ''
    const urlMode = params.get('mode')
    const urlCoords = parseNearmeCoords(params.get('lat'), params.get('lng'))
    const urlLabel = params.get('label')?.trim() ?? ''
    const stored = readNearmeSession()
    const nextMode: NearmeMode = isNearmeMode(urlMode) ? urlMode : stored?.mode ?? 'list'
    setMode(nextMode)
    setPendingMode(nextMode)
    if (urlCoords) {
      setOrigin(urlCoords)
      setOriginLabel(urlLabel)
      setOriginFromUrl(true)
      setSort('distance')
      if (urlLabel) setPlaceDraft(urlLabel)
    } else if (q) {
      setPlaceQuery(q)
      setPlaceDraft(q)
    } else if (stored?.q) {
      setPlaceQuery(stored.q)
      setPlaceDraft(stored.q)
    }
    if (!urlCoords && stored?.lat != null && stored.lng != null && !q) {
      setOrigin({ lat: stored.lat, lng: stored.lng })
      setSort('distance')
    }
    try {
      setFiltersHidden(readFinderFiltersHidden(sessionStorage.getItem(FINDER_FILTERS_HIDDEN_KEY)))
    } catch {
      /* Private mode can block sessionStorage. */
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
    const next = originFromUrl && origin
      ? nearmeHref({ lat: origin.lat, lng: origin.lng, label: originLabel, mode })
      : nearmeHref({ q: placeQuery, mode })
    const current = `${window.location.pathname}${window.location.search}`
    if (current !== next) window.history.replaceState(null, '', next)
  }, [placeQuery, mode, hydrated, originFromUrl, origin, originLabel])

  function resetLucky() {
    luckySeen.current = new Set()
    luckyLast.current = null
    setLuckyPick(null)
  }

  function askLocation(nextMode: NearmeMode) {
    setPendingMode(nextMode)
    setLocError('')
    if (!navigator.geolocation) {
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
    return { placeFixed, filterFixed, read: merged, filterNameWords: filterRead.nameWords }
  }, [geo, active, placeQuery, filterQuery, chipsOn, origin])

  useEffect(() => {
    setShown(PAGE)
  }, [placeQuery, filterQuery, chipsOn, origin, sort])

  const waiting = locating || (active && (!places || !geo) && !failed) || !hydrated

  const run = useMemo(() => {
    if (!active || !places || !read) return null
    const sortKey: SortKey = sort ?? 'distance'
    return runSearch(places, read.read, { filters: read.read.filters, sort: sortKey, user: origin })
  }, [active, places, read, sort, origin])

  const rankedAll = (run?.results ?? []) as Array<FinderPlace & { d: number | null; score: number }>
  const ranked = plus
    ? rankedAll.filter((place) => listingMatchesPlusFilters({
        name: place.n,
        text: `${place.n} ${place.blurb ?? ''} ${place.q ?? ''} ${place.t ?? ''}`,
        rating: place.r,
        reviewCount: place.rc,
        priceRange: place.p,
        phone: place.tel,
        website: place.w,
        hours: place.hr,
        veganOptions: place.k.includes('vegan'),
        lat: place.la,
        lng: place.lo,
      }, plusFilters))
    : rankedAll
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

  const luckyCenter = origin ?? run?.center ?? null
  const activeFilterCount = countActiveFinderFilters({
    chipsOn,
    appliedFilters: read?.read.filters ?? [],
    minRating: read?.read.minRating ?? null,
    filterQuery,
    filterNameWords: read?.filterNameWords ?? [],
  })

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
    if (!requirePlus()) return
    setChipsOn((list) => (list.includes(key) ? list.filter((k) => k !== key) : [...list, key]))
  }

  function setFiltersHiddenPersist(hidden: boolean) {
    setFiltersHidden(hidden)
    try {
      sessionStorage.setItem(FINDER_FILTERS_HIDDEN_KEY, writeFinderFiltersHidden(hidden))
    } catch {
      /* Private mode can block sessionStorage. */
    }
  }

  function clearFinderFilters() {
    setChipsOn([])
    setPlusFilters([])
    setFilterQuery('')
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

  if (!hydrated || (active && waiting)) {
    return (
      <section className="px-4 pt-10 pb-8">
        <div className="w-full max-w-3xl mx-auto text-center">
          <h1 className="font-serif font-bold text-ink text-3xl sm:text-4xl">Nearby ramen</h1>
          <FinderSlurpLoader locating={locating || !hydrated} />
        </div>
        <div className="max-w-3xl mx-auto mt-10">
          <AdUnit placement="content" slotKey="nearme-loading" />
        </div>
      </section>
    )
  }

  if (!active) {
    return (
      <section className="min-h-[calc(100svh-3.5rem)] px-4 flex flex-col items-center justify-center text-center">
        <div className="w-full max-w-md mx-auto">
          <h1 className="font-serif font-bold text-ink text-3xl sm:text-4xl">Find nearby ramen</h1>
          <p className="mt-3 text-ink-soft text-base">
            Tap Find Ramen to use your location, or enter a ZIP code or city.
          </p>
          <button
            type="button"
            id="use-my-location"
            onClick={() => askLocation(pendingMode)}
            className="mt-8 w-full h-[4.5rem] rounded-full bg-ink text-white text-xl font-semibold inline-flex items-center justify-center gap-3 hover:bg-ink-mid"
          >
            <LocateFixed className={`w-7 h-7 ${locating ? 'animate-spin' : ''}`} aria-hidden="true" />
            {locating ? 'Finding you…' : 'Find Ramen'}
          </button>
          <button
            type="button"
            id="feeling-lucky"
            onClick={() => askLocation('lucky')}
            className="mt-3 w-full h-12 rounded-full border border-line/20 bg-white text-ink text-base font-semibold inline-flex items-center justify-center hover:bg-sunken"
          >
            I&apos;m Feeling Lucky
          </button>
          {locError && <p className="mt-3 text-sm text-ink-soft" role="status">{locError}</p>}
          <form
            className="mt-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              const next = placeDraft.trim()
              if (!next) return
              goNearme({ q: next, mode: pendingMode })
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
          <p className="mt-6">
            <Link href="/" className="text-sm text-ink-soft hover:text-ink">Back to Find Ramen Near Me</Link>
          </p>
          <div className="mt-10 text-left">
            <AdUnit placement="content" slotKey="nearme-empty" />
          </div>
        </div>
      </section>
    )
  }

  return (
    <>
      <section className="px-4 pt-6 pb-2">
        <div className="max-w-7xl mx-auto flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-serif font-bold text-ink text-3xl sm:text-4xl">Nearby ramen</h1>
            <p className="mt-2 text-sm text-ink-soft">Filter, compare, or open a card for hours and directions.</p>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/" className="h-9 px-3 rounded-full text-sm text-ink-soft hover:text-ink inline-flex items-center">
              Back
            </Link>
            <button type="button" onClick={startOver} className="h-9 px-3 rounded-full text-sm text-ink-soft">
              Start over
            </button>
          </div>
        </div>
      </section>

      {mode === 'lucky' && (
        <section id="lucky-spotlight" className="max-w-3xl mx-auto px-4 pt-4 pb-8 scroll-mt-16" aria-live="polite">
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
            <button type="button" onClick={startOver} className="h-9 px-3 rounded-full text-sm text-ink-soft">
              Start over
            </button>
          </div>
          <AdUnit placement="content" slotKey="finder-lucky-end" className="mt-6" />
        </section>
      )}

      {mode !== 'lucky' && (
        <section id="nearby-list" className={`max-w-7xl mx-auto px-4 pt-2 scroll-mt-16 ${compareKeys.length ? 'pb-28' : 'pb-8'}`} aria-live="polite">
          <div className={`sticky top-14 z-30 -mx-4 px-4 bg-surface/95 backdrop-blur border-b border-line/10 ${filtersHidden ? 'py-2' : 'py-3'}`}>
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                aria-expanded={!filtersHidden}
                aria-controls={FINDER_FILTERS_PANEL_ID}
                onClick={() => setFiltersHiddenPersist(!filtersHidden)}
                className="h-9 px-3 rounded-full text-sm font-semibold border border-line/15 bg-white text-ink inline-flex items-center gap-1.5 hover:bg-sunken"
              >
                {filtersHidden ? <ChevronDown className="w-4 h-4" aria-hidden="true" /> : <ChevronUp className="w-4 h-4" aria-hidden="true" />}
                {finderFiltersToggleLabel(filtersHidden, activeFilterCount)}
              </button>
              {filtersHidden && activeFilterCount > 0 && (
                <button
                  type="button"
                  onClick={clearFinderFilters}
                  className="h-9 px-3 rounded-full text-sm font-semibold text-ink-soft hover:text-ink"
                >
                  Clear
                </button>
              )}
            </div>
            <div id={FINDER_FILTERS_PANEL_ID} hidden={filtersHidden} className={filtersHidden ? undefined : 'mt-2'}>
              <form role="search" onSubmit={(e) => e.preventDefault()} className="flex items-center h-12 px-4 gap-2 rounded-full bg-white border border-line/15">
                <Search className="w-4 h-4 text-ink-faint shrink-0" aria-hidden="true" />
                <label htmlFor={filterId} className="sr-only">Filter nearby ramen</label>
                <input
                  id={filterId}
                  value={filterQuery}
                  onFocus={() => {
                    if (!plus) requirePlus()
                  }}
                  onChange={(e) => {
                    if (!requirePlus()) return
                    setFilterQuery(e.target.value)
                  }}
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
                      className={`h-9 px-3 rounded-full text-sm border shrink-0 inline-flex items-center gap-1.5 ${on ? 'bg-ink text-white border-ink' : 'bg-white text-ink border-line/15'}`}
                    >
                      {!plus && <Lock className="w-3 h-3" aria-hidden="true" />}
                      {item.label}
                    </button>
                  )
                })}
                <PlusFilterBar
                  selected={plusFilters}
                  onChange={setPlusFilters}
                  ids={['rating-40', 'price-1', 'price-3', 'reviews-100', 'reviews-200', 'has-website', 'has-phone', 'shio']}
                />
                <button type="button" onClick={startOver} className="h-9 px-3 rounded-full text-sm text-ink-soft shrink-0">
                  Start over
                </button>
              </div>
            </div>
          </div>

          {notes.length > 0 && (
            <div className="mt-4 rounded-2xl bg-brand/10 border border-brand/25 px-4 py-3 text-sm text-ink" role="status">
              {notes.map((note) => <p key={note}>{note}</p>)}
            </div>
          )}

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-soft">
              {`${ranked.length.toLocaleString()} spots · closest first${originLabel || run?.where ? ` · ${originLabel || run?.where}` : ''}`}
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
          <AdUnit placement="filter" slotKey="finder-results-top" />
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
