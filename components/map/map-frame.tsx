'use client'

import dynamic from 'next/dynamic'
import type { MapPin } from '@/lib/map-pages'
import type { HubMarker } from './leaflet-canvas'

const LeafletCanvas = dynamic(() => import('./leaflet-canvas'), {
  ssr: false,
  loading: () => <div className="h-full w-full bg-sunken" aria-hidden="true" />,
})

export default function MapFrame({
  pins,
  hubMarkers,
  cluster,
  ariaLabel,
}: {
  pins?: MapPin[]
  hubMarkers?: HubMarker[]
  cluster?: boolean
  ariaLabel: string
}) {
  return (
    <div className="relative h-[420px] sm:h-[480px] w-full overflow-hidden rounded-2xl border border-line/10 bg-sunken">
      <LeafletCanvas pins={pins} hubMarkers={hubMarkers} cluster={cluster} ariaLabel={ariaLabel} />
    </div>
  )
}
