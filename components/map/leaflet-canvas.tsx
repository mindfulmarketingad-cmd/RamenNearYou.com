'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import { MarkerClusterGroup } from 'leaflet.markercluster'
import 'leaflet/dist/leaflet.css'
import 'leaflet.markercluster/dist/MarkerCluster.Default.css'
import type { MapPin } from '@/lib/map-pages'

export type HubMarker = {
  name: string
  href: string
  lat: number
  lng: number
  count: number
}

type LeafletCanvasProps = {
  pins?: MapPin[]
  hubMarkers?: HubMarker[]
  cluster?: boolean
  ariaLabel: string
}

const OSM_URL = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
const OSM_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

function pinIcon(rating: number | null) {
  const label = rating != null ? rating.toFixed(1) : ''
  return L.divIcon({
    className: 'rny-map-pin',
    html: `<span class="rny-map-pin-dot">${label}</span>`,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -12],
  })
}

function hubIcon(count: number) {
  return L.divIcon({
    className: 'rny-map-hub',
    html: `<span class="rny-map-hub-dot">${count}</span>`,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -14],
  })
}

function popupHtml(pin: MapPin): string {
  const rating = pin.rating != null ? `<div>${pin.rating.toFixed(1)} rating</div>` : ''
  return `<div class="rny-map-popup"><strong>${escapeHtml(pin.name)}</strong><div>${escapeHtml(pin.city)}</div>${rating}<a href="${pin.href}">View listing</a></div>`
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

export default function LeafletCanvas({ pins = [], hubMarkers = [], cluster = false, ariaLabel }: LeafletCanvasProps) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return

    const map = L.map(root, { scrollWheelZoom: false, attributionControl: true })
    L.tileLayer(OSM_URL, { attribution: OSM_ATTR, maxZoom: 18 }).addTo(map)

    const bounds = L.latLngBounds([])

    if (hubMarkers.length > 0) {
      const layer = new MarkerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 36 })
      for (const marker of hubMarkers) {
        const latLng: L.LatLngExpression = [marker.lat, marker.lng]
        bounds.extend(latLng)
        const pin = L.marker(latLng, { icon: hubIcon(marker.count), title: marker.name })
        pin.bindPopup(
          `<div class="rny-map-popup"><strong>${escapeHtml(marker.name)}</strong><div>${marker.count} listings</div><a href="${marker.href}">Open state map</a></div>`,
        )
        layer.addLayer(pin)
      }
      map.addLayer(layer as unknown as L.Layer)
    } else {
      const layer = cluster
        ? new MarkerClusterGroup({ showCoverageOnHover: false, maxClusterRadius: 48 })
        : L.layerGroup()
      for (const pin of pins) {
        const latLng: L.LatLngExpression = [pin.lat, pin.lng]
        bounds.extend(latLng)
        const marker = L.marker(latLng, { icon: pinIcon(pin.rating), title: pin.name })
        marker.bindPopup(popupHtml(pin))
        marker.on('popupopen', () => {
          const link = root.querySelector('.rny-map-popup a')
          if (link instanceof HTMLAnchorElement) link.href = pin.href
        })
        layer.addLayer(marker)
      }
      map.addLayer(layer as unknown as L.Layer)
    }

    if (hubMarkers.length > 0) {
      const continental = L.latLngBounds([])
      for (const marker of hubMarkers) {
        if (marker.lng > -130 && marker.lat > 24) continental.extend([marker.lat, marker.lng])
      }
      if (continental.isValid()) map.fitBounds(continental.pad(0.18), { maxZoom: 5 })
      else map.setView([39.8, -98.5], 4)
    } else if (bounds.isValid()) {
      map.fitBounds(bounds.pad(0.12), { maxZoom: 12 })
    } else {
      map.setView([39.8, -98.5], 4)
    }

    const resize = () => map.invalidateSize()
    const timer = window.setTimeout(resize, 80)
    window.addEventListener('resize', resize)

    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('resize', resize)
      map.remove()
    }
  }, [pins, hubMarkers, cluster])

  return <div ref={rootRef} className="h-full w-full" role="region" aria-label={ariaLabel} />
}
