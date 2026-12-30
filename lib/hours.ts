const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

function toMinutes(timeStr: string): number {
  const upper = timeStr.trim().toUpperCase()
  const isPM = upper.endsWith('PM')
  const isAM = upper.endsWith('AM')
  const clean = upper.replace('AM', '').replace('PM', '')
  const [hStr, mStr] = clean.split(':')
  let h = parseInt(hStr, 10)
  const m = mStr ? parseInt(mStr, 10) : 0
  if (isPM && h !== 12) h += 12
  if (isAM && h === 12) h = 0
  return h * 60 + m
}

function parseSlot(slot: string): { start: number; end: number } | null {
  const s = slot.trim()
  if (s === 'Closed') return null
  if (s === 'Open 24 hours') return { start: 0, end: 1440 }
  const idx = s.indexOf('-')
  if (idx === -1) return null
  const startRaw = s.slice(0, idx)
  const endRaw = s.slice(idx + 1)
  const end = toMinutes(endRaw)
  const hasPeriod = /AM|PM/i.test(startRaw)
  let start: number
  if (hasPeriod) {
    start = toMinutes(startRaw)
  } else {
    const endPeriod = /PM$/i.test(endRaw) ? 'PM' : 'AM'
    start = toMinutes(startRaw + endPeriod)
  }
  return { start, end }
}

export function isOpenNow(hours: Record<string, string[]> | null | undefined): boolean | null {
  if (!hours || Object.keys(hours).length === 0) return null
  const now = new Date()
  const dayName = DAYS[now.getDay()]
  const slots = hours[dayName]
  if (!slots || slots.length === 0) return null
  const currentMinutes = now.getHours() * 60 + now.getMinutes()
  for (const slot of slots) {
    if (slot === 'Closed') return false
    const parsed = parseSlot(slot)
    if (!parsed) continue
    if (parsed.start === 0 && parsed.end === 1440) return true
    if (currentMinutes >= parsed.start && currentMinutes < parsed.end) return true
  }
  return false
}

/** Latest closing time today in minutes from midnight (overnight slots > 1440). */
export function latestCloseToday(hours: Record<string, string[]> | null | undefined): number | null {
  if (!hours || Object.keys(hours).length === 0) return null
  const slots = hours[DAYS[new Date().getDay()]]
  if (!slots || slots.length === 0) return null
  let latest: number | null = null
  for (const slot of slots) {
    if (slot === 'Closed') continue
    const p = parseSlot(slot)
    if (!p) continue
    let end = p.end
    if (p.start === 0 && p.end === 1440) end = 2880 // "Open 24 hours" → very late
    else if (end <= p.start) end += 1440 // closes after midnight
    if (latest === null || end > latest) latest = end
  }
  return latest
}

/** Open until `minClose` (default 9 PM) or later today. */
export function isOpenLate(hours: Record<string, string[]> | null | undefined, minClose = 21 * 60): boolean {
  const c = latestCloseToday(hours)
  return c != null && c >= minClose
}

/** Open past midnight today. */
export function isOpenPastMidnight(hours: Record<string, string[]> | null | undefined): boolean {
  const c = latestCloseToday(hours)
  return c != null && c > 1440
}

/** Earliest opening time on a given day in minutes, or null if closed/unknown. */
function firstOpenMinute(slots: string[] | undefined): number | null {
  if (!slots || slots.length === 0) return null
  let min: number | null = null
  for (const slot of slots) {
    if (slot === 'Closed') continue
    const p = parseSlot(slot)
    if (!p) continue
    if (min === null || p.start < min) min = p.start
  }
  return min
}

/** Opens at or before `byMin` (default 10:30 AM) on at least one day. */
export function opensEarly(hours: Record<string, string[]> | null | undefined, byMin = 10 * 60 + 30): boolean {
  if (!hours || Object.keys(hours).length === 0) return false
  for (const day of DAYS) {
    const fo = firstOpenMinute(hours[day])
    if (fo != null && fo <= byMin) return true
  }
  return false
}

/** Open on both Saturday and Sunday. */
export function isOpenOnWeekend(hours: Record<string, string[]> | null | undefined): boolean {
  if (!hours || Object.keys(hours).length === 0) return false
  const open = (day: string) => {
    const slots = hours[day]
    return !!slots && slots.length > 0 && slots[0] !== 'Closed'
  }
  return open('Saturday') && open('Sunday')
}

function minutesToLabel(minutes: number): string {
  if (minutes >= 1440) minutes = minutes % 1440
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  const period = h < 12 ? 'AM' : 'PM'
  const displayH = h === 0 ? 12 : h > 12 ? h - 12 : h
  return m === 0 ? `${displayH} ${period}` : `${displayH}:${String(m).padStart(2, '0')} ${period}`
}

