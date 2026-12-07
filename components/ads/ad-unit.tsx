'use client'

import { useEffect, useRef } from 'react'

declare global {
  interface Window {
    adsbygoogle?: unknown[]
  }
}

const AD_CLIENT = 'ca-pub-9332749804326149'

/**
 * Responsive display unit for ca-pub-9332749804326149.
 * No data-ad-slot: Auto ads fills these in-page units. Add a slot ID later
 * if a specific ad unit is created in the AdSense dashboard.
 */
export default function AdUnit({ className = '' }: { className?: string }) {
  const insRef = useRef<HTMLModElement>(null)

  useEffect(() => {
    const ins = insRef.current
    if (!ins || ins.getAttribute('data-adsbygoogle-status')) return
    const root = document.documentElement
    if (root.classList.contains('rny-pass') || root.classList.contains('rny-listing-adfree')) {
      return
    }
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    } catch {
      // Script not ready, or this <ins> was already filled.
    }
  }, [])

  return (
    <div className={`rny-ad ${className}`.trim()} aria-label="Advertisement">
      <p className="rny-ad-label">Advertisement</p>
      <ins
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={AD_CLIENT}
        data-ad-format="auto"
        data-full-width-responsive="true"
      />
    </div>
  )
}

/** Place an in-feed ad after every `every` items, capped at `maxAds`.
 *  Never after the last item (avoids sitting on a "Show more" or CTA).
 *  On short lists, place a single ad after the 3rd item when there is a 4th. */
export function shouldPlaceListAd(indexZero: number, total: number, every = 8, maxAds = 2) {
  const n = indexZero + 1
  if (n >= total) return false
  if (total < every) return n === 3 && total > 3
  return n % every === 0 && n / every <= maxAds
}
