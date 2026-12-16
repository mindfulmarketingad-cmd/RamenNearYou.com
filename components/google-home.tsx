'use client'

// The homepage, laid out like Google's (and like GolfSimulatorsNearMe.com's):
// one big search box in the middle of the first screen, two buttons, a row of
// "near me" chips, then a carousel of ramen near the visitor. Searches go to
// the Google-style results page (/search), which reads cities, ZIPs and
// filters like "open now" or "tonkotsu" straight from the words.
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Search, X, LocateFixed, Star, Loader2 } from 'lucide-react'
import { isOpenNow } from '@/lib/hours'
import { fetchNearby, type NearbyResult } from '@/lib/nearby-client'
import { rememberLoc, storedLoc, type UserLoc } from '@/lib/use-search-data'

type HomeCard = {
  h: string; n: string; c: string; s: string
  r: number | null; rc: number; ph?: string
  hr?: Record<string, string[]> | null
  mi?: number
}

const LOC_EVENT = 'rny:location'

const CHIPS = [
  'Ramen near me',
  'Ramen open now near me',
  'Late night ramen near me',
  'Tonkotsu ramen near me',
  'Spicy ramen near me',
  'Vegan ramen near me',
]

// ── Location ───────────────────────────────────────────────────────────────

function askLocation(): Promise<UserLoc | null> {
  return new Promise(resolve => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) { resolve(null); return }
    navigator.geolocation.getCurrentPosition(
      pos => {
        const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        rememberLoc(loc)
        window.dispatchEvent(new Event(LOC_EVENT))
        resolve(loc)
      },
      () => resolve(null),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    )
  })
}

// ── Search box with suggestions ──────────────────────────────────────────────

type SuggestFile = { c: [string, string, number][]; v: [string, string, string, string][] }
type Suggestion = { key: string; kind: 'city' | 'venue'; label: string; hint: string; href: string }

let suggestPromise: Promise<SuggestFile> | null = null
function loadSuggest() {
  suggestPromise ??= fetch('/data/home-suggest.json').then(r => {
    if (!r.ok) throw new Error(String(r.status))
    return r.json() as Promise<SuggestFile>
  })
  suggestPromise.catch(() => { suggestPromise = null })
  return suggestPromise
}

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim()

function suggest(file: SuggestFile, q: string): Suggestion[] {
  const n = norm(q)
  if (n.length < 2 || /^\d+$/.test(n)) return []
  const out: Suggestion[] = []
  for (const [city, st, count] of file.c) {
    const label = `${city}, ${st}`
    const ln = norm(label)
    if (ln.startsWith(n) || norm(city).startsWith(n)) {
      out.push({ key: `c:${label}`, kind: 'city', label: `Ramen in ${label}`, hint: `${count} spot${count === 1 ? '' : 's'}`, href: `/search?q=${encodeURIComponent(`ramen in ${label}`)}` })
      if (out.length >= 4) break
    }
  }
  const words = n.split(' ')
  for (const [name, href, city, st] of file.v) {
    const nn = norm(name)
    if (words.every(w => nn.includes(w)) && (nn.startsWith(n) || nn.includes(` ${words[0]}`) || n.length >= 4)) {
      out.push({ key: `v:${href}`, kind: 'venue', label: name, hint: `${city}, ${st}`, href })
      if (out.length >= 8) break
    }
  }
  return out
}

