'use client'

// Browser loaders for the static search data. Each file is fetched once per
// page view and shared by every component that asks for it.
import { useEffect, useState } from 'react'
import { buildGeo, type Geo, type SearchPlace } from './search-places'
import type { SearchCorpus } from './site-search'

let placesPromise: Promise<{ places: SearchPlace[]; geo: Geo }> | null = null
export function loadPlaces() {
  placesPromise ??= fetch('/data/search-places.json')
    .then(r => { if (!r.ok) throw new Error(`search-places ${r.status}`); return r.json() as Promise<SearchPlace[]> })
    .then(places => ({ places, geo: buildGeo(places) }))
  placesPromise.catch(() => { placesPromise = null })
  return placesPromise
}

let corpusPromise: Promise<SearchCorpus> | null = null
export function loadCorpus() {
  corpusPromise ??= fetch('/data/search-index.json').then(r => r.json() as Promise<SearchCorpus>)
  corpusPromise.catch(() => { corpusPromise = null })
  return corpusPromise
}

export function usePlaces() {
  const [data, setData] = useState<{ places: SearchPlace[]; geo: Geo } | null>(null)
  const [error, setError] = useState(false)
  useEffect(() => {
    let live = true
    loadPlaces().then(d => { if (live) setData(d) }, () => { if (live) setError(true) })
    return () => { live = false }
  }, [])
  return { data, error }
}

export function useCorpus(enabled = true) {
  const [corpus, setCorpus] = useState<SearchCorpus | null>(null)
  useEffect(() => {
    if (!enabled) return
    let live = true
    loadCorpus().then(c => { if (live) setCorpus(c) }, () => {})
    return () => { live = false }
  }, [enabled])
  return corpus
}

export type UserLoc = { lat: number; lng: number }
export type LocState = 'idle' | 'asking' | 'ok' | 'denied' | 'unavailable'

let cachedLoc: UserLoc | null = null

/** Visitor location. Read silently when permission was already granted;
 *  otherwise only when `ask()` is called (a tap, or a "near me" search). */
export function useUserLocation(askNow: boolean) {
  const [loc, setLoc] = useState<UserLoc | null>(cachedLoc)
  const [state, setState] = useState<LocState>(cachedLoc ? 'ok' : 'idle')

  const ask = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) { setState('unavailable'); return }
    setState('asking')
    navigator.geolocation.getCurrentPosition(
      pos => {
        cachedLoc = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setLoc(cachedLoc)
        setState('ok')
      },
      err => setState(err.code === err.PERMISSION_DENIED ? 'denied' : 'unavailable'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 10 * 60 * 1000 },
    )
  }

  useEffect(() => {
    if (cachedLoc) return
    if (askNow) { ask(); return }
    // Already allowed on an earlier visit: use it without a prompt.
    navigator.permissions?.query({ name: 'geolocation' as PermissionName })
      .then(p => { if (p.state === 'granted') ask() })
      .catch(() => {})
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [askNow])

  return { loc, state, ask }
}
