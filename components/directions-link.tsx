import type { ReactNode } from 'react'
import { directionsDataAttrs, googleDirectionsUrl, type DirectionsTarget } from '@/lib/directions'

type Props = DirectionsTarget & {
  className?: string
  children: ReactNode
  onClick?: () => void
}

export default function DirectionsLink({
  lat,
  lng,
  address,
  name,
  className,
  children,
  onClick,
}: Props) {
  const href = googleDirectionsUrl({ lat, lng, address, name })
  if (!href) return null
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={onClick}
      {...directionsDataAttrs({ lat, lng, address, name })}
    >
      {children}
    </a>
  )
}
