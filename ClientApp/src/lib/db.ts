import type { Account, Settings, UserData } from './types'

const USERS = 'gradey:users'
const SESSION = 'gradey:session'
const dataKey = (id: string) => `gradey:data:${id}`

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

/** IANA zone chosen in Settings; Manila is the product default. */
export const getUserTimeZone = () => {
  try {
    return localStorage.getItem('gradey:timeZone') || 'Asia/Manila'
  } catch {
    return 'Asia/Manila'
  }
}

export const setUserTimeZone = (zone: string) => {
  try {
    localStorage.setItem('gradey:timeZone', zone)
  } catch {
    /* storage may be unavailable */
  }
}

/** Calendar key in the user's zone (not the browser's local zone). */
export const dayKey = (d: Date, zone = getUserTimeZone()) => {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: zone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d)
  } catch {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  }
}
export const today = (zone = getUserTimeZone()) => dayKey(new Date(), zone)

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

export const DEFAULT_SETTINGS: Settings = {
  notifyDeadline: true,
  notifyExam: true,
  notifyQuests: true,
  notifyAchievements: true,
  notifyLowGrade: true,
  desktopNotifications: false,
  emailNotifications: false,
  language: 'en',
  timeZone: 'Asia/Manila',
  dateFormat: 'mdy-short',
  startupPage: 'home',
  completedDisplay: 'history',
  autoCalc: true,
  autoCheckQuests: true,
  persistentTimer: false,
  keyboardShortcuts: false,
  confirmPrompts: true,
  gradeSystem: 'percent',
  defaultWeights: [
    { name: 'Examination', weight: 30 },
    { name: 'Quiz', weight: 25 },
    { name: 'Activities', weight: 20 },
    { name: 'Attendance', weight: 10 },
    { name: 'Homework', weight: 15 },
  ],
  semesterLabel: '2nd Semester',
  schoolYear: '2026–2027',
  targetGoal: 90,
  passingGrade: 75,
  smartSuggestions: true,
  suggestBelowTarget: true,
  suggestUpcoming: true,
  suggestRequiredScore: true,
  questPairing: true,
  focusMinutes: 25,
  shortBreak: 5,
  longBreak: 15,
  autoStartBreaks: false,
  timerSound: true,
  questsPerDay: 3,
  questExp: 2,
  expPopups: true,
  streakReminders: true,
  cloudTransitions: true,
  ambientMotion: true,
  confetti: true,
}

export function freshData(displayName: string): UserData {
  return {
    profile: {
      displayName,
      classId: null,
      bio: '',
      coverTheme: 'meadow',
      avatar: { hair: 0, clothes: 0, body: 0 },
      showcase: [],
    },
    exp: 0,
    expLog: [],
    subjects: [],
    semesters: [],
    todos: [],
    tracks: [],
    activeTrackId: null,
    activity: [],
    heatmap: {},
    friends: [],
    incoming: [],
    outgoing: [],
    questsDone: { date: today(), ids: [] },
    claimedAchievements: [],
    settings: { ...DEFAULT_SETTINGS },
    lastActive: new Date().toISOString(),
  }
}

export function hydrateData(raw: Partial<UserData> | null, fallbackName = ''): UserData {
  const base = freshData(raw?.profile?.displayName ?? fallbackName)
  if (!raw) return base
  return {
    ...base,
    ...raw,
    profile: {
      ...base.profile,
      ...(raw.profile ?? {}),
      avatar: { ...base.profile.avatar, ...(raw.profile?.avatar ?? {}) },
      showcase: raw.profile?.showcase ?? base.profile.showcase,
      coverTheme: raw.profile?.coverTheme ?? 'meadow',
    },
    claimedAchievements: raw.claimedAchievements ?? [],
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings ?? {}) },
  }
}

export const listAccounts = () => read<Account[]>(USERS, [])
export const getAccount = (id: string) => listAccounts().find((a) => a.id === id) ?? null

