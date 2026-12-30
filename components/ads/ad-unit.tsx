'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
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
  if (root.classList.contains('rny-pass') || root.classList.contains('rny-listing-adfree') || root.classList.contains('rny-plus')) {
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

function slotAlreadyFilled(ins: HTMLElement): boolean {
  return ins.dataset.adsbygoogleStatus === 'done' || Boolean(ins.getAttribute('data-adsbygoogle-status'))
}

function slotHasWidth(ins: HTMLElement, box: HTMLElement): boolean {
  return ins.offsetWidth > 0 && box.offsetWidth > 0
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
 * The <ins> is rendered in the static HTML so crawlers and first paint
 * already contain data-ad-slot. After mount, hidden units unmount their
 * <ins> so they cannot intercept a later push() meant for a visible slot.
 *
 * App Router client navigations reuse this component when the next
 * page renders <AdUnit> in the same tree position (for example
 * /blog → /blog/[slug]). Keying the <ins> by pathname remounts a fresh
 * slot so adsbygoogle.push() runs once per page view without pushing an
 * already-filled unit.
 *
 * The finder results page is `/nearme`. Pass `slotKey` so a results-view
 * mount gets a fresh <ins>, while filter keystrokes keep the same key
 * and do not refresh the ad.
 *
 * adsbygoogle.push({}) runs only once per mounted <ins>, and only after
 * the container is near the viewport with a non-zero width. That avoids
 * "No slot size for availableWidth=0" and duplicate-push errors.
 */
export default function AdUnit({
  className = '',
  placement = 'content',
  slot,
  slotKey,
}: {
  className?: string
  placement?: AdPlacement
  /** AdSense data-ad-slot. Defaults from placement when omitted. */
  slot?: string
  /** Extra remount key for client-only view changes that keep the same path. */
  slotKey?: string
}) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const insRef = useRef<HTMLModElement>(null)
  const pushedIns = useRef<HTMLModElement | null>(null)
  const pathname = usePathname() ?? ''
  const resolvedSlot = slot ?? slotForPlacement(placement)
  const insKey = `${pathname}:${slotKey ?? placement}:${resolvedSlot}`
  // Start active so the static HTML includes <ins class="adsbygoogle">.
  // Hidden units drop the <ins> in useLayoutEffect before any push().
  const [slotActive, setSlotActive] = useState(true)

  useLayoutEffect(() => {
    const box = wrapRef.current
    if (!box) return
    const update = () => setSlotActive(!unitIsHidden(box))
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [pathname, placement, slotKey])

  useEffect(() => {
    pushedIns.current = null
  }, [insKey])

  useEffect(() => {
    if (!slotActive) return
    const ins = insRef.current
    const box = wrapRef.current
    if (!ins || !box) return

    let cancelled = false
    let raf = 0
    let tries = 0

    const canPush = () => {
      const el = insRef.current
      const wrap = wrapRef.current
      if (!el || !wrap) return false
      if (unitIsHidden(wrap)) return false
      if (!slotHasWidth(el, wrap)) return false
      if (slotAlreadyFilled(el)) return false
      if (pushedIns.current === el) return false
      return true
    }

    const push = () => {
      if (cancelled) return
      const el = insRef.current
      if (!el || !canPush()) return
      pushedIns.current = el
      try {
        ;(window.adsbygoogle = window.adsbygoogle || []).push({})
      } catch {
        // Script not ready, or this <ins> was already filled.
        if (pushedIns.current === el) pushedIns.current = null
      }
    }

    const attempt = () => {
      if (cancelled) return
      if (canPush()) {
        push()
        io.disconnect()
        ro.disconnect()
        return
      }
      if (insRef.current && (slotAlreadyFilled(insRef.current) || pushedIns.current === insRef.current)) {
        io.disconnect()
        ro.disconnect()
        return
      }
      tries += 1
      // Width can still be 0 on the first frames after the results list
      // mounts. Retry a short burst, then wait for resize / intersection.
      if (tries < 45) raf = requestAnimationFrame(attempt)
    }

    const schedule = () => {
      if (cancelled) return
      tries = 0
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(attempt)
    }

    // Load only as the unit nears the viewport so off-screen slots
    // do not inflate unviewed impressions.
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting || e.intersectionRatio > 0)) {
          schedule()
        }
      },
      { root: null, rootMargin: '320px 0px', threshold: 0 },
    )
    io.observe(box)

    const ro = new ResizeObserver(() => {
      if (pushedIns.current !== insRef.current) schedule()
    })
    ro.observe(box)

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
    }
  }, [slotActive, pathname, resolvedSlot, placement, slotKey, insKey])

  return (
    <div
      ref={wrapRef}
      className={`rny-ad rny-ad-${placement} ${className}`.trim()}
      aria-label="Advertisement"
    >
      <p className="rny-ad-label">Advertisement</p>
      {slotActive && (
        <ins
          key={insKey}
          ref={insRef}
          className="adsbygoogle"
          style={{ display: 'block' }}
          data-ad-client={AD_CLIENT}
          data-ad-slot={resolvedSlot}
          data-ad-format="auto"
          data-full-width-responsive="true"
        />
      )}
    </div>
  )
}

export { AdUnit as AdSlot }
