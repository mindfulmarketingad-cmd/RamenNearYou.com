/** Browser-only handoff from the homepage finder to `/nearme`.
 *  Coordinates stay in sessionStorage so they never appear in the URL. */

export const NEARME_SESSION_KEY = 'rny-nearme'

export type NearmeMode = 'list' | 'lucky'

export type NearmeSession = {
  lat?: number
  lng?: number
  mode: NearmeMode
  q?: string
}

function finiteCoord(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function isNearmeMode(value: unknown): value is NearmeMode {
  return value === 'list' || value === 'lucky'
}

export function nearmeHref(opts: { q?: string; mode?: NearmeMode } = {}): string {
  const params = new URLSearchParams()
  const q = opts.q?.trim()
  if (q) params.set('q', q)
  if (opts.mode === 'lucky') params.set('mode', 'lucky')
  const qs = params.toString()
  return qs ? `/nearme?${qs}` : '/nearme'
}

export function parseNearmeSession(raw: string | null): NearmeSession | null {
  if (!raw) return null
  try {
    const parsed = JSON.parse(raw) as Partial<NearmeSession>
    const mode = isNearmeMode(parsed.mode) ? parsed.mode : 'list'
    const q = typeof parsed.q === 'string' ? parsed.q.trim() : ''
    const session: NearmeSession = { mode }
    if (finiteCoord(parsed.lat) && finiteCoord(parsed.lng)) {
      session.lat = parsed.lat
      session.lng = parsed.lng
    }
    if (q) session.q = q
    if (session.lat == null && !session.q) return session.mode === 'lucky' ? session : null
    return session
  } catch {
    return null
  }
}

export function readNearmeSession(): NearmeSession | null {
  try {
    return parseNearmeSession(sessionStorage.getItem(NEARME_SESSION_KEY))
  } catch {
    return null
  }
}

export function saveNearmeSession(session: NearmeSession): void {
  try {
    const next: NearmeSession = { mode: isNearmeMode(session.mode) ? session.mode : 'list' }
    if (finiteCoord(session.lat) && finiteCoord(session.lng)) {
      next.lat = session.lat
      next.lng = session.lng
    }
    const q = session.q?.trim()
    if (q) next.q = q
    sessionStorage.setItem(NEARME_SESSION_KEY, JSON.stringify(next))
  } catch {
    /* Private mode can block sessionStorage; the URL `q` still works. */
  }
}

export function clearNearmeSession(): void {
  try {
    sessionStorage.removeItem(NEARME_SESSION_KEY)
  } catch {
    /* ignore */
  }
}

export function goNearme(opts: { lat?: number; lng?: number; q?: string; mode: NearmeMode }): void {
  saveNearmeSession({
    mode: opts.mode,
    lat: opts.lat,
    lng: opts.lng,
    q: opts.q,
  })
  window.location.assign(nearmeHref({ q: opts.q, mode: opts.mode }))
}
