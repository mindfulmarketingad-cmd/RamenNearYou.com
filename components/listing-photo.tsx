'use client'

import { useEffect, useRef, useState } from 'react'

export default function ListingPhoto({ src, alt }: { src: string; alt: string }) {
  const imgRef = useRef<HTMLImageElement>(null)
  const [ok, setOk] = useState(true)

  useEffect(() => {
    const img = imgRef.current
    if (img && img.complete && img.naturalWidth === 0) setOk(false)
  }, [src])

  if (!ok) return null
  return (
    <figure className="mt-6">
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        width={800}
        height={500}
        className="w-full h-56 sm:h-80 object-cover rounded-2xl bg-sunken"
        referrerPolicy="no-referrer"
        onError={() => setOk(false)}
      />
    </figure>
  )
}
