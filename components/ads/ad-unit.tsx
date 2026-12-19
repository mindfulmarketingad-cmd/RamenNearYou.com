'use client'

import { useEffect, useRef } from 'react'
import { usePathname } from 'next/navigation'

declare global {
  interface Window {
    adsbygoogle?: unknown[]
  }
}

export const AD_CLIENT = 'ca-pub-9332749804326149'

/** AdSense display units created for this publisher. */
export const AD_SLOTS = {
  square: '6149087205',
  vertical: '4836005533',
} as const

export type AdSlotName = keyof typeof AD_SLOTS
export type AdPlacement = 'content' | 'feed' | 'lead' | 'filter' | 'footer' | 'sidebar' | 'banner'

export function slotForPlacement(placement: AdPlacement): string {
  return placement === 'sidebar' ? AD_SLOTS.vertical : AD_SLOTS.square
}

/**
 * Responsive display unit for ca-pub-9332749804326149.
 * Every unit gets a real slot: Vertical (4836005533) in the desktop
 * sidebar, Square (6149087205) for in-feed, in-article, filter-bar,
 * lead, and footer. Pass `slot` to override the placement default.
 *
 * placement:
 * - content — mid-page / in-article (all viewports)
 * - feed — between listings (extras hidden on small screens)
 * - lead — mobile-only, high in the content, below the H1
 * - filter — directly under a listing filter bar (all viewports)
 * - footer — just above the site footer
 * - sidebar — desktop column only (Vertical unit)
 * - banner — short horizontal unit just above or below a search bar
 *
 * App Router client navigations reuse this component when the next
 * page renders <AdUnit> in the same tree position (for example
 * /find/dallas-tx → /find/houston-tx). Keying the <ins> by pathname
 * remounts a fresh slot so adsbygoogle.push() runs once per page view
 * without pushing an already-filled unit.
 */
export default function AdUnit({
  className = '',
  placement = 'content',
  slot,
}: {
  className?: string
  placement?: AdPlacement
  /** AdSense data-ad-slot. Defaults from placement when omitted. */
  slot?: string
}) {
  const insRef = useRef<HTMLModElement>(null)
  const pathname = usePathname() ?? ''
  const resolvedSlot = slot ?? slotForPlacement(placement)

  useEffect(() => {
    const ins = insRef.current
    if (!ins || ins.getAttribute('data-adsbygoogle-status')) return
    const root = document.documentElement
    if (root.classList.contains('rny-pass') || root.classList.contains('rny-listing-adfree')) {
      return
    }
    const box = ins.closest('.rny-ad') as HTMLElement | null
    const sidebar = ins.closest('.ad-sidebar') as HTMLElement | null
    const isHidden = () => {
      if (box && window.getComputedStyle(box).display === 'none') return true
      if (sidebar && window.getComputedStyle(sidebar).display === 'none') return true
      return false
    }
    // Hidden units (mobile sidebar, extra leads) are never pushed.
    if (isHidden()) return

    const push = () => {
      if (ins.getAttribute('data-adsbygoogle-status') || isHidden()) return
      try {
        ;(window.adsbygoogle = window.adsbygoogle || []).push({})
      } catch {
        // Script not ready, or this <ins> was already filled.
      }
    }

    // Load only as the unit nears the viewport so off-screen slots
    // do not inflate unviewed impressions.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          push()
          io.disconnect()
        }
      },
      { root: null, rootMargin: '320px 0px', threshold: 0 },
    )
    io.observe(box ?? ins)
    return () => io.disconnect()
  }, [pathname, resolvedSlot, placement])

  return (
    <div className={`rny-ad rny-ad-${placement} ${className}`.trim()} aria-label="Advertisement">
      <p className="rny-ad-label">Advertisement</p>
      <ins
        key={`${pathname}:${placement}:${resolvedSlot}`}
        ref={insRef}
        className="adsbygoogle"
        style={{ display: 'block' }}
        data-ad-client={AD_CLIENT}
        data-ad-slot={resolvedSlot}
        data-ad-format={placement === 'banner' ? 'horizontal' : 'auto'}
        data-full-width-responsive={placement === 'banner' ? 'false' : 'true'}
      />
    </div>
  )
}
