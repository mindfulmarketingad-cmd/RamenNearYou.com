'use client'

import { Check, Heart, Lock } from 'lucide-react'
import { usePlus } from '@/components/plus/plus-provider'
import { savedSpotFromListing } from '@/lib/plus-spot'

export default function SpotActions({
  name,
  href,
  city,
  stateCode,
  lat,
  lng,
  compact,
}: {
  name: string
  href: string
  city: string
  stateCode: string
  lat?: number | null
  lng?: number | null
  compact?: boolean
}) {
  const { plus, likes, passport, toggleLike, toggleTried } = usePlus()
  const spot = savedSpotFromListing({ name, href, city, stateCode, lat, lng })
  const liked = likes.some((row) => row.key === spot.key)
  const tried = passport.some((row) => row.key === spot.key)
  const size = compact ? 'h-9 px-3 text-xs' : 'h-11 px-4 text-sm'

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        aria-pressed={liked}
        aria-label={liked ? `Remove ${name} from liked spots` : `Like ${name}`}
        onClick={() => toggleLike(spot)}
        className={`${size} inline-flex items-center gap-1.5 rounded-full border font-semibold ${
          liked ? 'bg-ink text-white border-ink' : 'border-line/15 text-ink bg-white'
        }`}
      >
        {!plus && <Lock className="w-3 h-3" aria-hidden="true" />}
        <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} aria-hidden="true" />
        {liked ? 'Liked' : 'Like'}
      </button>
      <button
        type="button"
        aria-pressed={tried}
        aria-label={tried ? `Remove ${name} from passport` : `Mark ${name} as tried`}
        onClick={() => toggleTried(spot)}
        className={`${size} inline-flex items-center gap-1.5 rounded-full border font-semibold ${
          tried ? 'bg-ink text-white border-ink' : 'border-line/15 text-ink bg-white'
        }`}
      >
        {!plus && <Lock className="w-3 h-3" aria-hidden="true" />}
        <Check className="w-4 h-4" aria-hidden="true" />
        {tried ? 'Tried' : 'Tried it'}
      </button>
    </div>
  )
}
