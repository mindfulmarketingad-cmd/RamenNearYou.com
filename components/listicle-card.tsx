'use client'

import Link from 'next/link'
import { MapPin, Phone, Globe, Navigation } from 'lucide-react'
import DirectionsLink from '@/components/directions-link'
import RestaurantImage from '@/components/restaurant-image'
import { trackEvent } from '@/lib/analytics-client'

// The single row used by every ranked feed on the site — the /find listicles
// and the homepage "near you" feed.
//
// Uniformity is the whole point of this component: every row is the same
// height with the same slots in the same places, whether or not a given
// listing has a phone number, hours, tags or a distance. Optional fields
// collapse to empty space inside a fixed slot rather than resizing the row,
// so a long scroll reads as one clean column instead of a ragged stack.
// If you add a field here, give it a reserved slot — don't let it push the
// row taller.

export type ListicleCardTag = { label: string; href?: string }

export interface ListicleCardData {
  key: string
  href: string
  photo?: string | null
  name: string
  rating?: number | null
  reviewCount?: number
  reviewHref?: string | null
  locationLabel?: string | null
  cityHref?: string | null
  stateHref?: string | null
  address?: string | null
  directionsUrl?: string | null
  lat?: number | null
  lng?: number | null
  phone?: string | null
  website?: string | null
  hoursLabel?: string | null
  hoursOpen?: boolean | null
  description: string
  tags?: ListicleCardTag[]
  claimHref?: string | null
  isClaimed?: boolean
  featured?: boolean
}

export function StarRating({ rating }: { rating: number | null | undefined }) {
  if (rating == null) return null
  const pct = Math.max(0, Math.min(100, (rating / 5) * 100))
  return (
    <span
      className="relative inline-block leading-none text-[13px] tracking-[0.05em] select-none"
      aria-hidden="true"
    >
      <span className="text-ink/15">★★★★★</span>
      <span
        className="absolute left-0 top-0 overflow-hidden text-amber-400 whitespace-nowrap"
        style={{ width: `${pct}%` }}
      >
        ★★★★★
      </span>
    </span>
  )
}

function LocationLabel({ label, cityHref, stateHref }: { label: string; cityHref?: string | null; stateHref?: string | null }) {
  const commaIdx = label.lastIndexOf(', ')
  if (commaIdx === -1) return <>{label}</>
  const city = label.slice(0, commaIdx)
  const state = label.slice(commaIdx + 2)
  return (
    <span className="truncate">
      {cityHref ? <Link href={cityHref} className="hover:text-brand-ink hover:underline">{city}</Link> : city}
      {', '}
      {stateHref ? <Link href={stateHref} className="hover:text-brand-ink hover:underline">{state}</Link> : state}
    </span>
  )
}

interface Props {
  item: ListicleCardData
  /** 1-based position shown in the rank badge. */
  rank: number
  /** e.g. "2.4 mi" — shown beside the status. */
  distanceLabel?: string | null
  /** Singular noun for the claim prompt ("restaurant", "spot"). */
  noun?: string
  /** Highlighted because its map pin is active. */
  active?: boolean
  /** Hovering a card lights its pin on the side map. */
  onHover?: (key: string | null) => void
  /** Shows a "Show on map" button that lights this card's pin. */
  onShowOnMap?: () => void
}

