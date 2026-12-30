'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import PlusModal from '@/components/plus/plus-modal'
import { plusCheckoutUrl } from '@/lib/plus-config'
import { gateModalStep, isPlusUnlocked, type PlusAccount } from '@/lib/plus-gating'
import {
  applyBackup,
  buildBackup,
  parseBackup,
  readLikes,
  readPassport,
  readPlusEmail,
  readPlusToken,
  toggleSaved,
  writeLikes,
  writePassport,
  writePlusEmail,
  writePlusToken,
  type PlusBackup,
  type SavedSpot,
} from '@/lib/plus-storage'

type PlusContextValue = {
  ready: boolean
  email: string | null
  plus: boolean
  likes: SavedSpot[]
  passport: SavedSpot[]
  purchasesUnavailable: boolean
  openGate: () => void
  requirePlus: () => boolean
  signup: (email: string) => Promise<{ ok: boolean; message?: string }>
  startCheckout: () => void
  restorePurchase: (email: string) => Promise<{ ok: boolean; message?: string }>
  toggleLike: (spot: SavedSpot) => void
  toggleTried: (spot: SavedSpot) => void
  copyBackup: () => Promise<string>
  restoreBackup: (raw: string) => boolean
}

const PlusContext = createContext<PlusContextValue | null>(null)

function applyPlusClass(plus: boolean) {
  if (typeof document === 'undefined') return
  document.documentElement.classList.toggle('rny-plus', plus)
}

export function PlusProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false)
  const [email, setEmail] = useState<string | null>(null)
  const [plus, setPlus] = useState(false)
  const [likes, setLikes] = useState<SavedSpot[]>([])
  const [passport, setPassport] = useState<SavedSpot[]>([])
  const [modalOpen, setModalOpen] = useState(false)
  const [purchasesUnavailable, setPurchasesUnavailable] = useState(false)

  useEffect(() => {
    const token = readPlusToken()
    const storedEmail = readPlusEmail()
    setEmail(storedEmail)
    setLikes(readLikes())
    setPassport(readPassport())
    if (token) {
      setPlus(true)
      applyPlusClass(true)
      fetch('/api/plus/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      })
        .then(async (res) => {
          if (res.status === 503) {
            setPurchasesUnavailable(true)
            return
          }
          if (res.status === 401) {
            writePlusToken(null)
            setPlus(false)
            applyPlusClass(false)
            return
          }
          if (!res.ok) return
          const data = await res.json().catch(() => null)
          if (data?.email) {
            writePlusEmail(data.email)
            setEmail(data.email)
          }
        })
        .catch(() => {
          /* Keep the local token if the verify endpoint is unreachable. */
        })
    } else {
      applyPlusClass(false)
    }
    setReady(true)
  }, [])

  const account: PlusAccount = { email, plus }

  const openGate = useCallback(() => setModalOpen(true), [])

  const requirePlus = useCallback(() => {
    if (isPlusUnlocked({ email, plus })) return true
    setModalOpen(true)
    return false
  }, [email, plus])

  const signup = useCallback(async (raw: string) => {
    const next = raw.trim().toLowerCase()
    try {
      const res = await fetch('/api/plus/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: next }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        return { ok: false, message: data.message || 'Could not create that account.' }
      }
      writePlusEmail(next)
      setEmail(next)
      return { ok: true }
    } catch {
      return { ok: false, message: 'Could not create that account. Try again.' }
    }
  }, [])

  const startCheckout = useCallback(() => {
    const url = plusCheckoutUrl(email)
    if (!url) return
    window.location.assign(url)
  }, [email])

  const restorePurchase = useCallback(async (raw: string) => {
    const next = raw.trim().toLowerCase()
    try {
      const res = await fetch('/api/plus/restore', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: next }),
      })
      const data = await res.json().catch(() => ({}))
      if (res.status === 503) {
        setPurchasesUnavailable(true)
        return { ok: false, message: 'Purchases are temporarily unavailable.' }
      }
      if (!res.ok) {
        return { ok: false, message: data.message || 'No paid Plus purchase was found for that email.' }
      }
      if (data.token) writePlusToken(data.token)
      writePlusEmail(data.email || next)
      setEmail(data.email || next)
      setPlus(true)
      applyPlusClass(true)
      setModalOpen(false)
      return { ok: true }
    } catch {
      return { ok: false, message: 'Could not restore that purchase. Try again.' }
    }
  }, [])

  const toggleLike = useCallback((spot: SavedSpot) => {
    if (!requirePlus()) return
    setLikes((rows) => {
      const next = toggleSaved(rows, spot)
      writeLikes(next)
      return next
    })
  }, [requirePlus])

  const toggleTried = useCallback((spot: SavedSpot) => {
    if (!requirePlus()) return
    setPassport((rows) => {
      const next = toggleSaved(rows, spot)
      writePassport(next)
      return next
    })
  }, [requirePlus])

  const copyBackup = useCallback(async () => {
    const raw = JSON.stringify(buildBackup(), null, 2)
    await navigator.clipboard.writeText(raw)
    return raw
  }, [])

  const restoreBackup = useCallback((raw: string) => {
    const backup: PlusBackup | null = parseBackup(raw)
    if (!backup) return false
    applyBackup(backup)
    setLikes(backup.likes)
    setPassport(backup.passport)
    if (backup.email) setEmail(backup.email)
    return true
  }, [])

  const value = useMemo<PlusContextValue>(
    () => ({
      ready,
      email,
      plus,
      likes,
      passport,
      purchasesUnavailable,
      openGate,
      requirePlus,
      signup,
      startCheckout,
      restorePurchase,
      toggleLike,
      toggleTried,
      copyBackup,
      restoreBackup,
    }),
    [
      ready,
      email,
      plus,
      likes,
      passport,
      purchasesUnavailable,
      openGate,
      requirePlus,
      signup,
      startCheckout,
      restorePurchase,
      toggleLike,
      toggleTried,
      copyBackup,
      restoreBackup,
    ],
  )

  return (
    <PlusContext.Provider value={value}>
      {children}
      <PlusModal
        open={modalOpen}
        step={gateModalStep(account)}
        email={email}
        purchasesUnavailable={purchasesUnavailable}
        onClose={() => setModalOpen(false)}
        onSignup={signup}
        onCheckout={startCheckout}
        onRestore={restorePurchase}
      />
    </PlusContext.Provider>
  )
}

export function usePlus() {
  const ctx = useContext(PlusContext)
  if (!ctx) {
    throw new Error('usePlus must be used within PlusProvider')
  }
  return ctx
}