function HomeSearchBox({ onLucky }: { onLucky: () => void }) {
  const router = useRouter()
  const id = useId().replace(/:/g, '')
  const listId = `home-suggest-${id}`
  const inputRef = useRef<HTMLInputElement>(null)
  const [q, setQ] = useState('')
  const [file, setFile] = useState<SuggestFile | null>(null)
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [locating, setLocating] = useState(false)

  const items = useMemo(() => (file ? suggest(file, q) : []), [file, q])
  const showList = open && items.length > 0

  function ensureFile() {
    if (!file) loadSuggest().then(setFile, () => {})
  }

  async function goNear(query: string) {
    setLocating(true)
    await askLocation()
    setLocating(false)
    // /search asks again (or reads the spot just saved) and explains if the
    // visitor said no, so a refusal never dead-ends here.
    router.push(`/search?q=${encodeURIComponent(query)}`)
  }

  function submit() {
    const pick = showList ? items[active] : null
    if (pick) { router.push(pick.href); return }
    const v = q.trim()
    if (!v) { inputRef.current?.focus(); return }
    if (/\b(near\s*(me|by)|nearby|closest|nearest|around\s+me)\b/i.test(v)) { void goNear(v); return }
    router.push(`/search?q=${encodeURIComponent(v)}`)
  }

  return (
    <div className="w-full max-w-[720px]">
      <form id={`${listId}-form`} role="search" onSubmit={e => { e.preventDefault(); submit() }} className="relative">
        <h1 className="font-serif text-[26px] sm:text-[34px] leading-tight font-bold text-ink text-center mb-4">Find Ramen Near Me</h1>
        <div className={`flex items-center h-14 sm:h-16 px-4 sm:px-5 gap-3 bg-surface border border-line/15 shadow-sm focus-within:shadow-md focus-within:border-brand/60 transition-shadow ${showList ? 'rounded-t-[28px] sm:rounded-t-[32px] rounded-b-none' : 'rounded-full'}`}>
          <Search className="w-5 h-5 text-ink-faint shrink-0" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            role="combobox"
            aria-expanded={showList}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={showList ? `${listId}-${active}` : undefined}
            aria-label="Find ramen near me"
            autoComplete="off"
            enterKeyHint="search"
            placeholder="Enter a city or ZIP to find ramen near you"
            value={q}
            onFocus={() => { ensureFile(); setOpen(true) }}
            onChange={e => { ensureFile(); setQ(e.target.value); setActive(0); setOpen(true) }}
            onBlur={() => window.setTimeout(() => setOpen(false), 120)}
            onKeyDown={e => {
              if (e.key === 'ArrowDown' && items.length) { e.preventDefault(); setOpen(true); setActive(a => (a + 1) % items.length) }
              else if (e.key === 'ArrowUp' && items.length) { e.preventDefault(); setOpen(true); setActive(a => (a - 1 + items.length) % items.length) }
              else if (e.key === 'Escape') setOpen(false)
            }}
            className="flex-1 min-w-0 bg-transparent outline-none text-ink placeholder-ink-faint text-[17px] sm:text-[19px] [&::-webkit-search-cancel-button]:hidden"
          />
          {q && (
            <button type="button" aria-label="Clear search" onClick={() => { setQ(''); inputRef.current?.focus() }} className="p-1.5 rounded-full text-ink-faint hover:text-ink hover:bg-sunken">
              <X className="w-5 h-5" />
            </button>
          )}
          <button type="button" aria-label="Ramen near me" title="Ramen near me" onClick={() => void goNear(q.trim() && !/near\s*me/i.test(q) ? `${q.trim()} near me` : q.trim() || 'ramen near me')}
            className="w-9 h-9 grid place-items-center rounded-full text-brand-ink hover:bg-sunken shrink-0">
            {locating ? <Loader2 className="w-5 h-5 animate-spin" /> : <LocateFixed className="w-5 h-5" />}
          </button>
        </div>
        {showList && (
          <ul id={listId} role="listbox" aria-label="Search suggestions"
            className="absolute z-30 left-0 right-0 bg-surface border border-t-0 border-line/15 rounded-b-[24px] shadow-md py-2 overflow-hidden">
            {items.map((s, i) => (
              <li key={s.key} id={`${listId}-${i}`} role="option" aria-selected={i === active}
                onMouseEnter={() => setActive(i)}
                onMouseDown={e => { e.preventDefault(); router.push(s.href) }}
                className={`flex items-center gap-3 px-5 py-2 cursor-pointer text-[15px] text-ink ${i === active ? 'bg-sunken' : ''}`}>
                <span className="text-ink-faint shrink-0">{s.kind === 'city' ? <LocateFixed className="w-4 h-4" /> : <Search className="w-4 h-4" />}</span>
                <span className="truncate">{s.label}</span>
                <span className="ml-auto pl-3 text-xs text-ink-soft whitespace-nowrap">{s.hint}</span>
              </li>
            ))}
          </ul>
        )}
      </form>

      <div className="flex justify-center gap-3 mt-7">
        <button type="submit" form={`${listId}-form`} className="h-9 px-4 rounded bg-sunken border border-line/10 text-ink text-sm font-semibold hover:border-brand/60 hover:shadow-sm">
          Search Ramen
        </button>
        <button type="button" onClick={onLucky} className="h-9 px-4 rounded bg-sunken border border-line/10 text-ink text-sm font-semibold hover:border-brand/60 hover:shadow-sm">
          I&apos;m Feeling Lucky
        </button>
      </div>

      <div className="flex flex-wrap justify-center gap-2 mt-4">
        {CHIPS.map(c => (
          <button key={c} type="button" onClick={() => void goNear(c)}
            className="px-3 py-1.5 rounded-full border border-line/12 bg-surface text-brand-ink text-[13px] font-semibold hover:border-brand/60 hover:bg-sunken">
            {c}
          </button>
        ))}
      </div>
    </div>
  )
}

