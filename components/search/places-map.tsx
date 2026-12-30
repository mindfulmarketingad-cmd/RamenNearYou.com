'use client'

// Leaflet map shared by the /search Places pack, the Maps tab and /map.
// Numbered pins for a short result list, or grid clusters for a whole
// region. Load it with next/dynamic and ssr: false: Leaflet needs `window`.
import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useTheme } from 'next-themes'

export type MapPin = {
  id: string
  lat: number
  lng: number
  title: string
  /** Text inside the pin (a result number). Omit for a plain dot. */
  label?: string
  pho?: boolean
}

export type MapBounds = { north: number; south: number; east: number; west: number; zoom: number }

type Props = {
  pins: MapPin[]
  activeId?: string | null
  onSelect?: (id: string) => void
  /** Fit the view to the pins whenever this key changes. */
  fitKey?: string
  center?: { lat: number; lng: number } | null
  user?: { lat: number; lng: number } | null
  cluster?: boolean
  onBounds?: (b: MapBounds) => void
  interactive?: boolean
  className?: string
  /** Center the active pin when it changes (list hover/click). */
  panToActive?: boolean
  /** Move the view here whenever `focus.key` changes. */
  focus?: { lat: number; lng: number; zoom: number; key: string } | null
  /** Where the +/- buttons sit. */
  zoomPosition?: 'topleft' | 'topright' | 'bottomleft' | 'bottomright'
}

const BRAND = '#B57F50'
const PHO = '#16a34a'

function pinIcon(p: MapPin, active: boolean): L.DivIcon {
  const color = p.pho ? PHO : BRAND
  const size = p.label ? (active ? 30 : 26) : active ? 18 : 12
  const html = p.label
    ? `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${active ? '#1E2026' : color};color:#fff;font:700 ${active ? 13 : 12}px/1 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.35)">${p.label}</div>`
    : `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${active ? '#1E2026' : color};border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.35)"></div>`
  return L.divIcon({ html, className: 'rny-pin', iconSize: [size, size], iconAnchor: [size / 2, size / 2] })
}

function clusterIcon(count: number): L.DivIcon {
  const size = count < 10 ? 30 : count < 100 ? 36 : count < 1000 ? 42 : 48
  const label = count >= 1000 ? `${Math.round(count / 100) / 10}k` : String(count)
  const html = `<div style="width:${size}px;height:${size}px;border-radius:9999px;background:${BRAND};color:#fff;font:700 12px/1 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;border:3px solid rgba(255,255,255,.85);box-shadow:0 1px 5px rgba(0,0,0,.35)">${label}</div>`
  return L.divIcon({ html, className: 'rny-cluster', iconSize: [size, size], iconAnchor: [size / 2, size / 2] })
}

