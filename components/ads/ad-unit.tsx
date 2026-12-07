'use client'

import { useEffect, useRef } from 'react'

declare global {
  interface Window {
    adsbygoogle?: unknown[]
  }
}

const AD_CLIENT = 'ca-pub-9332749804326149'

export type AdPlacement = 'content' | 'feed' | 'lead' | 'filter' | 'footer' | 'sidebar'

/**
 * Responsive display unit for ca-pub-9332749804326149.
 * No data-ad-slot: Auto ads fills these in-page units. Add a slot ID later
 * if a specific ad unit is created in the AdSense dashboard.
 *
 * placement:
 * - content — mid-page / in-article (all viewports)
 * - feed — between listings (extras hidden on small screens)
 * - lead — mobile-only, high in the content, below the H1
 * - filter — directly under a listing filter bar (all viewports)
 * - footer — just above the site footer
 * - sidebar — desktop column only
 */
export default function AdUnit({
  className = '',
  placement = 'content',
}: {
  className?: string
  placement?: AdPlacement
}) {
  const insRef = useRef<HTMLModElement>(null)

  useEffect(() => {
    const ins = insRef.current
    if (!ins || ins.getAttribute('data-adsbygoogle-status')) return
    const root = document.documentElement
    if (root.classList.contains('rny-pass') || root.classList.contains('rny-listing-adfree')) {
      return
    }
    const box = ins.closest('.rny-ad') as HTMLElement | null
    if (box && window.getComputedStyle(box).display === 'none') return
    const sidebar = ins.closest('.ad-sidebar') as HTMLElement | null
    if (sidebar && window.getComputedStyle(sidebar).display === 'none') return
    try {
      ;(window.adsbygoogle = window.adsbygoogle || []).push({})
    } catch {
      // Script not ready, or this <ins> was already filled.
    }
  }, [])

  return (
    <div className={`rny-ad rny-ad-${placement} ${className}`.trim()} aria-label="Advertisement">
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
