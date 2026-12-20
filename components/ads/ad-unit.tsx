'use client'

import { useEffect, useRef, useState } from 'react'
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

function unitIsHidden(box: HTMLElement): boolean {
  const root = document.documentElement
  if (root.classList.contains('rny-pass') || root.classList.contains('rny-listing-adfree')) {
    return true
  }
  if (window.getComputedStyle(box).display === 'none') return true
  const sidebar = box.closest('.ad-sidebar') as HTMLElement | null
  if (sidebar && window.getComputedStyle(sidebar).display === 'none') return true
  // Hidden ancestors (mobile sidebar, desktop-only leads, stacked mobile
  // units) still leave an unfilled <ins> in the document. adsbygoogle.push()
  // fills the next unfilled slot in DOM order, so those leftovers steal the
  // request meant for a later visible unit such as the footer.
  if (box.offsetParent === null && window.getComputedStyle(box).position !== 'fixed') {
    return true
  }
  return false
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
 *
 * Hidden units unmount their <ins> so they cannot intercept a later
 * push() meant for a visible slot.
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
  const wrapRef = useRef<HTMLDivElement>(null)
  const insRef = useRef<HTMLModElement>(null)
  const pathname = usePathname() ?? ''
  const resolvedSlot = slot ?? slotForPlacement(placement)
  // Start inactive so the first client paint does not leave hidden <ins>
  // nodes in the document for adsbygoogle.push() to consume.
  const [slotActive, setSlotActive] = useState(false)

  useEffect(() => {
    const box = wrapRef.current
    if (!box) return
    const update = () => setSlotActive(!unitIsHidden(box))
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [pathname, placement])

  useEffect(() => {
    if (!slotActive) return
    const ins = insRef.current
    if (!ins || ins.getAttribute('data-adsbygoogle-status')) return
    const box = wrapRef.current
    if (!box || unitIsHidden(box)) return

    const push = () => {
      if (!insRef.current || insRef.current.getAttribute('data-adsbygoogle-status')) return
      if (unitIsHidden(box)) return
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
    io.observe(box)
    return () => io.disconnect()
  }, [slotActive, pathname, resolvedSlot, placement])

  return (
    <div
      ref={wrapRef}
      className={`rny-ad rny-ad-${placement} ${className}`.trim()}
      aria-label="Advertisement"
    >
      <p className="rny-ad-label">Advertisement</p>
      {slotActive && (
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
      )}
    </div>
  )
}
