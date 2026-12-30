'use client'

import { useId, useState } from 'react'
import { usePlus } from '@/components/plus/plus-provider'

export default function PlusRestoreForm() {
  const id = useId()
  const { restorePurchase, purchasesUnavailable } = usePlus()
  const [email, setEmail] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMessage('')
    const result = await restorePurchase(email)
    setBusy(false)
    setMessage(result.ok ? 'Plus is restored on this device.' : result.message || 'Could not restore that purchase.')
  }

  return (
    <form className="mt-4 max-w-md" onSubmit={onSubmit}>
      <label htmlFor={id} className="block text-sm font-semibold text-ink">Checkout email</label>
      <input
        id={id}
        type="email"
        autoComplete="email"
        required
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        className="mt-1 w-full h-12 px-4 rounded-xl border border-line/15 bg-white text-ink outline-none focus:border-ink"
      />
      {purchasesUnavailable && (
        <p className="mt-2 text-sm text-ink-soft">Purchases are temporarily unavailable.</p>
      )}
      {message && <p className="mt-2 text-sm text-ink-soft" role="status">{message}</p>}
      <button type="submit" disabled={busy} className="mt-3 h-11 px-5 rounded-full bg-ink text-white font-semibold disabled:opacity-60">
        {busy ? 'Restoring...' : 'Restore purchase'}
      </button>
    </form>
  )
}
