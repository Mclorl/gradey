import type { Account, Category, Grading, Settings, Subject, UserData } from './types'

const USERS = 'gradey:users'
const SESSION = 'gradey:session'
const dataKey = (id: string) => `gradey:data:${id}`

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)
export const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
export const today = () => dayKey(new Date())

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

const category = (name: string, weight: number): Category => ({ id: name.toLowerCase(), name, weight, scores: [] })

const DEFAULT_GRADING: Grading = {
  formula: 'minor',
  parts: [
    {
      id: 'class-standing',
      name: 'Class Standing',
      weight: 70,
      categories: [category('Quiz', 35), category('Activities', 30), category('Attendance', 15), category('Homework', 20)],
    },
    { id: 'exam', name: 'Exam', weight: 30, categories: [category('Examination', 100)] },
  ],
}

export const DEFAULT_SETTINGS: Settings = {
  notifyDeadline: true,
  notifyExam: true,
  notifyQuests: true,
  notifyAchievements: true,
  notifyLowGrade: true,
  desktopNotifications: false,
  emailNotifications: false,
  language: 'English',
  timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
  dateFormat: 'mdy-short',
  startupPage: 'home',
  completedDisplay: 'history',
  autoCalc: true,
  autoCheckQuests: true,
  persistentTimer: false,
  keyboardShortcuts: false,
  confirmPrompts: true,
  gradeSystem: 'percent',
  defaultGrading: DEFAULT_GRADING,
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
    seenCosmetics: [],
    seenAchievementUnlocks: [],
    settings: { ...DEFAULT_SETTINGS },
    lastActive: new Date().toISOString(),
  }
}

type Weights = { name: string; weight: number }[]

/** Saved data can describe grading as a plain list of weights, without a formula. */
type SavedSubject = Omit<Subject, keyof Grading> & Partial<Grading> & { categories?: Category[] }
type SavedSettings = Partial<Settings> & { defaultWeights?: Weights }
export type SavedData = Omit<Partial<UserData>, 'subjects' | 'semesters' | 'settings'> & {
  subjects?: SavedSubject[]
  semesters?: { id: string; label: string; subjects: SavedSubject[] }[]
  settings?: SavedSettings
}

/** A plain list of weights is a custom formula with one part worth the whole grade. */
const onePart = (categories: Category[]): Grading => ({
  formula: 'custom',
  parts: [{ id: 'overall', name: 'Overall', weight: 100, categories }],
})

function hydrateSubject({ categories = [], ...s }: SavedSubject): Subject {
  const { formula, parts } = onePart(categories)
  return { ...s, formula: s.formula ?? formula, parts: s.parts ?? parts }
}

const STOCK_WEIGHTS = 'Examination 30, Quiz 25, Activities 20, Attendance 10, Homework 15'

/** Weights the student chose stay as their default formula; the stock list gives way to the built-in one. */
function hydrateSettings({ defaultWeights, ...settings }: SavedSettings = {}): Settings {
  const chosen = defaultWeights && defaultWeights.map((w) => `${w.name} ${w.weight}`).join(', ') !== STOCK_WEIGHTS
  return {
    ...DEFAULT_SETTINGS,
    ...(chosen && { defaultGrading: onePart(defaultWeights.map((w, i) => ({ ...w, id: `category-${i}`, scores: [] }))) }),
    ...settings,
  }
}