/** Returns the closing time of the currently-active slot, or null if not open. */
export function getClosingTime(hours: Record<string, string[]>): string | null {
  if (!hours || Object.keys(hours).length === 0) return null
  const now = new Date()
  const dayName = DAYS[now.getDay()]
  const slots = hours[dayName]
  if (!slots || slots.length === 0) return null
  const currentMinutes = now.getHours() * 60 + now.getMinutes()
  for (const slot of slots) {
    if (slot === 'Closed') return null
    const parsed = parseSlot(slot)
    if (!parsed) continue
    if (parsed.start === 0 && parsed.end === 1440) return 'midnight'
    if (currentMinutes >= parsed.start && currentMinutes < parsed.end) {
      return minutesToLabel(parsed.end)
    }
  }
  return null
}

export type OpenStatus =
  | { status: 'open'; closesAt: string }
  | { status: 'closing-soon'; closesAt: string; minutesLeft: number }
  | { status: 'closed' }

/**
 * Current open/closed status with a closing-soon warning when the active
 * slot ends within `soonMinutes` (default 60). Returns null when hours are
 * unknown so callers can simply render nothing.
 */
export function getOpenStatus(hours: Record<string, string[]> | null | undefined, soonMinutes = 60): OpenStatus | null {
  if (!hours || Object.keys(hours).length === 0) return null
  const now = new Date()
  const dayName = DAYS[now.getDay()]
  const slots = hours[dayName]
  if (!slots || slots.length === 0) return null
  const currentMinutes = now.getHours() * 60 + now.getMinutes()
  let sawParseable = false
  for (const slot of slots) {
    if (slot === 'Closed') { sawParseable = true; continue }
    const parsed = parseSlot(slot)
    if (!parsed) continue
    sawParseable = true
    if (parsed.start === 0 && parsed.end === 1440) return { status: 'open', closesAt: 'midnight' }
    let end = parsed.end
    if (end <= parsed.start) end += 1440 // closes after midnight
    if (currentMinutes >= parsed.start && currentMinutes < end) {
      const minutesLeft = end - currentMinutes
      const closesAt = minutesToLabel(parsed.end)
      if (minutesLeft <= soonMinutes) return { status: 'closing-soon', closesAt, minutesLeft }
      return { status: 'open', closesAt }
    }
  }
  return sawParseable ? { status: 'closed' } : null
}

function formatSlotLabel(slot: string): string {
  const s = slot.trim()
  if (s === 'Closed' || s === 'Open 24 hours') return s
  return s.replace('-', '–')
}

export function getTodayHoursLabel(hours: Record<string, string[]>): string {
  if (!hours || Object.keys(hours).length === 0) return 'Hours unavailable'
  const now = new Date()
  const dayName = DAYS[now.getDay()]
  const slots = hours[dayName]
  if (!slots || slots.length === 0) return 'Hours unavailable'
  if (slots.length === 1 && slots[0] === 'Closed') return 'Closed today'
  return slots.map(formatSlotLabel).join(', ')
}

function nthWeekday(year: number, month: number, weekday: number, n: number): number {
  const first = new Date(Date.UTC(year, month, 1)).getUTCDay()
  return 1 + ((weekday - first + 7) % 7) + (n - 1) * 7
}

/** US daylight saving time, approximated at 10:00 UTC (covers 2am across US zones). */
export function isUsDst(utcMs: number): boolean {
  const year = new Date(utcMs).getUTCFullYear()
  const start = Date.UTC(year, 2, nthWeekday(year, 2, 0, 2), 10)
  const end = Date.UTC(year, 10, nthWeekday(year, 10, 0, 1), 10)
  return utcMs >= start && utcMs < end
}

/** Minutes east of UTC for a US coordinate. Hawaii and Arizona are special-cased. */
export function usOffsetMinutes(lat: number, lng: number, utcMs: number): number {
  if (lat < 25 && lng < -150) return -10 * 60
  const arizona = lat > 31 && lat < 37.1 && lng > -115 && lng < -109
  if (arizona) return -7 * 60
  let standard = -5
  if (lat > 50 && lng < -130) standard = -9
  else if (lng < -115) standard = -8
  else if (lng < -104) standard = -7
  else if (lng < -90) standard = -6
  return (standard + (isUsDst(utcMs) ? 1 : 0)) * 60
}

export type ShopClock = {
  dayIndex: number
  dayName: string
  prevDayName: string
  minutes: number
}

