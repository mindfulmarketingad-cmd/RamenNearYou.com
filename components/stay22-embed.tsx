'use client'

import { useEffect, useRef, useState } from 'react'
import { STAY22_EMBED_HEIGHT } from '@/lib/stay22'

interface Props {
  src: string
  title: string
}

export default function Stay22Embed({ src, title }: Props) {
  const frameRef = useRef<HTMLDivElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const frame = frameRef.current
    if (!frame) return
    if (!('IntersectionObserver' in window)) {
      setVisible(true)
      return
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          io.disconnect()
        }
      },
      { rootMargin: '240px 0px' },
    )
    io.observe(frame)
    return () => io.disconnect()
  }, [])

  return (
    <div
      ref={frameRef}
      className="relative w-full overflow-hidden rounded-2xl border border-line/10 bg-sunken h-[360px] sm:h-[420px]"
    >
      {visible ? (
        <iframe
          src={src}
          title={title}
          width="100%"
          height={STAY22_EMBED_HEIGHT}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="block w-full h-full border-0"
        />
      ) : (
        <div className="w-full h-full bg-sunken" aria-hidden="true" />
      )}
      <noscript>
        <iframe
          src={src}
          title={title}
          width="100%"
          height={STAY22_EMBED_HEIGHT}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="block w-full h-full border-0"
        />
      </noscript>
    </div>
  )
}
