'use client'

import { useEffect, useRef } from 'react'
import type { FinderPlace } from '@/lib/finder-index'
import { isTopRatedHighlight } from '@/lib/top-rated'
import { placeKey } from '@/lib/finder-spot'

type RankedPlace = FinderPlace & { d?: number | null }

const BRAND = '#B57F50'
const GOLD = '#D4A017'

function markerHtml(place: RankedPlace): string {
  const gold = isTopRatedHighlight(place.r)
  const fill = gold ? GOLD : BRAND
  const label = place.r != null ? place.r.toFixed(1) : '•'
  return `<div style="width:34px;height:34px;border-radius:999px;background:${fill};color:#fff;border:2px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.28);display:grid;place-items:center;font:700 11px/1 DM Sans,system-ui,sans-serif">${label}</div>`
}

export default function FinderResultsMap({
  places,
  onOpen,
}: {
  places: RankedPlace[]
  onOpen: (key: string) => void
}) {
  const hostRef = useRef<HTMLDivElement>(null)
  const onOpenRef = useRef(onOpen)
  onOpenRef.current = onOpen

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    let cancelled = false
    let map: import('leaflet').Map | null = null

    void (async () => {
      const leaflet = await import('leaflet')
      await import('leaflet/dist/leaflet.css')
      if (cancelled || !hostRef.current) return
      const L = leaflet.default ?? leaflet

      map = L.map(host, { scrollWheelZoom: true, zoomControl: true })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19,
      }).addTo(map)

      const located = places.filter((p) => Number.isFinite(p.la) && Number.isFinite(p.lo))
      const bounds = L.latLngBounds([])
      for (const place of located) {
        const key = placeKey(place)
        const icon = L.divIcon({
          className: 'finder-map-pin',
          html: markerHtml(place),
          iconSize: [34, 34],
          iconAnchor: [17, 17],
          popupAnchor: [0, -16],
        })
        const marker = L.marker([place.la, place.lo], { icon, title: place.n }).addTo(map)
        const popup = document.createElement('div')
        popup.style.minWidth = '160px'
        const title = document.createElement('p')
        title.textContent = place.n
        title.style.fontWeight = '700'
        title.style.margin = '0 0 8px'
        const btn = document.createElement('button')
        btn.type = 'button'
        btn.textContent = 'Details'
        btn.style.cssText = 'height:36px;padding:0 12px;border-radius:999px;border:0;background:#1E2026;color:#fff;font-weight:600;cursor:pointer'
        btn.addEventListener('click', () => onOpenRef.current(key))
        popup.append(title, btn)
        marker.bindPopup(popup)
        bounds.extend([place.la, place.lo])
      }

      if (located.length === 1) {
        map.setView([located[0].la, located[0].lo], 14)
      } else if (located.length > 1) {
        map.fitBounds(bounds, { padding: [28, 28], maxZoom: 14 })
      } else {
        map.setView([39.8, -98.5], 4)
      }
      window.setTimeout(() => map?.invalidateSize(), 80)
    })()

    return () => {
      cancelled = true
      map?.remove()
    }
  }, [places])

  return (
    <div
      ref={hostRef}
      className="finder-results-map relative z-0 isolate mt-3 h-[70vh] min-h-[360px] w-full overflow-hidden rounded-2xl border border-line/10 bg-sunken"
      role="region"
      aria-label="Map of nearby ramen shops"
    />
  )
}
