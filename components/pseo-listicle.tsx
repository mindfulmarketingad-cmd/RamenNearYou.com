'use client'

import { Fragment, useEffect, useMemo, useState } from 'react'
import { getFeaturedSlugSet } from '@/lib/paid-listings'
import Link from 'next/link'
import { List as ListIcon, Map as MapIcon, Navigation } from 'lucide-react'
import ListicleCard from '@/components/listicle-card'
import ProductsCarousel from '@/components/products-carousel'
import CityGuideCta from '@/components/city-guide-cta'
import AdLayout from '@/components/ads/ad-layout'
import AdUnit from '@/components/ads/ad-unit'
import { shouldPlaceListAd } from '@/components/ads/should-place-list-ad'
import { trackEvent } from '@/lib/analytics-client'
import { getOpenStatus } from '@/lib/hours'
import dynamic from 'next/dynamic'
import type { MapPin as MapPinT } from '@/components/search/places-map'

const ListicleMap = dynamic(() => import('@/components/search/places-map'), { ssr: false })
import { STATE_CODE_TO_NAME } from '@/lib/state-lookups'

// Reverse-geocoding (Nominatim) returns a full state name — map it back to
// the 2-letter code used everywhere else on the site.
const STATE_NAME_TO_CODE: Record<string, string> = Object.fromEntries(
  Object.entries(STATE_CODE_TO_NAME).map(([code, name]) => [name, code])
)

// Items carry location as a display string ("Aurora, CO"); the state filter
// works off the trailing 2-letter code rather than adding a parallel field.
function stateCodeOf(locationLabel?: string | null): string | null {
  if (!locationLabel) return null
  const idx = locationLabel.lastIndexOf(', ')
  if (idx === -1) return null
  const code = locationLabel.slice(idx + 2).trim()
  return /^[A-Z]{2}$/.test(code) ? code : null
}

function stateName(code: string): string {
  return STATE_CODE_TO_NAME[code] ?? code
}


export type ListicleTag = { label: string; href?: string }

export type ListicleItem = {
  key: string
  href: string
  photo?: string | null
  name: string
  rating?: number | null
  reviewCount?: number
  /** Internal link to this listing's /reviews/{slug} page, when one exists. */
  reviewHref?: string | null
  locationLabel?: string | null
  /** Internal link to that city's own /find listicle page. */
  cityHref?: string | null
  /** Internal link to that state's listicle page. */
  stateHref?: string | null
  address?: string | null
  /** Google Maps directions/search URL — same link the listing page's "Get
   *  Directions" CTA uses, so clicking the address behaves identically. */
  directionsUrl?: string | null
  phone?: string | null
  website?: string | null
  hoursLabel?: string | null
  hoursOpen?: boolean | null
  /** Weekly hours; the open/closed pill is worked out client-side from these. */
  hours?: Record<string, string[]> | null
  description: string
  tags?: ListicleTag[]
  lat?: number | null
  lng?: number | null
  claimHref?: string | null
  isClaimed?: boolean
  /** Paid Featured/Premium placement: pinned above the ranked list, labelled. */
  featured?: boolean
}

type SortKey = 'best' | 'rating' | 'reviews' | 'name' | 'distance'

function distanceMiles(aLat: number, aLng: number, bLat: number, bLng: number): number {
  const R = 3958.8
  const dLat = (bLat - aLat) * Math.PI / 180
  const dLng = (bLng - aLng) * Math.PI / 180
  const s1 = Math.sin(dLat / 2) ** 2 +
    Math.cos(aLat * Math.PI / 180) * Math.cos(bLat * Math.PI / 180) * Math.sin(dLng / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(s1), Math.sqrt(1 - s1))
}

interface Props {
  breadcrumb: { label: string; href?: string }[]
  title: string
  subtitle: string
  items: ListicleItem[]
  noun: string
  nounPlural: string
  searchPlaceholder?: string
  filterLabel?: string
  sortOptions?: { value: SortKey; label: string }[]
  initialSort?: SortKey
  primaryCtaLabel?: string
  mapSlot: React.ReactNode
  headerExtra?: React.ReactNode
  /** When set, items farther than this are dropped once the visitor's
   *  location is known (via "Show distance from me") — used by the
   *  /find/ramen-near-me-within-N-mi pages. Meaningless before that, since
   *  there's no server-side location to filter by. */
  maxDistanceMiles?: number
  /** When set, only this many ranked items render initially, with a
   *  "Show more" button revealing another batch at a time — for pages
   *  listing thousands of items (e.g. /partners). */
  pageSize?: number
  /** "Ketchikan, AK" — when set, the city-guide CTA is personalised to it.
   *  Left unset on pages that aren't about one city (state, nationwide). */
  guideCityLabel?: string | null
  guideCitySlug?: string | null
  /** Pin live Featured (city) or Premium (state) subscriptions to the top. */
  placementPin?: 'city' | 'state'
}

