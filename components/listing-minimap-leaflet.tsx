'use client'

import { useEffect, useRef } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'

const PIN_HTML = `
  <div style="
    position:relative;
    width:36px;height:44px;
    display:flex;align-items:flex-start;justify-content:center;
  ">
    <div style="
      width:36px;height:36px;
      background:#B57F50;
      border:3px solid white;
      border-radius:50% 50% 50% 0;
      transform:rotate(-45deg);
      box-shadow:0 3px 10px rgba(0,0,0,0.35);
      display:flex;align-items:center;justify-content:center;
    ">
      <div style="width:9px;height:9px;border-radius:50%;background:white;transform:rotate(45deg)"></div>
    </div>
  </div>
`

const pinIcon = () =>
  L.divIcon({
    className: '',
    html: PIN_HTML,
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -46],
  })

interface Props {
  lat: number
  lng: number
  name: string
  address: string
  label: string
}

export default function ListingMinimapLeaflet({ lat, lng, name, address, label }: Props) {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return

    const map = L.map(containerRef.current, {
      center: [lat, lng],
      zoom: 15,
      zoomControl: false,
      scrollWheelZoom: false,
      touchZoom: false,
      doubleClickZoom: false,
      boxZoom: false,
      dragging: !L.Browser.mobile,
      attributionControl: true,
    })

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map)

    L.control.zoom({ position: 'bottomright' }).addTo(map)

    L.marker([lat, lng], { icon: pinIcon(), title: name, alt: label })
      .addTo(map)
      .bindPopup(
        `<div style="min-width:140px;font-family:sans-serif">
          <strong style="font-size:13px">${escapeHtml(name)}</strong>
          <p style="font-size:11px;margin:4px 0 0">${escapeHtml(address)}</p>
        </div>`,
        { offset: [0, -10] },
      )

    mapRef.current = map

    const recalc = () => map.invalidateSize()
    const raf = requestAnimationFrame(recalc)
    const t = window.setTimeout(recalc, 200)
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(recalc) : null
    if (ro && containerRef.current) ro.observe(containerRef.current)

    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(t)
      ro?.disconnect()
      map.remove()
      mapRef.current = null
    }
    // Map is created once for this listing pin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return <div ref={containerRef} className="w-full h-full" role="img" aria-label={label} />
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}