export function hydrateData(raw: SavedData | null, fallbackName = ''): UserData {
  const base = freshData(raw?.profile?.displayName ?? fallbackName)
  if (!raw) return base
  return {
    ...base,
    ...raw,
    subjects: (raw.subjects ?? []).map(hydrateSubject),
    semesters: (raw.semesters ?? []).map((x) => ({ ...x, subjects: x.subjects.map(hydrateSubject) })),
    profile: {
      ...base.profile,
      ...(raw.profile ?? {}),
      avatar: { ...base.profile.avatar, ...(raw.profile?.avatar ?? {}) },
      showcase: raw.profile?.showcase ?? base.profile.showcase,
      coverTheme: raw.profile?.coverTheme ?? 'meadow',
    },
    claimedAchievements: raw.claimedAchievements ?? [],
    seenCosmetics: (raw as any).seenCosmetics ?? [],
    seenAchievementUnlocks: (raw as any).seenAchievementUnlocks ?? [],
    settings: hydrateSettings(raw.settings),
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
  const d = read<SavedData | null>(dataKey(id), null)
  if (!d) return null
  return hydrateData(d)
}

export const saveData = (id: string, d: UserData) => write(dataKey(id), d)

// --- "Unsynced changes" marker ---
// Set whenever this device has saved work the server has not confirmed yet. Its value is the
// `lastActive` of the newest unsynced version. It survives reloads, expired logins and logouts.
const pendingKey = (id: string) => `gradey:pending:${id}`
export const getPending = (id: string) => read<string | null>(pendingKey(id), null)
export const markPending = (id: string, stamp: string) => write(pendingKey(id), stamp)
/** Clears the marker. With `onlyIfStamp`, only if no newer unsynced change has been made since. */
export function clearPending(id: string, onlyIfStamp?: string) {
  if (onlyIfStamp && getPending(id) !== onlyIfStamp) return
  try {
    localStorage.removeItem(pendingKey(id))
  } catch {
    /* ignore */
  }
}

/** Milliseconds for a stored `lastActive` value, or 0 when missing/invalid. */
export function stampOf(lastActive?: string | null): number {
  const t = lastActive ? Date.parse(lastActive) : NaN
  return Number.isFinite(t) ? t : 0
}

/** `lastActive` of the copy saved on this device (read raw, so a missing value is not replaced by "now"). */
export const localStamp = (id: string) => stampOf(read<Partial<UserData> | null>(dataKey(id), null)?.lastActive)
export const getSession = () => read<string | null>(SESSION, null)
export const setSession = (id: string | null) => (id ? write(SESSION, id) : localStorage.removeItem(SESSION))

// --- Failed-attempt limiter for browser-stored accounts (used when the server is offline) ---
// This is only a speed bump: it lives in localStorage, so someone with devtools can clear it.
// The real protection is the server-side lockout in AuthController.
const ATTEMPTS = 'gradey:loginAttempts'
const MAX_ATTEMPTS = 5
const LOCK_MS = 15 * 60 * 1000

interface AttemptRecord {
  fails: number
  first: number
  lockedUntil?: number
}

const lockMessage = (ms: number) => {
  const mins = Math.max(1, Math.ceil(ms / 60000))
  return `Too many failed attempts. Please try again in ${mins} minute${mins === 1 ? '' : 's'}.`
}

/** Returns a message while this account is locked, otherwise null. */
function checkLock(key: string): string | null {
  const rec = read<Record<string, AttemptRecord>>(ATTEMPTS, {})[key]
  const now = Date.now()
  return rec?.lockedUntil && rec.lockedUntil > now ? lockMessage(rec.lockedUntil - now) : null
}

/** Counts a wrong password. Returns the lock message if this attempt triggered the lock. */
function recordFailure(key: string): string | null {
  const all = read<Record<string, AttemptRecord>>(ATTEMPTS, {})
  const now = Date.now()
  let rec = all[key]
  if (!rec || (rec.lockedUntil && rec.lockedUntil <= now) || now - rec.first >= LOCK_MS) {
    rec = { fails: 0, first: now }
  }
  rec.fails += 1
  if (rec.fails >= MAX_ATTEMPTS) rec.lockedUntil = now + LOCK_MS
  all[key] = rec
  write(ATTEMPTS, all)
  return rec.lockedUntil ? lockMessage(rec.lockedUntil - now) : null
}

function clearFailures(key: string) {
  const all = read<Record<string, AttemptRecord>>(ATTEMPTS, {})
  if (key in all) {
    delete all[key]
    write(ATTEMPTS, all)
  }
}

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
  const key = `acct:${acc.id}`
  const locked = checkLock(key)
  if (locked) return locked
  if (acc.passwordHash !== (await hash(password))) return recordFailure(key) ?? 'Incorrect password.'
  clearFailures(key)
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
  const key = `acct:${acc.id}`
  const locked = checkLock(key)
  if (locked) return locked
  if (acc.passwordHash && acc.passwordHash !== (await hash(current))) return recordFailure(key) ?? 'Current password is incorrect.'
  clearFailures(key)
  if (next.length < 6) return 'New password must be at least 6 characters.'
  const h = await hash(next)
  write(USERS, all.map((a) => (a.id === id ? { ...a, passwordHash: h } : a)))
  return null
}

export function deleteAccount(id: string) {
  write(USERS, listAccounts().filter((a) => a.id !== id))
  localStorage.removeItem(dataKey(id))
  clearPending(id)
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
