'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { writePlusEmail, writePlusToken } from '@/lib/plus-storage'

export default function PlusUnlockClient() {
  const [status, setStatus] = useState('Checking your checkout session...')

  useEffect(() => {
    const sessionId = new URLSearchParams(window.location.search).get('session_id')?.trim()
    if (!sessionId) {
      setStatus('This unlock link is missing a checkout session.')
      return
    }
    fetch(`/api/plus/verify?session_id=${encodeURIComponent(sessionId)}`)
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (res.status === 503) {
          setStatus('Purchases are temporarily unavailable.')
          return
        }
        if (!res.ok || !data.token) {
          setStatus(data.message || 'This checkout session could not be verified.')
          return
        }
        writePlusToken(data.token)
        if (data.email) writePlusEmail(data.email)
        document.documentElement.classList.add('rny-plus')
        setStatus('Plus is unlocked on this device.')
      })
      .catch(() => setStatus('Purchases are temporarily unavailable.'))
  }, [])

  return (
    <div className="mt-4">
      <p className="text-ink-soft" role="status">{status}</p>
      <p className="mt-6 flex flex-wrap gap-3 text-sm">
        <Link href="/plus/my-list" className="font-semibold text-brand-ink hover:underline">My List</Link>
        <Link href="/plus/passport" className="font-semibold text-brand-ink hover:underline">Ramen Passport</Link>
        <Link href="/nearme" className="font-semibold text-brand-ink hover:underline">Find ramen</Link>
      </p>
    </div>
  )
}
