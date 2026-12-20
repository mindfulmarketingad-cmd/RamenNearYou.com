'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { BadgeCheck } from 'lucide-react'
import { loadPlacements, type LivePlacement } from '@/lib/live-placements'

export default function RecentlyClaimed() {
  const [entries, setEntries] = useState<LivePlacement[] | null>(null)

  useEffect(() => {
    let cancelled = false
    loadPlacements()
      .then(feed => {
        if (cancelled) return
        const live = feed.live.filter(row => row.claim && row.path && !feed.lapsed.has(row.slug)).slice(0, 6)
        setEntries(live)
      })
      .catch(() => { if (!cancelled) setEntries([]) })
    return () => { cancelled = true }
  }, [])

  if (!entries || entries.length === 0) return null

  return (
    <div className="mt-6 bg-surface rounded-2xl border border-line/8 p-6 sm:p-8">
      <h2 className="font-serif text-xl font-bold text-ink mb-1">Verified listings</h2>
      <p className="text-ink-soft text-xs mb-4">Restaurants whose owners have claimed and verified their listing.</p>
      <ul className="space-y-3">
        {entries.map((e) => (
          <li key={e.slug} className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-emerald-500/10 flex items-center justify-center shrink-0">
              <BadgeCheck className="w-4 h-4 text-emerald-500" />
            </div>
            <div className="min-w-0 flex-1">
              {e.path ? (
                <Link href={e.path} className="text-sm font-semibold text-ink truncate hover:underline block">{e.name || e.slug}</Link>
              ) : (
                <p className="text-sm font-semibold text-ink truncate">{e.name || e.slug}</p>
              )}
              <p className="text-xs text-ink-soft">{[e.city, e.state_code].filter(Boolean).join(', ')}</p>
            </div>
            <span className="text-xs text-ink-soft/70 shrink-0">Verified</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
