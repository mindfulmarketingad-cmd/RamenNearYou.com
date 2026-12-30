'use client'

import { usePlus } from '@/components/plus/plus-provider'

export default function PlusCtaButton({
  className = '',
  label = 'Get Plus for $2.99',
}: {
  className?: string
  label?: string
}) {
  const { plus, openGate } = usePlus()
  if (plus) {
    return (
      <a href="/plus/my-list" className={className}>
        Open Plus
      </a>
    )
  }
  return (
    <button type="button" onClick={openGate} className={className}>
      {label}
    </button>
  )
}