export default function PseoListicle({
  breadcrumb,
  title,
  subtitle,
  items,
  noun,
  nounPlural,
  searchPlaceholder,
  filterLabel = 'Attraction',
  sortOptions,
  initialSort = 'rating',
  primaryCtaLabel = 'View details',
  mapSlot,
  headerExtra,
  maxDistanceMiles,
  pageSize,
  guideCityLabel,
  guideCitySlug,
  placementPin,
}: Props) {
  const [livePins, setLivePins] = useState<Set<string> | null>(null)
  const [liveClaims, setLiveClaims] = useState<Set<string> | null>(null)
  const [lapsedClaims, setLapsedClaims] = useState<Set<string> | null>(null)
  useEffect(() => {
    let cancelled = false
    import('@/lib/live-placements').then(({ loadPlacements }) => loadPlacements()).then(feed => {
      if (cancelled) return
      const slugs = new Set<string>()
      const claims = new Set<string>()
      for (const row of feed.live) {
        if (feed.lapsed.has(row.slug)) continue
        if (row.claim) claims.add(row.slug)
        if (row.tier === 'featured' || row.tier === 'premium') slugs.add(row.slug)
      }
      for (const slug of getFeaturedSlugSet()) slugs.add(slug)
      setLivePins(slugs)
      setLiveClaims(claims)
      setLapsedClaims(feed.lapsed)
    }).catch(() => {})
    return () => { cancelled = true }
  }, [])
  // Open/closed is worked out in the browser after load (static pages would go
  // stale), then shown as a status pill and the "Open now" filter chip.
  const [openMap, setOpenMap] = useState<Map<string, { open: boolean; label: string }> | null>(null)
  useEffect(() => {
    const m = new Map<string, { open: boolean; label: string }>()
    for (const it of items) {
      const st = it.hours ? getOpenStatus(it.hours) : null
      if (!st) continue
      if (st.status === 'closed') m.set(it.key, { open: false, label: 'Closed now' })
      else if (st.status === 'closing-soon') m.set(it.key, { open: true, label: `Closes soon · ${st.closesAt}` })
      else m.set(it.key, { open: true, label: /^12:00\s?AM$|midnight/i.test(st.closesAt) ? 'Open now' : `Open until ${st.closesAt}` })
    }
    setOpenMap(m)
  }, [items])
  const pinnedItems = useMemo(() => {
    let list = items
    if (openMap && openMap.size > 0) {
      list = list.map(it => {
        const o = openMap.get(it.key)
        return o ? { ...it, hoursOpen: o.open, hoursLabel: o.label } : it
      })
    }
    if (!livePins && !liveClaims) return list
    return list.map(it => ({
      ...it,
      featured: livePins?.has(it.key) ? true : it.featured,
      isClaimed: lapsedClaims?.has(it.key) ? false : Boolean(it.isClaimed || liveClaims?.has(it.key)),
    }))
  }, [items, livePins, liveClaims, lapsedClaims, openMap])
  const [view, setView] = useState<'list' | 'map'>('list')
  const [query, setQuery] = useState('')
  const [attraction, setAttraction] = useState('all')
  const [stateFilter, setStateFilter] = useState('all')
  const [cityFilter, setCityFilter] = useState('all')
  const [sort, setSort] = useState<SortKey>(initialSort)
  const [userLoc, setUserLoc] = useState<{ lat: number; lng: number } | null>(null)
  const [userLocLabel, setUserLocLabel] = useState('')
  const [geoError, setGeoError] = useState('')
  const [visibleCount, setVisibleCount] = useState(pageSize ?? Infinity)

  useEffect(() => {
    setVisibleCount(pageSize ?? Infinity)
  }, [query, attraction, stateFilter, cityFilter, sort, userLoc, pageSize])

  // Debounced so a search reports once the visitor stops typing rather than
  // once per keystroke.
  useEffect(() => {
    const q = query.trim()
    if (q.length < 2) return
    const t = setTimeout(() => trackEvent('search', { query: q }), 700)
    return () => clearTimeout(t)
  }, [query])

  const attractionOptions = useMemo(() => {
    const m = new Map<string, number>()
    for (const it of items) for (const t of it.tags ?? []) m.set(t.label, (m.get(t.label) ?? 0) + 1)
    return Array.from(m.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([k]) => k)
  }, [items])

  // Both filters are derived from the items themselves, so neither dropdown
  // ever lists an option with zero results. They only render when there's
  // more than one value, so a single-city page shows neither and a
  // nationwide page shows both. City options narrow to the picked state.
  const stateOptions = useMemo(() => {
    const set = new Set<string>()
    for (const it of items) {
      const code = stateCodeOf(it.locationLabel)
      if (code) set.add(code)
    }
    return Array.from(set).sort((a, b) => stateName(a).localeCompare(stateName(b)))
  }, [items])

  const cityOptions = useMemo(() => {
    const set = new Set<string>()
    for (const it of items) {
      if (!it.locationLabel) continue
      if (stateFilter !== 'all' && stateCodeOf(it.locationLabel) !== stateFilter) continue
      set.add(it.locationLabel)
    }
    return Array.from(set).sort()
  }, [items, stateFilter])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = pinnedItems.filter(it => {
      if (attraction === '__open') { if (it.hoursOpen !== true) return false }
      else if (attraction !== 'all' && !(it.tags ?? []).some(t => t.label === attraction)) return false
      if (stateFilter !== 'all' && stateCodeOf(it.locationLabel) !== stateFilter) return false
      if (cityFilter !== 'all' && it.locationLabel !== cityFilter) return false
      if (maxDistanceMiles != null && userLoc) {
        if (it.lat == null || it.lng == null) return false
        if (distanceMiles(userLoc.lat, userLoc.lng, it.lat, it.lng) > maxDistanceMiles) return false
      }
      if (!q) return true
      return it.name.toLowerCase().includes(q) || (it.locationLabel ?? '').toLowerCase().includes(q)
    })
    list = [...list].sort((a, b) => {
      if (sort === 'distance' && userLoc) {
        const da = a.lat != null && a.lng != null ? distanceMiles(userLoc.lat, userLoc.lng, a.lat, a.lng) : Infinity
        const db = b.lat != null && b.lng != null ? distanceMiles(userLoc.lat, userLoc.lng, b.lat, b.lng) : Infinity
        return da - db
      }
      if (sort === 'reviews') return (b.reviewCount ?? 0) - (a.reviewCount ?? 0)
      if (sort === 'name') return a.name.localeCompare(b.name)
      // 'best': keep the server's order (ramen shops first, review-weighted).
      if (sort === 'best') return 0
      return (b.rating ?? 0) - (a.rating ?? 0) || (b.reviewCount ?? 0) - (a.reviewCount ?? 0)
    })
    // Paid placements stay on top of the default ranking (labelled "Featured"
    // on the card) — but a visitor's own distance/name/review sort wins.
    if (sort === initialSort && !(sort === 'distance' && userLoc)) {
      list = [...list.filter(it => it.featured), ...list.filter(it => !it.featured)]
    }
    return list
  }, [pinnedItems, query, attraction, stateFilter, cityFilter, sort, userLoc, maxDistanceMiles])

  function handleReset() {
    setQuery('')
    setAttraction('all')
    setStateFilter('all')
    setCityFilter('all')
    setSort(initialSort)
    setUserLoc(null)
    setUserLocLabel('')
    setGeoError('')
  }

  async function reverseGeocode(lat: number, lng: number) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1`
      const res = await fetch(url, { headers: { 'Accept-Language': 'en' } })
      const json = await res.json()
      const addr = json?.address ?? {}
      const cityName: string = addr.city || addr.town || addr.village || addr.hamlet || addr.county || ''
      const stateCode = STATE_NAME_TO_CODE[addr.state ?? ''] ?? ''
      if (cityName && stateCode) setUserLocLabel(`${cityName}, ${stateCode}`)
    } catch {
      // Silent — the distance filter/sort still works without the label.
    }
  }

  function handleDistance() {
    if (!navigator.geolocation) {
      setGeoError('Location isn’t available in this browser.')
      return
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setUserLoc(loc)
        setSort('distance')
        setGeoError('')
        reverseGeocode(loc.lat, loc.lng)
      },
      () => setGeoError('Couldn’t get your location — check your browser permissions.'),
    )
  }

  function distanceLabel(it: ListicleItem): string | null {
    if (!userLoc || it.lat == null || it.lng == null) return null
    const mi = distanceMiles(userLoc.lat, userLoc.lng, it.lat, it.lng)
    return `${mi < 10 ? mi.toFixed(1) : Math.round(mi)} mi away`
  }

  const rest = view === 'list' ? filtered : []
  const pagedRest = rest.slice(0, visibleCount)
  const remaining = rest.length - pagedRest.length

  const resolvedSortOptions: { value: SortKey; label: string }[] = sortOptions ?? [
    { value: 'rating', label: 'Top rated' },
    { value: 'reviews', label: 'Most reviewed' },
    { value: 'name', label: 'Name (A–Z)' },
  ]

  // Header stats (golf listicle format): spot count, city count, average rating.
  const stats = useMemo(() => {
    const rated = items.filter(it => it.rating != null)
    const avg = rated.length ? rated.reduce((a, it) => a + (it.rating ?? 0), 0) / rated.length : null
    const cities = new Map<string, number>()
    for (const it of items) if (it.locationLabel) cities.set(it.locationLabel, (cities.get(it.locationLabel) ?? 0) + 1)
    const cityChips = Array.from(cities.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    return { avg, cityCount: cities.size, cityChips }
  }, [items])
  const [allCities, setAllCities] = useState(false)

  const tagCounts = useMemo(() => {
    const m = new Map<string, number>()
    for (const it of items) for (const t of it.tags ?? []) m.set(t.label, (m.get(t.label) ?? 0) + 1)
    return m
  }, [items])
  const openCount = useMemo(() => pinnedItems.filter(it => it.hoursOpen === true).length, [pinnedItems])

  // Sticky side map pins: the items on screen, numbered like the list.
  const [activeKey, setActiveKey] = useState<string | null>(null)
  const pins = useMemo<MapPinT[]>(() => pagedRest
    .map((it, i) => ({ it, i }))
    .filter(({ it }) => it.lat != null && it.lng != null)
    .map(({ it, i }) => ({ id: it.key, lat: it.lat as number, lng: it.lng as number, title: it.name, label: String(i + 1) })), [pagedRest])
  const fitKey = useMemo(() => `${pins.length}:${pins[0]?.id ?? ''}:${pins[pins.length - 1]?.id ?? ''}`, [pins])

  const chip = (active: boolean) =>
    `shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold whitespace-nowrap transition-colors ${
      active ? 'bg-brand border-brand text-white' : 'bg-surface border-line/12 text-ink hover:border-brand/50'
    }`

  const shownCities = allCities ? stats.cityChips : stats.cityChips.slice(0, 12)

  return (
    <div>
      {/* Header */}
      <div className="bg-sunken px-4 sm:px-6 pt-24 pb-7">
        <div className="max-w-ad-page-6xl mx-auto">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-ink-soft mb-4">
            {breadcrumb.map((b, i) => (
              <span key={i} className="flex items-center gap-1.5">
                {i > 0 && <span>/</span>}
                {b.href ? (
                  <Link href={b.href} className="hover:text-brand-ink transition-colors">{b.label}</Link>
                ) : (
                  <span className="text-ink">{b.label}</span>
                )}
              </span>
            ))}
          </nav>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-serif text-[28px] sm:text-[42px] leading-[1.1] font-bold text-ink mb-3">{title}</h1>
              <p className="text-ink-soft text-[15px] leading-relaxed max-w-3xl">{subtitle}</p>
            </div>
            {headerExtra && <div className="shrink-0">{headerExtra}</div>}
          </div>

          {items.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-line/10 text-xs text-ink">
                <b className="tabular-nums">{items.length.toLocaleString()}</b> {items.length === 1 ? noun : nounPlural}
              </span>
              {stats.cityCount > 1 && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-line/10 text-xs text-ink">
                  <b className="tabular-nums">{stats.cityCount.toLocaleString()}</b> cities
                </span>
              )}
              {stats.avg != null && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-surface border border-line/10 text-xs text-ink">
                  <span className="text-amber-400">★</span><b className="tabular-nums">{stats.avg.toFixed(1)}</b> average rating
                </span>
              )}
            </div>
          )}

          {stats.cityChips.length > 1 && (
            <div className="mt-5">
              <p className="text-xs font-bold uppercase tracking-wider text-ink-soft mb-2">Cities</p>
              <div className="flex flex-wrap gap-2">
                {shownCities.map(([label, n]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => { setStateFilter('all'); setCityFilter(cityFilter === label ? 'all' : label); setView('list') }}
                    aria-pressed={cityFilter === label}
                    className={chip(cityFilter === label)}
                  >
                    {label} <span className={cityFilter === label ? 'text-white/80' : 'text-ink-soft'}>{n}</span>
                  </button>
                ))}
                {stats.cityChips.length > 12 && (
                  <button type="button" onClick={() => setAllCities(v => !v)} className={chip(false)}>
                    {allCities ? 'Fewer cities' : `All ${stats.cityChips.length} cities`}
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      <AdLayout wide className="max-w-ad-page-6xl mx-auto px-4 sm:px-6 py-6">
        {/* Filter panel */}
        <div className="bg-surface border border-line/10 rounded-2xl p-3 sm:p-4 shadow-[0_1px_3px_rgba(30,32,38,0.05)]">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={searchPlaceholder ?? `Search by name or town...`}
            aria-label="Search"
            className="w-full px-4 py-2.5 mb-3 rounded-full border border-line/12 bg-sunken text-sm text-ink placeholder-ink-faint outline-none focus:border-brand"
          />
          <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 [scrollbar-width:none]">
            <button type="button" onClick={() => setAttraction('all')} aria-pressed={attraction === 'all'} className={chip(attraction === 'all')}>
              All
            </button>
            {openCount > 0 && (
              <button type="button" onClick={() => setAttraction(attraction === '__open' ? 'all' : '__open')} aria-pressed={attraction === '__open'} className={chip(attraction === '__open')}>
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" /> Open now <span className={attraction === '__open' ? 'text-white/80' : 'text-ink-soft'}>{openCount}</span>
              </button>
            )}
            {attractionOptions.map(a => (
              <button key={a} type="button" onClick={() => setAttraction(attraction === a ? 'all' : a)} aria-pressed={attraction === a} className={chip(attraction === a)}>
                {a} <span className={attraction === a ? 'text-white/80' : 'text-ink-soft'}>{tagCounts.get(a) ?? 0}</span>
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-3 pt-3 border-t border-line/8">
            <p className="text-sm text-ink mr-auto">
              Showing <b className="tabular-nums">{filtered.length.toLocaleString()}</b> {filtered.length === 1 ? noun : nounPlural}
              {userLoc && <span className="ml-1.5 text-xs font-bold text-emerald-600 dark:text-emerald-400">near {userLocLabel || 'you'}</span>}
            </p>
            {stateOptions.length > 1 && (
              <select
                value={stateFilter}
                onChange={(e) => { setStateFilter(e.target.value); setCityFilter('all') }}
                aria-label="State"
                className="px-3 py-2 rounded-full border border-line/12 bg-surface text-xs text-ink outline-none focus:border-brand"
              >
                <option value="all">State: All</option>
                {stateOptions.map(s => <option key={s} value={s}>{stateName(s)}</option>)}
              </select>
            )}
            {cityOptions.length > 1 && stats.cityChips.length <= 1 && (
              <select
                value={cityFilter}
                onChange={(e) => setCityFilter(e.target.value)}
                aria-label="City"
                className="px-3 py-2 rounded-full border border-line/12 bg-surface text-xs text-ink outline-none focus:border-brand"
              >
                <option value="all">City: All</option>
                {cityOptions.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            )}
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as SortKey)}
              aria-label="Sort"
              className="px-3 py-2 rounded-full border border-line/12 bg-surface text-xs text-ink outline-none focus:border-brand"
            >
              {resolvedSortOptions.map(o => <option key={o.value} value={o.value}>Sort: {o.label}</option>)}
              {userLoc && <option value="distance">Sort: Nearest</option>}
            </select>
            <button
              type="button"
              onClick={handleDistance}
              className="flex items-center gap-1.5 px-3 py-2 rounded-full border border-line/12 bg-surface text-xs font-semibold text-ink hover:border-brand/50 transition-colors"
            >
              <Navigation className="w-3.5 h-3.5" /> Near me
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-2 rounded-full border border-line/12 bg-surface text-xs font-semibold text-ink-soft hover:text-ink transition-colors"
            >
              Reset
            </button>
            <div className="flex items-center gap-0.5 p-0.5 rounded-full bg-sunken border border-line/10 shrink-0">
              <button
                type="button"
                onClick={() => setView('list')}
                aria-pressed={view === 'list'}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  view === 'list' ? 'bg-brand text-white' : 'text-ink-soft hover:text-ink'
                }`}
              >
                <ListIcon className="w-3.5 h-3.5" /> List
              </button>
              <button
                type="button"
                onClick={() => setView('map')}
                aria-pressed={view === 'map'}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${
                  view === 'map' ? 'bg-brand text-white' : 'text-ink-soft hover:text-ink'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5" /> Map
              </button>
            </div>
          </div>
          {geoError && <p className="text-red-500 text-xs mt-2">{geoError}</p>}
        </div>

        {view === 'list' && (
          <>
            <AdUnit placement="filter" />

            {filtered.length === 0 && (
              <div className="text-center py-16 text-sm text-ink-soft">
                No {nounPlural} match your search. Try a different name or town.
              </div>
            )}

            <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-6 items-start">
              <div className="min-w-0">
                {/* Ranked list. #page-list-view is Journey's content selector:
                    Journey auto-places in-content ads between its direct
                    children (no content hints: Journey ignores the container if any exist). */}
                <div id="page-list-view" className="space-y-3">
                  {pagedRest.map((it, i) => {
                    // Shop-our-picks drops in once, a few listings down.
                    const productCarouselAt = Math.min(3, pagedRest.length)
                    return (
                    <Fragment key={it.key}>
                    <ListicleCard
                      item={it}
                      rank={i + 1}
                      distanceLabel={distanceLabel(it)}
                      noun={noun}
                      active={activeKey === it.key}
                      onHover={pins.length > 0 ? setActiveKey : undefined}
                      onShowOnMap={it.lat != null && pins.length > 0 ? () => setActiveKey(it.key) : undefined}
                    />
                    {shouldPlaceListAd(i, pagedRest.length, 5, 2, true) && <AdUnit placement="feed" />}
                    {i + 1 === productCarouselAt && (
                      <div className="my-3">
                        <ProductsCarousel variant="inline" />
                      </div>
                    )}
                    </Fragment>
                    )
                  })}
                </div>

                {remaining > 0 && (
                  <div className="flex justify-center mt-6">
                    <button
                      type="button"
                      onClick={() => setVisibleCount(v => v + (pageSize ?? 50))}
                      className="px-6 py-3 rounded-full bg-surface border border-line/12 text-sm font-semibold text-ink hover:border-brand/50 transition-colors"
                    >
                      Show all ({remaining.toLocaleString()} more)
                    </button>
                  </div>
                )}

                {pagedRest.length > 0 && (
                  <div className="mt-6">
                    <CityGuideCta cityLabel={guideCityLabel} citySlug={guideCitySlug} />
                  </div>
                )}
              </div>

              {/* Sticky map beside the list (desktop), numbered like the list. */}
              {pins.length > 0 && (
                <aside className="hidden lg:block sticky top-[calc(var(--total-header-h,64px)+16px)]">
                  <div className="h-[calc(100vh-var(--total-header-h,64px)-90px)] min-h-[420px] rounded-2xl overflow-hidden border border-line/10 bg-sunken">
                    <ListicleMap
                      pins={pins}
                      activeId={activeKey}
                      onSelect={(id) => {
                        setActiveKey(id)
                        document.getElementById(`li-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
                      }}
                      fitKey={fitKey}
                      user={userLoc}
                      panToActive
                      zoomPosition="topright"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => { setView('map'); window.scrollTo({ top: 0, behavior: 'smooth' }) }}
                    className="mt-2 w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-full border border-line/12 bg-surface text-xs font-semibold text-ink hover:border-brand/50 transition-colors"
                  >
                    <MapIcon className="w-3.5 h-3.5" /> Open the full map
                  </button>
                </aside>
              )}
            </div>
          </>
        )}

        {view === 'map' && <div className="mt-4 rounded-2xl overflow-hidden border border-line/8">{mapSlot}</div>}
      </AdLayout>
    </div>
  )
}
