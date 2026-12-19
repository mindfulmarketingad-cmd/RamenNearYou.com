'use client'

// /map: Google Maps-style explorer. Clustered pins for every venue, a list of
// the best-rated places in the current view, filter chips and a near-me
// button. Desktop: list on the left, map on the right. Phones: full-screen map
// with a slide-up list.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { Search, LocateFixed, Loader2, X } from 'lucide-react'
import RestaurantImage from '@/components/restaurant-image'
import { CHIP_KEYS, distanceKm, filterLabel, milesLabel, placeMatches, weighted, type Ranked } from '@/lib/search-places'
import { usePlaces, useUserLocation } from '@/lib/use-search-data'
import { OpenLine, Stars, directionsUrl } from '@/app/search/serp'
import type { MapBounds, MapPin } from './places-map'

const PlacesMap = dynamic(() => import('./places-map'), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-sunken animate-pulse" />,
})

export default function MapExplorer() {
  const router = useRouter()
  const { data, error } = usePlaces()
  const { loc: user, state: locState, ask } = useUserLocation(false)
  const [filters, setFilters] = useState<string[]>([])
  const [bounds, setBounds] = useState<MapBounds | null>(null)
  const [active, setActive] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'peek' | 'half' | 'full'>('peek')
  const [q, setQ] = useState('')
  const [focus, setFocus] = useState<{ lat: number; lng: number; zoom: number; key: string } | null>(null)
  const listRef = useRef<HTMLOListElement>(null)
  const askedRef = useRef(false)

  // Jump to the visitor once their location arrives (silently if already allowed).
  useEffect(() => {
    if (user && !askedRef.current) {
      askedRef.current = true
      setFocus({ lat: user.lat, lng: user.lng, zoom: 11, key: `u${Date.now()}` })
    }
  }, [user])

  const matching = useMemo(() => (data ? data.places.filter(p => filters.every(k => placeMatches(p, k))) : []), [data, filters])
  const pins: MapPin[] = useMemo(() => matching.map(p => ({ id: p.h, lat: p.la, lng: p.lo, title: p.n, pho: p.k.includes('pho') })), [matching])

  const inView: Ranked[] = useMemo(() => {
    if (!bounds) return []
    const mid = { lat: (bounds.north + bounds.south) / 2, lng: (bounds.east + bounds.west) / 2 }
    const from = user ?? mid
    return matching
      .filter(p => p.la <= bounds.north && p.la >= bounds.south && p.lo <= bounds.east && p.lo >= bounds.west)
      .map(p => ({ ...p, d: user ? distanceKm(from.lat, from.lng, p.la, p.lo) : null, score: weighted(p) + (p.x === 2 ? 2 : p.x === 1 ? 0.8 : 0) + Math.min(p.rc, 2000) / 4000 }))
      .sort((a, b) => b.score - a.score)
  }, [matching, bounds, user])
  const list = inView.slice(0, 80)

  const toggle = (k: string) => setFilters(f => (f.includes(k) ? f.filter(x => x !== k) : [...f, k]))
  const submit = (e: FormEvent) => {
    e.preventDefault()
    const v = q.trim()
    if (v) router.push(`/search?q=${encodeURIComponent(v)}&tbm=map`)
  }
  const nearMe = () => {
    if (user) setFocus({ lat: user.lat, lng: user.lng, zoom: 12, key: `u${Date.now()}` })
    else { askedRef.current = false; ask() }
  }
  const select = (id: string) => {
    setActive(id)
    if (sheet === 'peek') setSheet('half')
    listRef.current?.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }

  const count = inView.length
  const zoomedOut = bounds != null && bounds.zoom < 8

  return (
    <div className="pt-16">
      <div className="relative flex h-[calc(100dvh-var(--total-header-h,64px))] min-h-[480px] bg-page">
        {/* List panel / bottom sheet */}
        <div
          className={`absolute md:static inset-x-0 bottom-0 z-[700] md:z-auto md:w-[400px] lg:w-[430px] md:h-full bg-surface md:border-r border-line/10
            rounded-t-2xl md:rounded-none shadow-[0_-6px_20px_rgba(0,0,0,.18)] md:shadow-none flex flex-col transition-[height] duration-200
            ${sheet === 'peek' ? 'h-[4.5rem]' : sheet === 'half' ? 'h-[50%]' : 'h-[88%]'} md:!h-full`}>
          <button onClick={() => setSheet(s => (s === 'peek' ? 'half' : s === 'half' ? 'full' : 'peek'))}
            className="md:hidden w-full pt-2 pb-1 flex flex-col items-center gap-1" aria-label="Resize list">
            <span className="w-10 h-1 rounded-full bg-line/20" />
          </button>
          <div className="px-4 pb-2 md:pt-4 border-b border-line/8">
            <h1 className="font-serif text-lg font-bold text-ink leading-tight">Ramen Map</h1>
            <p className="text-xs text-ink-soft mt-0.5">
              {!data ? 'Loading places…' : zoomedOut
                ? `${matching.length.toLocaleString()} places on the map. Zoom in to see a list.`
                : `${count.toLocaleString()} ${count === 1 ? 'place' : 'places'} in this area${count > list.length ? `, top ${list.length} shown` : ''}`}
            </p>
          </div>
          <ol ref={listRef} className="flex-1 overflow-y-auto divide-y divide-line/8 overscroll-contain">
            {!zoomedOut && list.map(p => (
              <li key={p.h} data-id={p.h} onMouseEnter={() => setActive(p.h)} onClick={() => setActive(p.h)}
                className={`p-3.5 flex gap-3 cursor-pointer ${active === p.h ? 'bg-sunken' : ''}`}>
                <div className="min-w-0 flex-1">
                  <Link href={p.h} className="font-semibold text-sm text-ink hover:text-brand-ink hover:underline">{p.n}</Link>
                  <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-soft mt-0.5">
                    {p.r != null && <><span className="text-ink font-medium">{p.r.toFixed(1)}</span><Stars rating={p.r} size="xs" /><span>({p.rc.toLocaleString()})</span></>}
                    {p.p && <span>· {p.p}</span>}
                  </div>
                  <div className="text-xs text-ink-soft mt-0.5 truncate">{[p.d != null ? milesLabel(p.d) : null, p.a ?? `${p.c}, ${p.s}`].filter(Boolean).join(' · ')}</div>
                  <div className="text-xs mt-0.5"><OpenLine p={p} /></div>
                  <a href={directionsUrl(p)} target="_blank" rel="nofollow noopener noreferrer" onClick={e => e.stopPropagation()}
                    className="inline-block mt-1 text-xs font-medium text-brand-ink hover:underline">Directions</a>
                </div>
                {p.ph && (
                  <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-sunken shrink-0">
                    <RestaurantImage src={p.ph} alt="" fill className="object-cover" sizes="80px" />
                  </div>
                )}
              </li>
            ))}
            {!zoomedOut && data && list.length === 0 && (
              <li className="p-4 text-sm text-ink-soft">
                No places in this area{filters.length ? ' with these filters' : ''}. Zoom out or {filters.length ? <button onClick={() => setFilters([])} className="text-brand-ink font-semibold hover:underline">clear filters</button> : 'move the map'}.
              </li>
            )}
          </ol>
        </div>

        {/* Map with floating search + chips */}
        <div className="rny-explorer-map relative flex-1 h-full">
          {error && <p className="absolute inset-0 flex items-center justify-center text-sm text-ink-soft">The map couldn&apos;t load. Please refresh.</p>}
          <PlacesMap pins={pins} cluster activeId={active} onSelect={select} onBounds={setBounds} user={user} focus={focus} fitKey={undefined} zoomPosition="bottomright" />
          <div className="absolute top-3 inset-x-3 z-[650] flex flex-col gap-2 pointer-events-none md:max-w-2xl">
            <form onSubmit={submit} role="search" className="pointer-events-auto flex items-center gap-2">
              <div className="relative flex-1 flex items-center h-11 bg-surface border border-line/12 rounded-full shadow-lg">
                <Search className="absolute left-4 w-4 h-4 text-ink-faint pointer-events-none" />
                <label htmlFor="map-q" className="sr-only">Search ramen</label>
                <input id="map-q" type="search" value={q} onChange={e => setQ(e.target.value)} placeholder="Search a city, ZIP or ramen shop"
                  className="w-full bg-transparent outline-none text-ink placeholder-ink-faint pl-11 pr-10 text-sm [&::-webkit-search-cancel-button]:hidden" />
                {q && <button type="button" onClick={() => setQ('')} aria-label="Clear" className="absolute right-3 text-ink-faint hover:text-ink"><X className="w-4 h-4" /></button>}
              </div>
              <button type="button" onClick={nearMe} aria-label="Ramen near me"
                className="h-11 px-3 sm:px-4 rounded-full bg-surface border border-line/12 shadow-lg text-sm font-medium text-ink inline-flex items-center gap-1.5 hover:text-brand-ink">
                {locState === 'asking' ? <Loader2 className="w-4 h-4 animate-spin" /> : <LocateFixed className="w-4 h-4" />}
                <span className="hidden sm:inline">Near me</span>
              </button>
            </form>
            <div className="pointer-events-auto flex gap-2 overflow-x-auto scrollbar-hide pb-1">
              {CHIP_KEYS.map(k => {
                const on = filters.includes(k)
                return (
                  <button key={k} onClick={() => toggle(k)} aria-pressed={on}
                    className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-medium shadow-md border ${on ? 'bg-contrast text-white border-contrast' : 'bg-surface text-ink-mid border-line/10'}`}>
                    {filterLabel(k)}
                  </button>
                )
              })}
            </div>
            {(locState === 'denied' || locState === 'unavailable') && (
              <p className="pointer-events-auto self-start text-xs bg-surface/95 text-ink-soft rounded-full px-3 py-1.5 shadow">Location is off. Search a city or ZIP instead.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
