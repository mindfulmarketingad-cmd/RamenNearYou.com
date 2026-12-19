'use client'

// Google-style results page for /search?q=… : a search bar with tabs, filter
// chips and sort, a Places pack with a map, then search-result rows for
// venues and guides. Tabs: All, Maps (list + map split view), Images, Guides.
// Everything runs in the browser against /data/search-places.json.
import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useRouter, useSearchParams } from 'next/navigation'
import {
  Search, X, LocateFixed, Star, MapPin, Phone, Globe, Navigation, ChevronDown, ChevronRight,
  Map as MapIcon, Image as ImageIcon, BookOpen, LayoutList, Loader2, SlidersHorizontal,
} from 'lucide-react'
import RestaurantImage from '@/components/restaurant-image'
import AdUnit from '@/components/ads/ad-unit'
import { getOpenStatus, getTodayHoursLabel } from '@/lib/hours'
import { searchSite, type SearchHit } from '@/lib/site-search'
import {
  CHIP_KEYS, MORE_KEYS, correctQuery, filterLabel, milesLabel, readQuery, runSearch,
  type Ranked, type SortKey,
} from '@/lib/search-places'
import { STATE_CODE_TO_NAME } from '@/lib/state-lookups'
import { useCityPages, useCorpus, usePlaces, useUserLocation } from '@/lib/use-search-data'
import { CityFacts, CityLead, cityTitle } from './city-search'
import type { MapPin as Pin } from '@/components/search/places-map'

const PlacesMap = dynamic(() => import('@/components/search/places-map'), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-sunken animate-pulse" />,
})

type Tab = 'all' | 'map' | 'isch' | 'guides'
const PAGE = 10

