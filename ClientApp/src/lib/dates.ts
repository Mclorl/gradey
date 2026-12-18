import { locale, tr } from './i18n'
import type { Settings } from './types'

const DAY = 86_400_000

/* ---------- The student's time zone ---------- */

export const DEFAULT_ZONE = 'Asia/Manila'

/** Every time zone the browser knows. */
export const TIME_ZONES = [...new Set([DEFAULT_ZONE, 'UTC', ...Intl.supportedValuesOf('timeZone')])].sort()

let zone = DEFAULT_ZONE
export const setTimeZone = (name: string) => (zone = TIME_ZONES.includes(name) ? name : DEFAULT_ZONE)

/* ---------- Days, written as 2026-12-18 ---------- */

/** The date in the student's time zone. */
export function dayKey(d: Date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d)
  const get = (type: string) => parts.find((p) => p.type === type)!.value
  return `${get('year')}-${get('month')}-${get('day')}`
}

export const today = () => dayKey(new Date())

export const addDays = (key: string, days: number) => new Date(Date.parse(key) + days * DAY).toISOString().slice(0, 10)

export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY)

/* ---------- Display ---------- */

let dateFormat: Settings['dateFormat'] = 'mdy-short'
export const setDateFormat = (f: Settings['dateFormat']) => (dateFormat = f)

/** The short name of a month, where 1 is January. */
export const monthName = (month: number, length: 'short' | 'long' = 'short') =>
  new Date(Date.UTC(2026, month - 1, 1)).toLocaleString(locale(), { month: length, timeZone: 'UTC' })

/** Formats a day, or the day of a full timestamp, the way the student chose in Settings. */
export function formatDate(iso: string, format = dateFormat) {
  const [y, m, d] = (iso.length === 10 ? iso : dayKey(new Date(iso))).split('-')
  if (format === 'mm/dd/yyyy') return `${m}/${d}/${y}`
  if (format === 'dd/mm/yyyy') return `${d}/${m}/${y}`
  if (format === 'yyyy-mm-dd') return `${y}-${m}-${d}`
  return `${monthName(Number(m))}. ${Number(d)}, ${y}`
}

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: zone })

/** How long ago something happened, such as "5m ago". */
export function timeAgo(iso: string) {
  const mins = Math.max(0, Math.round((Date.now() - Date.parse(iso)) / 60_000))
  if (mins < 1) return tr('just now')
  if (mins < 60) return tr('{n}m ago', { n: mins })
  if (mins < 1440) return tr('{n}h ago', { n: Math.round(mins / 60) })
  return tr('{n}d ago', { n: Math.round(mins / 1440) })
}
