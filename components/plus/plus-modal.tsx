'use client'

import { useEffect, useId, useState } from 'react'
import { Lock, X } from 'lucide-react'
import { plusPaymentLink } from '@/lib/plus-config'
import { useModalA11y } from '@/lib/use-modal-a11y'
import type { GateModalStep } from '@/lib/plus-gating'

const FEATURES = [
  'All listing filters',
  'Liked spots list',
  'Ramen Passport with badges',
  'No ads',
]

export default function PlusModal({
  open,
  step,
  email,
  purchasesUnavailable,
  onClose,
  onSignup,
  onCheckout,
  onRestore,
}: {
  open: boolean
  step: GateModalStep
  email: string | null
  purchasesUnavailable: boolean
  onClose: () => void
  onSignup: (email: string) => Promise<{ ok: boolean; message?: string }>
  onCheckout: () => void
  onRestore: (email: string) => Promise<{ ok: boolean; message?: string }>
}) {
  const titleId = useId()
  const emailId = useId()
  const restoreId = useId()
  const panelRef = useModalA11y(open, onClose)
  const [draft, setDraft] = useState('')
  const [restoreDraft, setRestoreDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [showRestore, setShowRestore] = useState(false)
  const paymentLink = plusPaymentLink()

  useEffect(() => {
    if (!open) return
    setError('')
    setBusy(false)
    setShowRestore(false)
    setDraft(email ?? '')
    setRestoreDraft(email ?? '')
  }, [open, email, step])

  if (!open) return null

  async function submitSignup(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const result = await onSignup(draft)
    setBusy(false)
    if (!result.ok) setError(result.message || 'Could not create that account.')
  }

  async function submitRestore(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError('')
    const result = await onRestore(restoreDraft)
    setBusy(false)
    if (!result.ok) setError(result.message || 'Could not restore that purchase.')
  }

  return (
    <div className="fixed inset-0 z-[80] flex items-end sm:items-center justify-center p-0 sm:p-4">
      <button type="button" className="absolute inset-0 bg-ink/50" aria-label="Close" onClick={onClose} />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="relative w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl bg-white border border-line/10 shadow-xl p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-brand-ink text-xs font-medium uppercase tracking-widest">Ramen Near You Plus</p>
            <h2 id={titleId} className="mt-1 font-serif text-2xl font-bold text-ink">
              {step === 'signup' ? 'Create a free account' : 'Unlock filters and Plus, $2.99 one time'}
            </h2>
          </div>
          <button type="button" onClick={onClose} className="w-10 h-10 grid place-items-center rounded-full text-ink-soft hover:bg-sunken" aria-label="Close">
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'signup' ? (
          <form className="mt-4" onSubmit={submitSignup}>
            <p className="text-sm text-ink-soft leading-relaxed">
              Enter your email to create a free account. Filters and other Plus features unlock after the one-time purchase.
            </p>
            <label htmlFor={emailId} className="mt-4 block text-sm font-semibold text-ink">Email</label>
            <input
              id={emailId}
              type="email"
              autoComplete="email"
              required
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              className="mt-1 w-full h-12 px-4 rounded-xl border border-line/15 bg-white text-ink outline-none focus:border-ink"
            />
            {error && <p className="mt-2 text-sm text-red-700" role="status">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className="mt-4 w-full h-12 rounded-full bg-ink text-white font-semibold disabled:opacity-60"
            >
              {busy ? 'Creating account...' : 'Create free account'}
            </button>
          </form>
        ) : (
          <div className="mt-4">
            <p className="text-sm text-ink-soft leading-relaxed">
              Unlock Ramen Near You Plus, $2.99 one time
              {email ? ` for ${email}` : ''}.
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-ink">
              {FEATURES.map((item) => (
                <li key={item} className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-brand-ink" aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            {purchasesUnavailable && (
              <p className="mt-3 text-sm text-ink-soft" role="status">Purchases are temporarily unavailable.</p>
            )}
            {paymentLink ? (
              <button
                type="button"
                onClick={onCheckout}
                className="mt-4 w-full h-12 rounded-full bg-brand text-white font-semibold"
              >
                Buy
              </button>
            ) : (
              <p className="mt-3 text-sm text-ink-soft">Checkout is not configured yet.</p>
            )}
          </div>
        )}

        <div className="mt-4 pt-4 border-t border-line/10">
          {!showRestore ? (
            <button type="button" onClick={() => setShowRestore(true)} className="text-sm font-semibold text-brand-ink hover:underline">
              Sign in / Restore purchase
            </button>
          ) : (
            <form onSubmit={submitRestore}>
              <label htmlFor={restoreId} className="block text-sm font-semibold text-ink">Restore with checkout email</label>
              <input
                id={restoreId}
                type="email"
                autoComplete="email"
                required
                value={restoreDraft}
                onChange={(e) => setRestoreDraft(e.target.value)}
                className="mt-1 w-full h-12 px-4 rounded-xl border border-line/15 bg-white text-ink outline-none focus:border-ink"
              />
              {error && step !== 'signup' && <p className="mt-2 text-sm text-red-700" role="status">{error}</p>}
              <button type="submit" disabled={busy} className="mt-3 w-full h-11 rounded-full border border-line/15 font-semibold text-ink">
                {busy ? 'Restoring...' : 'Restore purchase'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  )
}