export function directionsUrl(p: Ranked) {
  const q = p.a ? `${p.n}, ${p.a}` : `${p.n} ${p.c}, ${p.s}`
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(q)}`
}

export function Stars({ rating, size = 'sm' }: { rating: number | null; size?: 'sm' | 'xs' }) {
  if (rating == null) return null
  const cls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-3 h-3'
  return (
    <span className="inline-flex items-center gap-px" aria-hidden="true">
      {[1, 2, 3, 4, 5].map(i => (
        <Star key={i} className={`${cls} ${rating >= i - 0.25 ? 'text-amber-500 fill-amber-500' : rating >= i - 0.75 ? 'text-amber-500 fill-amber-500/40' : 'text-ink/20'}`} />
      ))}
    </span>
  )
}

export function OpenLine({ p }: { p: Ranked }) {
  const st = getOpenStatus(p.hr)
  if (!st) return null
  if (st.status === 'open') return <span className="text-emerald-700 dark:text-emerald-400 font-medium">Open<span className="text-ink-soft font-normal"> · Closes {st.closesAt}</span></span>
  if (st.status === 'closing-soon') return <span className="text-amber-700 dark:text-amber-400 font-medium">Closes soon<span className="text-ink-soft font-normal"> · {st.closesAt}</span></span>
  return <span className="text-red-700 dark:text-red-400 font-medium">Closed</span>
}

function typeLine(p: Ranked) {
  return [p.t, p.p].filter(Boolean).join(' · ')
}

function crumb(p: Ranked) {
  if (p.h.startsWith('/partners/')) return ['partners', p.c.toLowerCase()]
  const parts = p.h.split('/').filter(Boolean)
  return [parts[1], parts[0]].filter(Boolean)
}

function snippet(p: Ranked): string {
  const bits: string[] = []
  bits.push(`${p.t ?? 'Ramen restaurant'}${p.a ? ` at ${p.a}` : ` in ${p.c}, ${p.s}`}`)
  if (p.d != null) bits.push(`${milesLabel(p.d)} away`)
  let s = bits.join(', ') + '.'
  if (p.hr) s += ` Today: ${getTodayHoursLabel(p.hr)}.`
  const tags = p.k
    .filter(k => ['tonkotsu', 'spicy-miso', 'miso', 'shoyu', 'shio', 'tsukemen', 'mazemen', 'chicken-paitan', 'tantanmen', 'vegan', 'vegetarian', 'delivers', 'takeout', 'full-bar', 'open-late'].includes(k))
    .slice(0, 5)
    .map(k => filterLabel(k))
  if (tags.length) s += ` ${tags.join(' · ')}.`
  return s
}

// ── Search bar, tabs, chips ────────────────────────────────────────────────

function SearchHeader({
  query, tab, setTab, active, toggle, clear, sort, setSort, hasCenter, onNearMe,
}: {
  query: string; tab: Tab; setTab: (t: Tab) => void; active: string[]; toggle: (k: string) => void
  clear: () => void; sort: SortKey; setSort: (s: SortKey) => void; hasCenter: boolean; onNearMe: () => void
}) {
  const router = useRouter()
  const [q, setQ] = useState(query)
  const [more, setMore] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  useEffect(() => { setQ(query) }, [query])

  function submit(e: FormEvent) {
    e.preventDefault()
    const v = q.trim()
    if (v) router.push(`/search?q=${encodeURIComponent(v)}${tab !== 'all' ? `&tbm=${tab}` : ''}`)
  }

  const tabs: { key: Tab; label: string; icon: typeof Search }[] = [
    { key: 'all', label: 'All', icon: LayoutList },
    { key: 'map', label: 'Maps', icon: MapIcon },
    { key: 'isch', label: 'Images', icon: ImageIcon },
    { key: 'guides', label: 'Guides', icon: BookOpen },
  ]
  const chipKeys = [...CHIP_KEYS, ...active.filter(k => !CHIP_KEYS.includes(k))]

  return (
    <div className="bg-surface border-b border-line/8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-4">
        <div className="max-w-2xl"><AdUnit placement="banner" className="!mt-0" /></div>
        <form onSubmit={submit} role="search" className="flex items-center gap-2 max-w-2xl">
          <label htmlFor="serp-q" className="sr-only">Search ramen</label>
          <div className="relative flex-1 flex items-center h-11 bg-surface border border-line/15 rounded-full shadow-sm focus-within:border-brand focus-within:shadow-md transition-all">
            <Search className="absolute left-4 w-4 h-4 text-ink-faint pointer-events-none" />
            <input
              id="serp-q" ref={inputRef} type="search" value={q} onChange={e => setQ(e.target.value)}
              autoComplete="off" enterKeyHint="search"
              className="w-full bg-transparent outline-none text-ink placeholder-ink-faint pl-11 pr-20 text-[15px] [&::-webkit-search-cancel-button]:hidden"
              placeholder="Search ramen, a city or a ZIP"
            />
            {q && (
              <button type="button" onClick={() => { setQ(''); inputRef.current?.focus() }} aria-label="Clear search"
                className="absolute right-12 p-1 text-ink-faint hover:text-ink">
                <X className="w-4 h-4" />
              </button>
            )}
            <button type="submit" aria-label="Search" className="absolute right-1.5 w-8 h-8 rounded-full bg-brand hover:bg-brand-hi text-white flex items-center justify-center">
              <Search className="w-4 h-4" />
            </button>
          </div>
          <button type="button" onClick={onNearMe}
            className="hidden sm:inline-flex items-center gap-1.5 h-11 px-4 rounded-full border border-line/15 text-sm font-medium text-ink hover:border-brand hover:text-brand-ink whitespace-nowrap">
            <LocateFixed className="w-4 h-4" /> Ramen near me
          </button>
        </form>

        <div className="max-w-2xl"><AdUnit placement="banner" className="!mb-1" /></div>

        <nav aria-label="Result type" className="flex items-center gap-1 mt-3 -mb-px overflow-x-auto scrollbar-hide">
          {tabs.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)} aria-current={tab === t.key ? 'page' : undefined}
              className={`inline-flex items-center gap-1.5 px-3 py-2.5 text-sm border-b-2 whitespace-nowrap transition-colors ${tab === t.key ? 'border-brand text-brand-ink font-semibold' : 'border-transparent text-ink-soft hover:text-ink'}`}>
              <t.icon className="w-4 h-4" />{t.label}
            </button>
          ))}
          <button type="button" onClick={onNearMe}
            className="sm:hidden ml-auto inline-flex items-center gap-1 px-3 py-2 text-sm text-ink-soft whitespace-nowrap">
            <LocateFixed className="w-4 h-4" /> Near me
          </button>
        </nav>
      </div>

      {tab !== 'guides' && (
        <div className="border-t border-line/8">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2 flex items-center gap-2">
            <div className="flex items-center gap-2 overflow-x-auto scrollbar-hide flex-1 min-w-0 py-0.5">
              {chipKeys.map(k => {
                const on = active.includes(k)
                return (
                  <button key={k} onClick={() => toggle(k)} aria-pressed={on}
                    className={`shrink-0 inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${on ? 'bg-contrast text-white border-contrast' : 'bg-surface text-ink-mid border-line/15 hover:border-brand/60'}`}>
                    {filterLabel(k)}{on && <X className="w-3 h-3" />}
                  </button>
                )
              })}
              {active.length > 0 && (
                <button onClick={clear} className="shrink-0 px-2 py-1.5 text-xs font-medium text-brand-ink hover:underline whitespace-nowrap">Clear</button>
              )}
            </div>
            <div className="relative shrink-0">
              <button onClick={() => setMore(m => !m)} aria-expanded={more}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border border-line/15 text-ink-mid hover:border-brand/60">
                <SlidersHorizontal className="w-3.5 h-3.5" /> <span className="hidden sm:inline">More</span> <ChevronDown className="w-3 h-3" />
              </button>
              {more && (
                <div className="absolute right-0 top-full mt-2 z-[1300] w-72 max-h-[70vh] overflow-y-auto rounded-2xl bg-surface border border-line/12 shadow-xl p-3">
                  <label className="flex items-center justify-between gap-2 text-xs font-semibold text-ink mb-2">
                    Sort by
                    <select value={sort} onChange={e => setSort(e.target.value as SortKey)}
                      className="bg-sunken border border-line/12 rounded-lg px-2 py-1 text-xs text-ink">
                      <option value="relevance">Relevance</option>
                      <option value="distance" disabled={!hasCenter}>Distance</option>
                      <option value="rating">Rating</option>
                      <option value="reviews">Most reviewed</option>
                    </select>
                  </label>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink-faint mt-3 mb-1.5">More filters</p>
                  <div className="flex flex-wrap gap-1.5">
                    {MORE_KEYS.map(k => {
                      const on = active.includes(k)
                      return (
                        <button key={k} onClick={() => toggle(k)} aria-pressed={on}
                          className={`px-2.5 py-1 rounded-full text-xs border ${on ? 'bg-contrast text-white border-contrast' : 'bg-surface text-ink-mid border-line/15 hover:border-brand/60'}`}>
                          {filterLabel(k)}
                        </button>
                      )
                    })}
                  </div>
                  <button onClick={() => setMore(false)} className="mt-3 w-full py-1.5 rounded-full bg-brand text-white text-xs font-semibold">Done</button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

// ── Pieces of the All tab ──────────────────────────────────────────────────

function PlacesPack({ results, onMore, activeId, setActive, user }: {
  results: Ranked[]; onMore: () => void; activeId: string | null; setActive: (id: string | null) => void
  user: { lat: number; lng: number } | null
}) {
  const top = results.slice(0, 4)
  const pins: Pin[] = useMemo(() => top.map((p, i) => ({ id: p.h, lat: p.la, lng: p.lo, title: p.n, label: String(i + 1), pho: p.k.includes('pho') })), [top])
  const fitKey = top.map(p => p.h).join('|')
  return (
    <section aria-label="Places" className="rounded-2xl bg-surface border border-line/10 overflow-hidden mb-6">
      <div className="flex flex-col-reverse md:flex-row">
        <ol className="flex-1 min-w-0 divide-y divide-line/8">
          {top.map((p, i) => (
            <li key={p.h} onMouseEnter={() => setActive(p.h)} onMouseLeave={() => setActive(null)}
              className={`p-3.5 sm:p-4 flex gap-3 ${activeId === p.h ? 'bg-sunken' : ''}`}>
              <div className="min-w-0 flex-1">
                <Link href={p.h} className="font-semibold text-[15px] text-ink hover:text-brand-ink hover:underline">
                  <span className="text-ink-faint font-medium mr-1.5">{i + 1}.</span>{p.n}
                </Link>
                <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-soft mt-0.5">
                  {p.r != null && <><span className="text-ink font-medium">{p.r.toFixed(1)}</span><Stars rating={p.r} size="xs" /><span>({p.rc.toLocaleString()})</span></>}
                  {typeLine(p) && <span>{p.r != null ? '· ' : ''}{typeLine(p)}</span>}
                </div>
                <div className="text-xs text-ink-soft mt-0.5 truncate">
                  {[p.d != null ? milesLabel(p.d) : null, p.a ?? `${p.c}, ${p.s}`].filter(Boolean).join(' · ')}
                </div>
                <div className="text-xs mt-0.5"><OpenLine p={p} /></div>
              </div>
              <div className="flex flex-col gap-1.5 shrink-0">
                {p.w && (
                  <a href={p.w} target="_blank" rel="nofollow noopener noreferrer" aria-label={`${p.n} website`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-line/15 text-xs text-brand-ink hover:bg-sunken">
                    <Globe className="w-3.5 h-3.5" /><span className="hidden sm:inline">Website</span>
                  </a>
                )}
                <a href={directionsUrl(p)} target="_blank" rel="nofollow noopener noreferrer" aria-label={`Directions to ${p.n}`}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-line/15 text-xs text-brand-ink hover:bg-sunken">
                  <Navigation className="w-3.5 h-3.5" /><span className="hidden sm:inline">Directions</span>
                </a>
              </div>
            </li>
          ))}
        </ol>
        <div className="relative md:w-[42%] h-48 md:h-auto md:min-h-[220px] border-b md:border-b-0 md:border-l border-line/10">
          <PlacesMap pins={pins} fitKey={fitKey} activeId={activeId} onSelect={() => onMore()} interactive={false} user={user} />
          <button onClick={onMore}
            className="absolute bottom-3 right-3 z-[500] inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface text-ink text-xs font-semibold shadow-md border border-line/10 hover:text-brand-ink">
            <MapIcon className="w-3.5 h-3.5" /> Open in Maps
          </button>
        </div>
      </div>
      {results.length > 4 && (
        <button onClick={onMore} className="w-full flex items-center justify-center gap-1 py-3 text-sm font-semibold text-brand-ink border-t border-line/8 hover:bg-sunken">
          More places <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </section>
  )
}

function SiteLine({ path }: { path: string[] }) {
  return (
    <div className="flex items-center gap-2 mb-1">
      <span className="w-7 h-7 rounded-full bg-sunken border border-line/10 flex items-center justify-center text-sm" aria-hidden="true">🍜</span>
      <span className="min-w-0 leading-tight">
        <span className="block text-sm text-ink">RamenNearYou</span>
        <span className="block text-xs text-ink-soft truncate">ramennearyou.com{path.map(x => ` › ${x}`).join('')}</span>
      </span>
    </div>
  )
}

function PlaceRow({ p }: { p: Ranked }) {
  return (
    <article className="py-5 flex gap-4">
      <div className="min-w-0 flex-1">
        <SiteLine path={crumb(p)} />
        <h3 className="text-lg sm:text-xl leading-snug">
          <Link href={p.h} className="text-brand-ink hover:underline">{p.n} – {p.c}, {p.s}</Link>
        </h3>
        <p className="text-sm text-ink-mid mt-1 leading-relaxed">{snippet(p)}</p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft mt-1.5">
          {p.r != null && <><Stars rating={p.r} size="xs" /><span>Rating: {p.r.toFixed(1)} · {p.rc.toLocaleString()} reviews</span></>}
          {p.p && <span>{p.r != null ? '· ' : ''}{p.p}</span>}
          {getOpenStatus(p.hr) && <span>{p.r != null || p.p ? '· ' : ''}<OpenLine p={p} /></span>}
        </div>
        <div className="flex flex-wrap gap-4 mt-2 text-xs font-medium">
          <a href={directionsUrl(p)} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1 text-brand-ink hover:underline"><Navigation className="w-3.5 h-3.5" />Directions</a>
          {p.w && <a href={p.w} target="_blank" rel="nofollow noopener noreferrer" className="inline-flex items-center gap-1 text-brand-ink hover:underline"><Globe className="w-3.5 h-3.5" />Website</a>}
          {p.tel && <a href={`tel:${p.tel.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-1 text-brand-ink hover:underline"><Phone className="w-3.5 h-3.5" />Call</a>}
        </div>
      </div>
      {p.ph && (
        <Link href={p.h} className="relative w-24 h-24 sm:w-28 sm:h-28 rounded-xl overflow-hidden bg-sunken shrink-0 mt-8" tabIndex={-1} aria-hidden="true">
          <RestaurantImage src={p.ph} alt="" fill className="object-cover" sizes="112px" />
        </Link>
      )}
    </article>
  )
}

