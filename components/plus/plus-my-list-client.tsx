'use client'

import { useState } from 'react'
import Link from 'next/link'
import { usePlus } from '@/components/plus/plus-provider'
import PlusCtaButton from '@/components/plus/plus-cta-button'

export default function PlusMyListClient() {
  const { plus, likes, copyBackup, restoreBackup } = usePlus()
  const [backupText, setBackupText] = useState('')
  const [message, setMessage] = useState('')

  if (!plus) {
    return (
      <div className="mt-4">
        <p className="text-ink-soft">Liked spots are part of Ramen Near You Plus.</p>
        <PlusCtaButton className="mt-4 inline-flex h-12 px-6 items-center justify-center rounded-full bg-brand text-white font-semibold" />
      </div>
    )
  }

  return (
    <div className="mt-4">
      {likes.length === 0 ? (
        <p className="text-ink-soft">No liked spots yet. Tap Like on a listing card or listing page.</p>
      ) : (
        <ul className="space-y-2">
          {likes.map((spot) => (
            <li key={spot.key} className="rounded-xl border border-line/10 bg-white px-4 py-3">
              <Link href={spot.href} className="font-semibold text-ink hover:text-brand-ink hover:underline">
                {spot.name}
              </Link>
              <p className="text-sm text-ink-soft">{spot.city}, {spot.stateCode}</p>
            </li>
          ))}
        </ul>
      )}

      <section className="mt-8 rounded-2xl border border-line/10 bg-sunken p-4">
        <h2 className="font-serif text-xl font-bold text-ink">Backup</h2>
        <p className="mt-1 text-sm text-ink-soft">Copy a backup of likes and passport check-ins, or paste one to restore.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button
            type="button"
            className="h-11 px-4 rounded-full bg-ink text-white text-sm font-semibold"
            onClick={async () => {
              const raw = await copyBackup()
              setBackupText(raw)
              setMessage('Backup copied.')
            }}
          >
            Copy backup
          </button>
        </div>
        <label htmlFor="plus-backup" className="mt-4 block text-sm font-semibold text-ink">Restore backup</label>
        <textarea
          id="plus-backup"
          value={backupText}
          onChange={(e) => setBackupText(e.target.value)}
          rows={6}
          className="mt-1 w-full rounded-xl border border-line/15 bg-white p-3 text-sm text-ink"
        />
        <button
          type="button"
          className="mt-2 h-11 px-4 rounded-full border border-line/15 bg-white text-sm font-semibold text-ink"
          onClick={() => {
            const ok = restoreBackup(backupText)
            setMessage(ok ? 'Backup restored.' : 'That backup could not be read.')
          }}
        >
          Restore backup
        </button>
        {message && <p className="mt-2 text-sm text-ink-soft" role="status">{message}</p>}
      </section>
    </div>
  )
}