// ── "Ramen near you" carousel ───────────────────────────────────────────────

function fromNearby(r: NearbyResult): HomeCard {
  return {
    h: `/${r.citySlug}/${r.stateSlug}/${r.slug}`, n: r.name, c: r.city, s: r.stateCode,
    r: r.rating, rc: r.reviewCount, ph: r.photo || undefined, mi: r.distanceMiles,
    // fetchNearby already worked out open/closed; carry it in hr-free form
    hr: undefined,
  }
}

function NearbyCarousel({ top }: { top: HomeCard[] | null }) {
  const [near, setNear] = useState<{ heading: string; cards: HomeCard[]; open: Map<string, boolean | null> } | null>(null)
  const track = useRef<HTMLUListElement>(null)
  const [edges, setEdges] = useState({ start: true, end: false })

  const loadNear = useCallback(async (loc: UserLoc) => {
    try {
      let { results } = await fetchNearby({ lat: loc.lat, lng: loc.lng, radius: 25, sort: 'closest', filters: [], limit: 20 })
      if (results.length < 4) ({ results } = await fetchNearby({ lat: loc.lat, lng: loc.lng, radius: 50, sort: 'closest', filters: [], limit: 20 }))
      if (!results.length) return
      setNear({
        heading: `Ramen near ${results[0].city}`,
        cards: results.map(fromNearby),
        open: new Map(results.map(r => [`/${r.citySlug}/${r.stateSlug}/${r.slug}`, r.openNow])),
      })
    } catch { /* keep the nationwide row */ }
  }, [])

  useEffect(() => {
    const fromStore = storedLoc()
    if (fromStore) void loadNear(fromStore)
    else {
      // Already allowed on an earlier visit: use it without a prompt.
      navigator.permissions?.query({ name: 'geolocation' as PermissionName })
        .then(p => { if (p.state === 'granted') askLocation().then(l => { if (l) void loadNear(l) }) })
        .catch(() => {})
    }
    const onLoc = () => { const l = storedLoc(); if (l) void loadNear(l) }
    window.addEventListener(LOC_EVENT, onLoc)
    return () => window.removeEventListener(LOC_EVENT, onLoc)
  }, [loadNear])

  const cards = near?.cards ?? top
  const heading = near?.heading ?? 'Top-rated ramen across the US'

  const updateEdges = useCallback(() => {
    const el = track.current
    if (!el) return
    setEdges({ start: el.scrollLeft <= 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 })
  }, [])
  useEffect(() => { updateEdges() }, [cards, updateEdges])

  function scroll(dir: 1 | -1) {
    const el = track.current
    if (el) el.scrollBy({ left: dir * Math.max(el.clientWidth * 0.85, 240), behavior: 'smooth' })
  }

  return (
    <section aria-label={heading} aria-busy={!cards} className="w-full max-w-[1100px] mt-10 sm:mt-12 text-left">
      <div className="flex items-center justify-between gap-3 mb-3">
        <h2 className="font-serif text-lg sm:text-xl font-bold text-ink">{heading}</h2>
        <div className="flex gap-2">
          {([-1, 1] as const).map(d => (
            <button key={d} type="button" onClick={() => scroll(d)} disabled={d === -1 ? edges.start : edges.end}
              aria-label={d === -1 ? 'Scroll left' : 'Scroll right'}
              className="w-9 h-9 rounded-full border border-line/12 bg-surface text-ink text-xl leading-none grid place-items-center pb-0.5 disabled:opacity-35 hover:border-brand/60">
              {d === -1 ? '‹' : '›'}
            </button>
          ))}
        </div>
      </div>
      <ul ref={track} onScroll={updateEdges}
        className="grid grid-flow-col auto-cols-[272px] gap-3 overflow-x-auto snap-x snap-mandatory pb-2.5 pt-0.5 px-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden min-h-[92px]">
        {cards
          ? cards.map(p => {
              const open = near ? near.open.get(p.h) ?? null : isOpenNow(p.hr ?? null)
              return (
                <li key={p.h} className="snap-start bg-surface border border-line/12 rounded-2xl hover:border-brand/60 transition-colors">
                  <Link href={p.h} className="flex gap-3 p-3 h-full">
                    <span className="relative w-16 h-16 shrink-0 rounded-xl overflow-hidden bg-sunken grid place-items-center text-2xl" aria-hidden="true">
                      🍜
                      {p.ph && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.ph} alt="" loading="lazy" referrerPolicy="no-referrer"
                          onError={e => { e.currentTarget.style.display = 'none' }}
                          className="absolute inset-0 w-full h-full object-cover" />
                      )}
                    </span>
                    <span className="flex flex-col gap-0.5 min-w-0">
                      <span className="font-bold text-[15px] leading-snug text-brand-ink line-clamp-2">{p.n}</span>
                      <span className="text-[13px] text-ink-soft">
                        {p.c}, {p.s}{p.mi != null ? ` · ${p.mi < 0.1 ? 'under 0.1' : p.mi.toFixed(1)} mi` : ''}
                      </span>
                      <span className="flex items-center gap-1.5 whitespace-nowrap text-[12.5px]">
                        {p.r != null && p.rc > 0 && (
                          <span className="inline-flex items-center gap-0.5 font-bold text-ink">
                            <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
                            {p.r.toFixed(1)} <em className="not-italic font-medium text-ink-soft">({p.rc.toLocaleString('en-US')})</em>
                          </span>
                        )}
                        {open != null && (
                          <span className={`font-bold rounded-full px-2 py-px ${open ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-400' : 'bg-red-500/10 text-red-700 dark:text-red-400'}`}>
                            {open ? 'Open now' : 'Closed'}
                          </span>
                        )}
                      </span>
                    </span>
                  </Link>
                </li>
              )
            })
          : Array.from({ length: 4 }, (_, i) => <li key={i} aria-hidden="true" className="h-[90px] rounded-2xl bg-line/5 animate-pulse" />)}
      </ul>
    </section>
  )
}

// ── Page body ────────────────────────────────────────────────────────────────

export default function GoogleHome() {
  const router = useRouter()
  const [top, setTop] = useState<{ top: HomeCard[]; lucky: string[] } | null>(null)

  useEffect(() => {
    let live = true
    fetch('/data/home-top.json').then(r => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(d => { if (live) setTop(d) }, () => {})
    return () => { live = false }
  }, [])

  function lucky() {
    const pool = top?.lucky?.length ? top.lucky : top?.top.map(t => t.h) ?? []
    if (!pool.length) { router.push('/search?q=top+rated+ramen'); return }
    router.push(pool[Math.floor(Math.random() * pool.length)])
  }

  return (
    <section className="min-h-[calc(100svh-64px)] flex flex-col items-center justify-center px-3 sm:px-6 pt-10 pb-12 bg-sunken">
      <HomeSearchBox onLucky={lucky} />
      <NearbyCarousel top={top?.top ?? null} />
    </section>
  )
}