// Golf-listicle card: #rank, status, rating, name, address, tags, then a row
// of actions (full details, show on map, directions).
export default function ListicleCard({ item: it, rank, distanceLabel, noun = 'restaurant', active = false, onHover, onShowOnMap }: Props) {
  const track = (event: string) =>
    trackEvent(event, { listingSlug: it.key, listingName: it.name, city: it.locationLabel ?? undefined })

  return (
    <article
      id={`li-${it.key}`}
      onMouseEnter={onHover ? () => onHover(it.key) : undefined}
      className={`group relative bg-surface border rounded-2xl transition-all scroll-mt-28 ${
        active ? 'border-brand shadow-[0_2px_14px_rgba(181,127,80,0.18)]' : 'border-line/10 hover:border-brand/45 hover:shadow-[0_2px_12px_rgba(30,32,38,0.06)]'
      }`}
    >
      <div className="flex items-start gap-3 sm:gap-4 p-3.5 sm:p-5">
        <Link href={it.href} className="relative shrink-0 w-[76px] h-[76px] sm:w-[112px] sm:h-[112px] rounded-xl overflow-hidden bg-sunken" tabIndex={-1} aria-hidden="true">
          <RestaurantImage src={it.photo} alt={it.name} fill className="object-cover" sizes="112px" />
        </Link>

        <div className="min-w-0 flex-1">
          {/* Rank + status pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="font-serif text-lg sm:text-xl font-bold text-brand-ink leading-none tabular-nums mr-0.5">#{rank}</span>
            {it.featured && (
              <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-500/15 border border-amber-300 dark:border-amber-500/40 text-amber-700 dark:text-amber-300 text-[10px] font-bold uppercase tracking-wide">
                Featured · Sponsored
              </span>
            )}
            {it.isClaimed && (
              <span className="px-2 py-0.5 rounded-full bg-sky-50 dark:bg-sky-500/10 border border-sky-200 dark:border-sky-500/30 text-sky-700 dark:text-sky-300 text-[10px] font-bold uppercase tracking-wide">
                Verified
              </span>
            )}
            {it.hoursOpen != null && it.hoursLabel ? (
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
                it.hoursOpen
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/10 dark:text-emerald-300'
                  : 'border-red-200 bg-red-50 text-red-700 dark:border-red-500/30 dark:bg-red-500/10 dark:text-red-300'
              }`}>
                <span className={`w-1.5 h-1.5 rounded-full ${it.hoursOpen ? 'bg-emerald-500' : 'bg-red-500'}`} />
                {it.hoursLabel}
              </span>
            ) : null}
            {distanceLabel && <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 tabular-nums">{distanceLabel}</span>}
          </div>

          <h3 className="font-serif font-bold text-[17px] sm:text-xl text-ink leading-snug mt-1.5">
            <Link href={it.href} className="hover:text-brand-ink transition-colors">
              {it.name}
            </Link>
          </h3>

          {/* Rating + location */}
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-1">
            {it.rating != null ? (
              it.reviewHref ? (
                <Link href={it.reviewHref} className="flex items-center gap-1.5 shrink-0 group/rating" onClick={() => track('review_click')}>
                  <span className="text-sm font-semibold text-ink tabular-nums">{it.rating.toFixed(1)}</span>
                  <StarRating rating={it.rating} />
                  {!!it.reviewCount && (
                    <span className="text-xs text-ink-soft group-hover/rating:text-brand-ink group-hover/rating:underline tabular-nums">
                      ({it.reviewCount.toLocaleString()})
                    </span>
                  )}
                </Link>
              ) : (
                <span className="flex items-center gap-1.5 shrink-0">
                  <span className="text-sm font-semibold text-ink tabular-nums">{it.rating.toFixed(1)}</span>
                  <StarRating rating={it.rating} />
                  {!!it.reviewCount && <span className="text-xs text-ink-soft tabular-nums">({it.reviewCount.toLocaleString()})</span>}
                </span>
              )
            ) : (
              <span className="text-xs text-ink-faint">Not yet rated</span>
            )}
            {it.locationLabel && (
              <span className="flex items-center gap-1 text-xs text-ink-soft min-w-0">
                <span className="text-ink/20">·</span>
                <LocationLabel label={it.locationLabel} cityHref={it.cityHref} stateHref={it.stateHref} />
              </span>
            )}
          </div>

          {it.address && (
            <p className="flex items-start gap-1 text-xs text-ink-soft mt-1.5">
              <MapPin className="w-3.5 h-3.5 shrink-0 mt-px" />
              <span className="truncate">{it.address}</span>
            </p>
          )}

          <p className="text-[13px] text-ink-mid mt-1.5 leading-snug line-clamp-2">
            {it.description}
          </p>

          {(it.tags?.length || (it.claimHref && !it.isClaimed)) ? (
            <div className="flex flex-wrap gap-1.5 mt-2.5 max-h-[52px] overflow-hidden">
              {(it.tags ?? []).map((t) =>
                t.href ? (
                  <Link
                    key={t.label}
                    href={t.href}
                    className="px-2 py-0.5 rounded-full bg-sunken border border-line/8 text-[11px] font-medium text-ink-soft whitespace-nowrap hover:border-brand/50 hover:text-brand-ink transition-colors"
                  >
                    {t.label}
                  </Link>
                ) : (
                  <span key={t.label} className="px-2 py-0.5 rounded-full bg-sunken border border-line/8 text-[11px] font-medium text-ink-soft whitespace-nowrap">
                    {t.label}
                  </span>
                )
              )}
              {it.claimHref && !it.isClaimed && (
                <Link
                  href={it.claimHref}
                  className="px-2 py-0.5 rounded-full border border-brand/40 bg-brand/8 text-[11px] font-semibold text-brand-ink whitespace-nowrap hover:bg-brand/15 transition-colors"
                >
                  Own this {noun}? Claim it
                </Link>
              )}
            </div>
          ) : null}

          {/* Actions */}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <Link
              href={it.href}
              className="inline-flex items-center px-3.5 py-1.5 rounded-full bg-brand text-white text-xs font-bold hover:bg-brand-hi transition-colors"
            >
              Hours &amp; Full Details →
            </Link>
            {onShowOnMap && (
              <button
                type="button"
                onClick={onShowOnMap}
                className="hidden lg:inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-line/12 text-xs font-semibold text-ink-soft hover:border-brand/50 hover:text-brand-ink transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" />Show on map
              </button>
            )}
            {(it.directionsUrl || it.lat != null || it.address) && (
              <DirectionsLink
                lat={it.lat}
                lng={it.lng}
                address={it.address}
                name={it.name}
                onClick={() => track('directions_click')}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-line/12 text-xs font-semibold text-ink-soft hover:border-brand/50 hover:text-brand-ink transition-colors"
              >
                <Navigation className="w-3.5 h-3.5" />Directions
              </DirectionsLink>
            )}
            {it.phone && (
              <a href={`tel:${it.phone}`} onClick={() => track('call_click')} className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-line/12 text-xs font-semibold text-ink-soft hover:border-brand/50 hover:text-brand-ink transition-colors">
                <Phone className="w-3.5 h-3.5" /><span className="hidden sm:inline">{it.phone}</span><span className="sm:hidden">Call</span>
              </a>
            )}
            {it.website && (
              <a href={it.website} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-full border border-line/12 text-xs font-semibold text-ink-soft hover:border-brand/50 hover:text-brand-ink transition-colors">
                <Globe className="w-3.5 h-3.5" />Website
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}