/** Local weekday and minutes-from-midnight for a shop at `lat`/`lng`. */
export function shopLocalClock(lat: number, lng: number, utcMs = Date.now()): ShopClock {
  const offset = usOffsetMinutes(lat, lng, utcMs)
  const local = new Date(utcMs + offset * 60_000)
  const dayIndex = local.getUTCDay()
  return {
    dayIndex,
    dayName: DAYS[dayIndex],
    prevDayName: DAYS[(dayIndex + 6) % 7],
    minutes: local.getUTCHours() * 60 + local.getUTCMinutes(),
  }
}

function minutesLeftInSlot(slot: string, current: number, fromPrevDay: boolean): number | null {
  if (slot === 'Closed') return null
  const parsed = parseSlot(slot)
  if (!parsed) return null
  if (parsed.start === 0 && parsed.end === 1440) return fromPrevDay ? null : 1440 - current
  const overnight = parsed.end <= parsed.start
  if (!fromPrevDay) {
    if (!overnight) {
      if (current >= parsed.start && current < parsed.end) return parsed.end - current
    } else if (current >= parsed.start) {
      return parsed.end + 1440 - current
    }
  } else if (overnight && current < parsed.end) {
    return parsed.end - current
  }
  return null
}

function activeClose(hours: Record<string, string[]>, clock: ShopClock): { minutesLeft: number; closesAt: string } | null {
  const today = hours[clock.dayName] ?? []
  for (const slot of today) {
    const left = minutesLeftInSlot(slot, clock.minutes, false)
    if (left != null) {
      const parsed = parseSlot(slot)
      const closesAt = parsed && parsed.start === 0 && parsed.end === 1440 ? 'midnight' : minutesToLabel(parsed?.end ?? 0)
      return { minutesLeft: left, closesAt }
    }
  }
  const yesterday = hours[clock.prevDayName] ?? []
  for (const slot of yesterday) {
    const left = minutesLeftInSlot(slot, clock.minutes, true)
    if (left != null) {
      const parsed = parseSlot(slot)
      return { minutesLeft: left, closesAt: minutesToLabel(parsed?.end ?? 0) }
    }
  }
  return null
}

export function isOpenNowAt(
  hours: Record<string, string[]> | null | undefined,
  lat: number,
  lng: number,
  utcMs = Date.now(),
): boolean | null {
  if (!hours || Object.keys(hours).length === 0) return null
  const clock = shopLocalClock(lat, lng, utcMs)
  const today = hours[clock.dayName]
  const yesterday = hours[clock.prevDayName]
  if ((!today || today.length === 0) && (!yesterday || yesterday.length === 0)) return null
  return activeClose(hours, clock) != null
}

export function getOpenStatusAt(
  hours: Record<string, string[]> | null | undefined,
  lat: number,
  lng: number,
  soonMinutes = 60,
  utcMs = Date.now(),
): OpenStatus | null {
  if (!hours || Object.keys(hours).length === 0) return null
  const clock = shopLocalClock(lat, lng, utcMs)
  const today = hours[clock.dayName]
  const yesterday = hours[clock.prevDayName]
  const sawParseable = [...(today ?? []), ...(yesterday ?? [])].some((slot) => slot === 'Closed' || parseSlot(slot) != null || slot === 'Open 24 hours')
  if (!sawParseable) return null
  const active = activeClose(hours, clock)
  if (!active) return { status: 'closed' }
  if (active.closesAt === 'midnight' && active.minutesLeft > soonMinutes) return { status: 'open', closesAt: 'midnight' }
  if (active.minutesLeft <= soonMinutes) return { status: 'closing-soon', closesAt: active.closesAt, minutesLeft: active.minutesLeft }
  return { status: 'open', closesAt: active.closesAt }
}

export function getTodayHoursLabelAt(
  hours: Record<string, string[]> | null | undefined,
  lat: number,
  lng: number,
  utcMs = Date.now(),
): string {
  if (!hours || Object.keys(hours).length === 0) return 'Hours unavailable'
  const clock = shopLocalClock(lat, lng, utcMs)
  const slots = hours[clock.dayName]
  if (!slots || slots.length === 0) return 'Hours unavailable'
  if (slots.length === 1 && slots[0] === 'Closed') return 'Closed today'
  return slots.map(formatSlotLabel).join(', ')
}

export function todayNameAt(lat: number, lng: number, utcMs = Date.now()): string {
  return shopLocalClock(lat, lng, utcMs).dayName
}

/** True when posted hours stay open past 10:00 PM on at least one day. */
export function isOpenPastTen(hours: Record<string, string[]> | null | undefined): boolean {
  if (!hours || Object.keys(hours).length === 0) return false
  for (const slots of Object.values(hours)) {
    for (const slot of slots ?? []) {
      if (slot === 'Open 24 hours') return true
      const parsed = parseSlot(slot)
      if (!parsed) continue
      let end = parsed.end
      if (end <= parsed.start) end += 1440
      if (end > 22 * 60) return true
    }
  }
  return false
}
