import {
  PLUS_EMAIL_KEY,
  PLUS_LIKES_KEY,
  PLUS_PASSPORT_KEY,
  PLUS_TOKEN_KEY,
} from './plus-config'

export type SavedSpot = {
  key: string
  name: string
  href: string
  city: string
  stateCode: string
  lat?: number | null
  lng?: number | null
  savedAt: string
}

export type PlusBackup = {
  version: 1
  email: string | null
  likes: SavedSpot[]
  passport: SavedSpot[]
}

function readJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const raw = window.localStorage.getItem(key)
    if (!raw) return fallback
    return JSON.parse(raw) as T
  } catch {
    return fallback
  }
}

function writeJson(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* Private mode can block localStorage. */
  }
}

export function readPlusToken(): string | null {
  if (typeof window === 'undefined') return null
  try {
    return window.localStorage.getItem(PLUS_TOKEN_KEY)
  } catch {
    return null
  }
}

export function writePlusToken(token: string | null) {
  try {
    if (token) window.localStorage.setItem(PLUS_TOKEN_KEY, token)
    else window.localStorage.removeItem(PLUS_TOKEN_KEY)
  } catch {
    /* ignore */
  }
}

export function readPlusEmail(): string | null {
  if (typeof window === 'undefined') return null
  try {
    const email = window.localStorage.getItem(PLUS_EMAIL_KEY)
    return email && email.includes('@') ? email : null
  } catch {
    return null
  }
}

export function writePlusEmail(email: string | null) {
  try {
    if (email) window.localStorage.setItem(PLUS_EMAIL_KEY, email)
    else window.localStorage.removeItem(PLUS_EMAIL_KEY)
  } catch {
    /* ignore */
  }
}

export function readLikes(): SavedSpot[] {
  const rows = readJson<SavedSpot[]>(PLUS_LIKES_KEY, [])
  return Array.isArray(rows) ? rows : []
}

export function writeLikes(rows: SavedSpot[]) {
  writeJson(PLUS_LIKES_KEY, rows)
}

export function readPassport(): SavedSpot[] {
  const rows = readJson<SavedSpot[]>(PLUS_PASSPORT_KEY, [])
  return Array.isArray(rows) ? rows : []
}

export function writePassport(rows: SavedSpot[]) {
  writeJson(PLUS_PASSPORT_KEY, rows)
}

export function toggleSaved(rows: SavedSpot[], spot: SavedSpot): SavedSpot[] {
  if (rows.some((row) => row.key === spot.key)) return rows.filter((row) => row.key !== spot.key)
  return [{ ...spot, savedAt: spot.savedAt || new Date().toISOString() }, ...rows]
}

export function buildBackup(): PlusBackup {
  return {
    version: 1,
    email: readPlusEmail(),
    likes: readLikes(),
    passport: readPassport(),
  }
}

export function parseBackup(raw: string): PlusBackup | null {
  try {
    const data = JSON.parse(raw) as PlusBackup
    if (!data || data.version !== 1) return null
    if (!Array.isArray(data.likes) || !Array.isArray(data.passport)) return null
    return {
      version: 1,
      email: typeof data.email === 'string' ? data.email : null,
      likes: data.likes,
      passport: data.passport,
    }
  } catch {
    return null
  }
}

export function applyBackup(backup: PlusBackup) {
  writeLikes(backup.likes)
  writePassport(backup.passport)
  if (backup.email) writePlusEmail(backup.email)
}

export const PASSPORT_SHOP_MILESTONES = [1, 5, 10, 25, 50] as const
export const PASSPORT_STATE_MILESTONES = [3, 5, 10] as const

export function passportBadges(spots: SavedSpot[]): Array<{ id: string; label: string; earned: boolean }> {
  const shops = spots.length
  const states = new Set(spots.map((spot) => spot.stateCode).filter(Boolean)).size
  return [
    ...PASSPORT_SHOP_MILESTONES.map((n) => ({
      id: `shops-${n}`,
      label: n === 1 ? 'First shop' : `${n} shops`,
      earned: shops >= n,
    })),
    ...PASSPORT_STATE_MILESTONES.map((n) => ({
      id: `states-${n}`,
      label: `${n} states`,
      earned: states >= n,
    })),
  ]
}
