'use client'

import { useEffect, useState } from 'react'
import { isOpenNow, getOpenStatus, type OpenStatus } from '@/lib/hours'

// Client-side open/closed indicator. The listing page is statically cached
// (ISR), so a server-computed "Open now" could be up to an hour stale —
// computing it in the browser keeps it accurate to the minute. Renders
// nothing until mounted so the static HTML never carries a wrong state.
export default function OpenNowBadge({
  hours,
  variant,
}: {
  hours: Record<string, string[]> | null | undefined
  variant: 'inline' | 'pill' | 'chip'
}) {
  const [open, setOpen] = useState<boolean | null>(null)
  const [status, setStatus] = useState<OpenStatus | null>(null)

  useEffect(() => {
    const compute = () => { setOpen(isOpenNow(hours ?? null) === true); setStatus(getOpenStatus(hours ?? null)) }
    compute()
    const t = setInterval(compute, 60_000)
    return () => clearInterval(t)
  }, [hours])

  if (open == null) return null

  // Golf-site style status chip: "● Open until 11 PM" / "● Closed".
  if (variant === 'chip') {
    if (!status) return null
    const isOpen = status.status !== 'closed'
    const label = status.status === 'closed' ? 'Closed now'
      : status.status === 'closing-soon' ? `Closes soon · ${status.closesAt}`
      : status.closesAt === 'midnight' ? 'Open now' : `Open until ${status.closesAt}`
    return (
      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-[13px] font-semibold ${isOpen ? 'border-emerald-600/25 bg-emerald-50 text-emerald-800 dark:bg-emerald-500/10 dark:text-emerald-300' : 'border-red-600/20 bg-red-50 text-red-700 dark:bg-red-500/10 dark:text-red-300'}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${isOpen ? 'bg-emerald-600' : 'bg-red-600'}`} aria-hidden="true" />
        {label}
      </span>
    )
  }

  if (variant === 'pill') {
    return (
      <span className={`ml-auto text-xs font-semibold px-2 py-0.5 rounded-full ${open ? 'text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-500/10' : 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-500/10'}`}>
        {open ? 'Open' : 'Closed'}
      </span>
    )
  }
  return (
    <span className={`font-semibold ${open ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-500'}`}>
      · {open ? 'Open now' : 'Closed'}
    </span>
  )
}