export function upsertLocalAccount(acc: Account) {
  const all = listAccounts()
  const idx = all.findIndex((a) => a.id === acc.id)
  if (idx >= 0) all[idx] = { ...all[idx], ...acc }
  else all.push(acc)
  write(USERS, all)
}

export function loadData(id: string): UserData | null {
  const d = read<Partial<UserData> | null>(dataKey(id), null)
  if (!d) return null
  return hydrateData(d)
}

export const saveData = (id: string, d: UserData) => write(dataKey(id), d)
export const getSession = () => read<string | null>(SESSION, null)
export const setSession = (id: string | null) => (id ? write(SESSION, id) : localStorage.removeItem(SESSION))

async function hash(s: string) {
  if (crypto?.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`gradey:${s}`))
    return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('')
  }
  let h = 0
  for (const c of s) h = (Math.imul(31, h) + c.charCodeAt(0)) | 0
  return String(h)
}

export async function createAccount(username: string, email: string, password: string): Promise<Account | string> {
  const u = username.trim().replace(/^@/, '')
  const e = email.trim().toLowerCase()
  if (!/^[a-zA-Z0-9_.]{3,20}$/.test(u)) return 'Username must be 3–20 letters, numbers, dots or underscores.'
  if (!/^\S+@\S+\.\S+$/.test(e)) return 'Enter a valid email address.'
  if (password.length < 6) return 'Password must be at least 6 characters.'
  const all = listAccounts()
  if (all.some((a) => a.username.toLowerCase() === u.toLowerCase())) return 'That username is already taken.'
  if (all.some((a) => a.email === e)) return 'An account with this email already exists.'
  const acc: Account = { id: uid(), username: u, email: e, passwordHash: await hash(password), createdAt: new Date().toISOString() }
  write(USERS, [...all, acc])
  saveData(acc.id, freshData(u))
  return acc
}

export async function verifyLogin(identifier: string, password: string): Promise<Account | string> {
  const id = identifier.trim().replace(/^@/, '').toLowerCase()
  const acc = listAccounts().find((a) => a.username.toLowerCase() === id || a.email === id)
  if (!acc) return 'No account found with that username or email.'
  if (acc.passwordHash !== (await hash(password))) return 'Incorrect password.'
  return acc
}

export function updateAccount(id: string, patch: Partial<Pick<Account, 'username' | 'email'>>): string | null {
  const all = listAccounts()
  if (patch.username && all.some((a) => a.id !== id && a.username.toLowerCase() === patch.username!.toLowerCase())) return 'That username is already taken.'
  if (patch.email && all.some((a) => a.id !== id && a.email === patch.email)) return 'That email is already in use.'
  write(USERS, all.map((a) => (a.id === id ? { ...a, ...patch } : a)))
  return null
}

export async function changePassword(id: string, current: string, next: string): Promise<string | null> {
  const all = listAccounts()
  const acc = all.find((a) => a.id === id)
  if (!acc) return 'Account not found.'
  if (acc.passwordHash && acc.passwordHash !== (await hash(current))) return 'Current password is incorrect.'
  if (next.length < 6) return 'New password must be at least 6 characters.'
  const h = await hash(next)
  write(USERS, all.map((a) => (a.id === id ? { ...a, passwordHash: h } : a)))
  return null
}

export function deleteAccount(id: string) {
  write(USERS, listAccounts().filter((a) => a.id !== id))
  localStorage.removeItem(dataKey(id))
  for (const a of listAccounts()) {
    const d = loadData(a.id)
    if (!d) continue
    d.friends = d.friends.filter((f) => f !== id)
    d.incoming = d.incoming.filter((f) => f !== id)
    d.outgoing = d.outgoing.filter((f) => f !== id)
    saveData(a.id, d)
  }
}

export function patchOther(id: string, fn: (d: UserData) => void) {
  const d = loadData(id)
  if (!d) return
  fn(d)
  saveData(id, d)
}
