'use client'

import { useState } from 'react'
import { Share2 } from 'lucide-react'
import type { FinderPlace } from '@/lib/finder-index'
import { copyText, googleMapsUrl, shareSpotText } from '@/lib/finder-spot'

export default function FinderShareButton({
  place,
  className,
}: {
  place: FinderPlace
  className?: string
}) {
  const [copied, setCopied] = useState(false)

  async function share() {
    const text = shareSpotText(place)
    const url = googleMapsUrl(place)
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: place.n, text, url })
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return
      }
    }
    const ok = await copyText(text)
    if (!ok) return
    setCopied(true)
    window.setTimeout(() => setCopied(false), 1800)
  }

  return (
    <button
      type="button"
      onClick={() => void share()}
      className={className ?? 'h-11 px-4 inline-flex items-center gap-2 rounded-full border border-line/15 text-sm font-semibold text-ink'}
    >
      <Share2 className="w-4 h-4" aria-hidden="true" />
      {copied ? 'Copied!' : 'Share'}
    </button>
  )
}
