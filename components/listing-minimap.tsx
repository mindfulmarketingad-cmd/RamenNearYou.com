'use client'

import { useEffect, useRef, useState } from 'react'
import dynamic from 'next/dynamic'
import DirectionsLink from '@/components/directions-link'

const ListingMinimapLeaflet = dynamic(() => import('./listing-minimap-leaflet'), {
  ssr: false,
  loading: () => <div className="w-full h-full bg-sunken" aria-hidden="true" />,
})

const MAP_HEIGHT = 220

interface Props {
  name: string
  city: string
  stateCode: string
  address: string
  lat: number | null
  lng: number | null
  embedUrl: string | null
  label: string
  hasCoords: boolean
}

export default function ListingMinimap({
  name,
  address,
  lat,
  lng,
  embedUrl,
  label,
  hasCoords,
}: Props) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    if (!('IntersectionObserver' in window)) {
      setVisible(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          io.disconnect()
        }
      },
      { rootMargin: '240px 0px' },
    )
    io.observe(frame)
    return () => io.disconnect()
  }, [])

  return (
    <section className="mt-5 rounded-2xl border border-line/10 bg-white overflow-hidden" aria-label={label}>
      <div
        ref={frameRef}
        className="relative w-full bg-sunken"
        style={{ height: MAP_HEIGHT }}
      >
        {visible && hasCoords && lat != null && lng != null ? (
          <ListingMinimapLeaflet lat={lat} lng={lng} name={name} address={address} label={label} />
        ) : visible && embedUrl ? (
          <iframe
            src={embedUrl}
            title={label}
            width="100%"
            height={MAP_HEIGHT}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            className="block w-full h-full border-0"
          />
        ) : (
          <div className="w-full h-full bg-sunken" aria-hidden="true" />
        )}
        {embedUrl ? (
          <noscript>
            <iframe
              src={embedUrl}
              title={label}
              width="100%"
              height={MAP_HEIGHT}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              className="block w-full h-full border-0"
            />
          </noscript>
        ) : null}
      </div>
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-t border-line/10 bg-sunken">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink truncate">{name}</p>
          {address ? <p className="text-xs text-ink-soft truncate">{address}</p> : null}
        </div>
        <DirectionsLink
          lat={lat}
          lng={lng}
          address={address}
          name={name}
          className="shrink-0 h-9 px-3 inline-flex items-center rounded-full bg-ink text-white text-sm font-semibold"
        >
          Get directions
        </DirectionsLink>
      </div>
    </section>
  )
}