function GuideRow({ h }: { h: SearchHit }) {
  const path = h.href.split('/').filter(Boolean).slice(0, 2)
  return (
    <article className="py-5">
      <SiteLine path={path} />
      <h3 className="text-lg sm:text-xl leading-snug">
        <Link href={h.href} className="text-brand-ink hover:underline">{h.title}</Link>
      </h3>
      {(h.subtitle || h.meta) && <p className="text-sm text-ink-mid mt-1">{[h.subtitle, h.meta].filter(Boolean).join(' · ')}</p>}
    </article>
  )
}

// ── Maps tab: list + map split view, bottom sheet on phones ────────────────

function MapsView({ results, center, user }: { results: Ranked[]; center: { lat: number; lng: number } | null; user: { lat: number; lng: number } | null }) {
  const list = results.slice(0, 120)
  const [active, setActive] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'peek' | 'half' | 'full'>('half')
  const listRef = useRef<HTMLOListElement>(null)
  const pins: Pin[] = useMemo(() => list.map((p, i) => ({ id: p.h, lat: p.la, lng: p.lo, title: p.n, label: i < 99 ? String(i + 1) : undefined, pho: p.k.includes('pho') })), [list])
  const fitKey = list.slice(0, 20).map(p => p.h).join('|')

  const select = (id: string) => {
    setActive(id)
    if (sheet === 'peek') setSheet('half')
    const el = listRef.current?.querySelector(`[data-id="${CSS.escape(id)}"]`)
    el?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  const fitPins = pins.slice(0, 20)

  return (
    <div className="relative flex h-[calc(100dvh-var(--total-header-h,64px)-9.5rem)] min-h-[420px]">
      <div
        className={`absolute md:static inset-x-0 bottom-0 z-[600] md:z-auto md:w-[400px] lg:w-[440px] md:h-full bg-surface md:border-r border-line/10
          rounded-t-2xl md:rounded-none shadow-[0_-6px_20px_rgba(0,0,0,.15)] md:shadow-none flex flex-col transition-[height] duration-200
          ${sheet === 'peek' ? 'h-16' : sheet === 'half' ? 'h-[48%]' : 'h-[92%]'} md:!h-full`}>
        <button onClick={() => setSheet(s => s === 'peek' ? 'half' : s === 'half' ? 'full' : 'peek')}
          className="md:hidden w-full pt-2 pb-1.5 flex flex-col items-center gap-1" aria-label="Resize results list">
          <span className="w-10 h-1 rounded-full bg-line/20" />
          <span className="text-xs font-semibold text-ink">{results.length.toLocaleString()} places{sheet === 'peek' ? ' · tap to show' : ''}</span>
        </button>
        <p className="hidden md:block px-4 py-2.5 text-xs text-ink-soft border-b border-line/8">
          {results.length > list.length ? `Top ${list.length} of ${results.length.toLocaleString()} places` : `${results.length.toLocaleString()} places`}
        </p>
        <ol ref={listRef} className="flex-1 overflow-y-auto divide-y divide-line/8 overscroll-contain">
          {list.map((p, i) => (
            <li key={p.h} data-id={p.h} onMouseEnter={() => setActive(p.h)}
              className={`p-3.5 flex gap-3 cursor-pointer ${active === p.h ? 'bg-sunken' : ''}`} onClick={() => setActive(p.h)}>
              <div className="min-w-0 flex-1">
                <Link href={p.h} className="font-semibold text-sm text-ink hover:text-brand-ink hover:underline">
                  <span className="text-ink-faint font-medium mr-1">{i + 1}.</span>{p.n}
                </Link>
                <div className="flex flex-wrap items-center gap-x-1.5 text-xs text-ink-soft mt-0.5">
                  {p.r != null && <><span className="text-ink font-medium">{p.r.toFixed(1)}</span><Stars rating={p.r} size="xs" /><span>({p.rc.toLocaleString()})</span></>}
                  {typeLine(p) && <span>{p.r != null ? '· ' : ''}{typeLine(p)}</span>}
                </div>
                <div className="text-xs text-ink-soft mt-0.5 truncate">{[p.d != null ? milesLabel(p.d) : null, p.a ?? `${p.c}, ${p.s}`].filter(Boolean).join(' · ')}</div>
                <div className="text-xs mt-0.5"><OpenLine p={p} /></div>
                <div className="flex gap-3 mt-1.5 text-xs font-medium">
                  <a href={directionsUrl(p)} target="_blank" rel="nofollow noopener noreferrer" className="text-brand-ink hover:underline" onClick={e => e.stopPropagation()}>Directions</a>
                  {p.w && <a href={p.w} target="_blank" rel="nofollow noopener noreferrer" className="text-brand-ink hover:underline" onClick={e => e.stopPropagation()}>Website</a>}
                </div>
              </div>
              {p.ph && (
                <div className="relative w-20 h-20 rounded-lg overflow-hidden bg-sunken shrink-0">
                  <RestaurantImage src={p.ph} alt="" fill className="object-cover" sizes="80px" />
                </div>
              )}
            </li>
          ))}
        </ol>
      </div>
      <div className="flex-1 h-full">
        <PlacesMap pins={pins} activeId={active} onSelect={select} fitKey={fitKey + fitPins.length} center={center} user={user} panToActive />
      </div>
    </div>
  )
}

// ── Page ───────────────────────────────────────────────────────────────────

export default function Serp({ query }: { query: string }) {
  const router = useRouter()
  const params = useSearchParams()
  const tab = (['map', 'isch', 'guides'].includes(params.get('tbm') ?? '') ? params.get('tbm') : 'all') as Tab
  const sortParam = (params.get('sort') ?? 'relevance') as SortKey
  const added = (params.get('f') ?? '').split(',').filter(Boolean)
  const removed = (params.get('nf') ?? '').split(',').filter(Boolean)
  const exact = params.get('exact') === '1'

  const { data, error } = usePlaces()
  const corpus = useCorpus()
  const [shown, setShown] = useState(PAGE)
  const [packActive, setPackActive] = useState<string | null>(null)

  const fixed = useMemo(() => (data && !exact ? correctQuery(query, data.geo) : null), [data, exact, query])
  const effective = fixed ?? query
  const read = useMemo(() => (data ? readQuery(effective, data.geo) : null), [data, effective])
  const { loc: user, state: locState, ask } = useUserLocation(!!read?.nearMe)

  const active = useMemo(() => {
    const base = read?.filters ?? []
    return [...new Set([...base, ...added])].filter(k => !removed.includes(k))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [read, params])

  const hasPlace = !!read?.place
  const usableUser = read && !hasPlace ? user : null
  const run = useMemo(() => {
    if (!data || !read) return null
    const center = read.place?.kind === 'city' || read.place?.kind === 'zip' || usableUser
    const sort = sortParam === 'distance' && !center ? 'relevance' : sortParam
    return runSearch(data.places, read, { filters: active, sort, user: usableUser })
  }, [data, read, active, sortParam, usableUser])
  const content = useMemo(() => (corpus ? searchSite(effective, corpus) : null), [corpus, effective])
  // A plain city search ("Seattle, WA", "ramen in seattle"): no filters, rating,
  // name words or "near me". It gets a city H1 and facts on the All tab.
  const cityHit = read?.place?.kind === 'city' && !read.nearMe && read.minRating == null
    && read.nameWords.length === 0 && active.length === 0 && run && !run.widened && run.results.length > 0
    ? read.place.city : null
  const cityPages = useCityPages(!!cityHit)

  useEffect(() => { setShown(PAGE) }, [query, params])
  useEffect(() => {
    document.title = cityHit ? `${cityTitle(cityHit)} - Search | Ramen Near You` : `${query} - Ramen Search | Ramen Near You`
    // Result pages are for visitors, not for Google's index; links still count.
    let m = document.querySelector('meta[name="robots"]') as HTMLMetaElement | null
    const prev = m?.content ?? null
    if (!m) { m = document.createElement('meta'); m.name = 'robots'; document.head.appendChild(m) }
    m.content = 'noindex, follow'
    return () => { if (m) { if (prev == null) m.remove(); else m.content = prev } }
  }, [query, cityHit])

  const setParams = (upd: Record<string, string | null>) => {
    const sp = new URLSearchParams(params.toString())
    for (const [k, v] of Object.entries(upd)) { if (v == null || v === '') sp.delete(k); else sp.set(k, v) }
    router.push(`/search?${sp.toString()}`, { scroll: false })
  }
  const toggle = (k: string) => {
    const base = read?.filters ?? []
    let a = added.filter(x => x !== k)
    let r = removed.filter(x => x !== k)
    if (active.includes(k)) { if (base.includes(k)) r = [...r, k] } else if (!base.includes(k)) a = [...a, k]
    setParams({ f: a.join(','), nf: r.join(',') })
  }
  const clear = () => setParams({ f: null, nf: (read?.filters ?? []).join(',') })
  const setTab = (t: Tab) => setParams({ tbm: t === 'all' ? null : t })
  const setSort = (s: SortKey) => setParams({ sort: s === 'relevance' ? null : s })
  const onNearMe = () => {
    const words = (read?.place ? '' : effective).replace(/\b(near\s*me|nearby|closest)\b/gi, '').trim()
    router.push(`/search?q=${encodeURIComponent(`${words || 'ramen'} near me`)}${tab !== 'all' ? `&tbm=${tab}` : ''}`)
  }

  const header = (
    <SearchHeader query={query} tab={tab} setTab={setTab} active={active} toggle={toggle} clear={clear}
      sort={sortParam} setSort={setSort} hasCenter={!!run?.center} onNearMe={onNearMe} />
  )

  if (error) {
    return <div className="pt-16">{header}<p className="max-w-3xl mx-auto px-4 py-16 text-ink-soft text-sm">Search couldn&apos;t load. Please refresh the page.</p></div>
  }
  if (!run || !read) {
    return (
      <div className="pt-16">
        {header}
        <div className="flex items-center justify-center gap-2 py-24 text-ink-soft text-sm"><Loader2 className="w-4 h-4 animate-spin" /> Searching…</div>
      </div>
    )
  }

  const waitingForLoc = read.nearMe && !hasPlace && (locState === 'asking' || locState === 'idle')
  const locFailed = read.nearMe && !hasPlace && (locState === 'denied' || locState === 'unavailable')
  const results = run.results
  const sortLabel = { relevance: '', distance: 'sorted by distance', rating: 'sorted by rating', reviews: 'sorted by most reviewed' }[sortParam]

  // How the query was read, in words: filters, rating and place.
  const readBits = [
    ...(read.minRating != null ? [`${read.minRating}+ stars`] : []),
    ...active.map(filterLabel),
    ...(read.nameWords.length && !run.notes.some(n => n.startsWith('No places named')) ? [`named “${read.nameWords.join(' ')}”`] : []),
  ]
  const placeText = read.place
    ? read.place.kind === 'zip' ? `near ZIP ${read.place.zip}` : `in ${read.place.label}`
    : run.where === 'your location' ? 'near you' : null
  const showRead = readBits.length > 0 || !!placeText || read.wantsBest

  const notices = (
    <div className="space-y-2 mb-4 text-sm">
      {fixed && (
        <div>
          <p className="text-ink">Showing results for <Link href={`/search?q=${encodeURIComponent(fixed)}`} className="font-semibold italic text-brand-ink hover:underline">{fixed}</Link></p>
          <p className="text-ink-soft text-xs mt-0.5">Search instead for <Link href={`/search?q=${encodeURIComponent(query)}&exact=1`} className="text-brand-ink hover:underline">{query}</Link></p>
        </div>
      )}
      {showRead && (
        <p className="text-xs text-ink-soft">
          Searched as: <span className="text-ink">{[read.wantsBest ? 'best' : null, ...readBits].filter(Boolean).join(' · ') || 'ramen'}</span>
          {placeText && <> <span className="text-ink">{placeText}</span></>}
          {sortLabel && <> · {sortLabel}</>}
        </p>
      )}
      {waitingForLoc && <p className="text-xs text-ink-soft flex items-center gap-1.5"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Finding your location…</p>}
      {locFailed && (
        <p className="text-xs text-ink-soft">We couldn&apos;t get your location, so these are top-rated spots across the US. Add a city or ZIP to your search to see what&apos;s close.</p>
      )}
      {run.notes.map(n => <p key={n} className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50 dark:bg-amber-500/10 border border-amber-200/70 dark:border-amber-400/20 rounded-lg px-3 py-2">{n}</p>)}
      {run.nationwide && !read.nearMe && !locFailed && (
        <p className="text-xs text-ink-soft">
          Showing spots across the US.{' '}
          <button onClick={() => (locState === 'ok' ? onNearMe() : ask())} className="font-semibold text-brand-ink hover:underline inline-flex items-center gap-1">
            <MapPin className="w-3 h-3" />{locState === 'asking' ? 'Finding you…' : 'Use my location'}
          </button>{' '}to see what&apos;s near you.
        </p>
      )}
    </div>
  )

  if (tab === 'map') {
    return (
      <div className="pt-16">
        {header}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-2 [&>div]:mb-1">{fixed || run.notes.length ? notices : null}</div>
        <MapsView results={results} center={run.center} user={usableUser} />
      </div>
    )
  }

  if (tab === 'isch') {
    const imgs = results.filter(p => p.ph).slice(0, 60)
    return (
      <div className="pt-16">
        {header}
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5">
          {notices}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
            {imgs.map(p => (
              <Link key={p.h} href={p.h} className="group block rounded-xl overflow-hidden bg-surface border border-line/10">
                <div className="relative aspect-[4/3] bg-sunken">
                  <RestaurantImage src={p.ph} alt={`${p.n} in ${p.c}, ${p.s}`} fill className="object-cover group-hover:scale-[1.02] transition-transform" sizes="(max-width: 640px) 50vw, 25vw" />
                </div>
                <div className="p-2">
                  <p className="text-xs font-semibold text-ink truncate group-hover:text-brand-ink">{p.n}</p>
                  <p className="text-[11px] text-ink-soft truncate">{p.c}, {p.s}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const guideHits: SearchHit[] = content
    ? [...content.findPages, ...content.blog, ...content.reviews, ...content.recipes]
    : []
  if (tab === 'guides') {
    return (
      <div className="pt-16">
        {header}
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-5">
          {fixed && notices}
          {!content ? (
            <p className="flex items-center gap-2 text-sm text-ink-soft py-10"><Loader2 className="w-4 h-4 animate-spin" /> Loading guides…</p>
          ) : guideHits.length ? (
            <div className="divide-y divide-line/8">{guideHits.map(h => <GuideRow key={h.href} h={h} />)}</div>
          ) : (
            <p className="text-sm text-ink-soft py-10">No guides matched. <Link href="/blog" className="text-brand-ink font-semibold hover:underline">Browse all ramen guides</Link>.</p>
          )}
        </div>
      </div>
    )
  }

  // All tab
  const organic = results.slice(4, 4 + shown)
  // Best place-level page first (city map page or "best ramen in" list).
  const leadGuides = content ? [...content.blog.filter(b => b.score >= 100), ...content.findPages.filter(f => f.score >= 99)].slice(0, 2) : []
  const midGuides = content
    ? [...content.blog.filter(b => b.score < 100), ...content.reviews, ...content.findPages.filter(f => f.score < 99), ...content.recipes]
        .filter(h => !leadGuides.includes(h)).slice(0, 3)
    : []
  const stateName = read.place?.kind === 'state' ? STATE_CODE_TO_NAME[read.place.state] : null

  return (
    <div className="pt-16">
      {header}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-4">
        <div className="max-w-3xl">
          {cityHit && <CityLead city={cityHit} results={results} pages={cityPages} />}
          <p className="text-xs text-ink-faint mb-3">{results.length === 1 ? "1 result" : `About ${results.length.toLocaleString()} results`}</p>
          {notices}
          {!cityHit && <h1 className="sr-only">Ramen search results for {query}</h1>}
          {results.length > 0 && (
            <PlacesPack results={results} onMore={() => setTab('map')} activeId={packActive} setActive={setPackActive} user={usableUser} />
          )}
          <div className="divide-y divide-line/8">
            {leadGuides.map(h => <GuideRow key={h.href} h={h} />)}
            {organic.map((p, i) => (
              <div key={p.h}>
                <PlaceRow p={p} />
                {i === 2 && midGuides.length > 0 && (
                  <section className="py-5" aria-label="Guides">
                    <h2 className="text-sm font-semibold text-ink mb-2">Guides and reviews</h2>
                    <ul className="space-y-1.5">
                      {midGuides.map(h => (
                        <li key={h.href}><Link href={h.href} className="text-sm text-brand-ink hover:underline">{h.title}</Link>
                          {(h.subtitle || h.meta) && <span className="text-xs text-ink-soft"> · {[h.subtitle, h.meta].filter(Boolean).join(' · ')}</span>}</li>
                      ))}
                    </ul>
                    <button onClick={() => setTab('guides')} className="mt-2 text-xs font-semibold text-ink-soft hover:text-brand-ink">All guides ›</button>
                  </section>
                )}
                {i === 5 && organic.length >= 8 && (
                  <div className="py-5"><AdUnit placement="content" /></div>
                )}
              </div>
            ))}
          </div>
          {results.length > 4 + shown && (
            <button onClick={() => setShown(s => s + PAGE)}
              className="mt-4 w-full sm:w-auto px-6 py-2.5 rounded-full border border-line/15 text-sm font-semibold text-ink hover:border-brand hover:text-brand-ink">
              More results
            </button>
          )}
          {cityHit && data && <CityFacts city={cityHit} results={results} cities={data.geo.cities} pages={cityPages} />}
          {stateName && (
            <p className="mt-6 text-xs text-ink-soft">Browse every city we list in <Link href={`/state`} className="text-brand-ink hover:underline">{stateName}</Link>.</p>
          )}
        </div>
      </div>
    </div>
  )
}