export default function PlacesMap({
  pins, activeId, onSelect, fitKey, center, user, cluster = false, onBounds,
  interactive = true, className = '', panToActive = false, focus = null, zoomPosition = 'topleft',
}: Props) {
  const el = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const layerRef = useRef<L.LayerGroup | null>(null)
  const baseRef = useRef<L.TileLayer | null>(null)
  const userRef = useRef<L.CircleMarker | null>(null)
  const [ready, setReady] = useState(false)
  const [view, setView] = useState(0)
  const { resolvedTheme } = useTheme()
  const isDark = resolvedTheme === 'dark'
  const cbRef = useRef({ onSelect, onBounds })
  cbRef.current = { onSelect, onBounds }

  useEffect(() => {
    if (!el.current || mapRef.current) return
    const map = L.map(el.current, {
      zoomControl: false,
      attributionControl: true,
      scrollWheelZoom: interactive,
      dragging: interactive,
      touchZoom: interactive,
      doubleClickZoom: interactive,
      boxZoom: interactive,
      keyboard: interactive,
    }).setView([39.5, -98.35], 4)
    if (interactive) L.control.zoom({ position: zoomPosition }).addTo(map)
    layerRef.current = L.layerGroup().addTo(map)
    const report = () => {
      const b = map.getBounds()
      cbRef.current.onBounds?.({ north: b.getNorth(), south: b.getSouth(), east: b.getEast(), west: b.getWest(), zoom: map.getZoom() })
      setView(v => v + 1)
    }
    map.on('moveend', report)
    mapRef.current = map
    report()
    setReady(true)
    // The container can get its size after mount (tabs, bottom sheets).
    const ro = new ResizeObserver(() => map.invalidateSize())
    ro.observe(el.current)
    return () => { ro.disconnect(); map.remove(); mapRef.current = null }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Base tiles follow the site theme.
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    baseRef.current?.remove()
    // Dark mode darkens the OpenStreetMap tiles with a CSS filter (no tile key needed).
    baseRef.current = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', maxZoom: 19,
      className: isDark ? 'rny-tiles-dark' : '',
    }).addTo(map)
    baseRef.current.setZIndex(0)
  }, [ready, isDark])

  // Fit to the pins (or the given center) when the result set changes.
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || fitKey === undefined) return
    const pts = pins.map(p => L.latLng(p.lat, p.lng))
    if (pts.length > 1) map.fitBounds(L.latLngBounds(pts), { padding: [28, 28], maxZoom: 14, animate: false })
    else if (pts.length === 1) map.setView(pts[0], 13, { animate: false })
    else if (center) map.setView([center.lat, center.lng], 11, { animate: false })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, fitKey])

  // Visitor location dot.
  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map) return
    userRef.current?.remove()
    userRef.current = user
      ? L.circleMarker([user.lat, user.lng], { radius: 7, color: '#fff', weight: 2, fillColor: '#2563eb', fillOpacity: 1 }).addTo(map)
      : null
  }, [ready, user])

  // Pins / clusters.
  useEffect(() => {
    const map = mapRef.current
    const layer = layerRef.current
    if (!ready || !map || !layer) return
    layer.clearLayers()
    const select = (id: string) => cbRef.current.onSelect?.(id)
    if (cluster && map.getZoom() < 13 && pins.length > 60) {
      const cell = 56
      const bounds = map.getBounds().pad(0.25)
      const cells = new Map<string, { n: number; lat: number; lng: number; one: MapPin }>()
      for (const p of pins) {
        if (!bounds.contains([p.lat, p.lng])) continue
        const pt = map.project([p.lat, p.lng], map.getZoom())
        const key = `${Math.floor(pt.x / cell)}:${Math.floor(pt.y / cell)}`
        const c = cells.get(key)
        if (c) { c.n++; c.lat += p.lat; c.lng += p.lng } else cells.set(key, { n: 1, lat: p.lat, lng: p.lng, one: p })
      }
      for (const c of cells.values()) {
        if (c.n === 1) {
          const m = L.marker([c.one.lat, c.one.lng], { icon: pinIcon(c.one, c.one.id === activeId), title: c.one.title, zIndexOffset: c.one.id === activeId ? 1000 : 0 })
          m.on('click', () => select(c.one.id))
          layer.addLayer(m)
        } else {
          const at = L.latLng(c.lat / c.n, c.lng / c.n)
          const m = L.marker(at, { icon: clusterIcon(c.n), title: `${c.n} places` })
          m.on('click', () => map.setView(at, Math.min(map.getZoom() + 2, 16)))
          layer.addLayer(m)
        }
      }
      return
    }
    const visible = cluster ? map.getBounds().pad(0.2) : null
    for (const p of pins) {
      if (visible && !visible.contains([p.lat, p.lng])) continue
      const active = p.id === activeId
      const m = L.marker([p.lat, p.lng], { icon: pinIcon(p, active), title: p.title, zIndexOffset: active ? 1000 : 0, keyboard: interactive })
      if (interactive) m.on('click', () => select(p.id))
      m.bindTooltip(p.title, { direction: 'top', offset: [0, -12] })
      layer.addLayer(m)
    }
  }, [ready, pins, activeId, cluster, view, interactive])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || !panToActive || !activeId) return
    const p = pins.find(x => x.id === activeId)
    if (p && !map.getBounds().pad(-0.1).contains([p.lat, p.lng])) map.panTo([p.lat, p.lng])
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId])

  useEffect(() => {
    const map = mapRef.current
    if (!ready || !map || !focus) return
    map.setView([focus.lat, focus.lng], focus.zoom)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, focus?.key])

  return <div ref={el} className={`w-full h-full min-h-[200px] z-0 ${className}`} />
}

