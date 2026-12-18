import { today } from './dates'
import { savedLanguage } from './i18n'
import type { Category, Grading, Settings, UserData } from './types'

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

/* ---------- Defaults ---------- */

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

export const defaultSettings = (): Settings => ({
  notifyDeadline: true,
  notifyExam: true,
  notifyQuests: true,
  notifyAchievements: true,
  notifyLowGrade: true,
  desktopNotifications: false,
  language: savedLanguage(),
  timeZone: 'Asia/Manila',
  dateFormat: 'mdy-short',
  startupPage: 'home',
  completedDisplay: 'history',
  autoCalc: true,
  autoCheckQuests: true,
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
})

/** Progress from the server or this device, with defaults for settings a new account has not chosen yet. */
export const withDefaults = (d: UserData): UserData => ({
  ...d,
  questsDone: d.questsDone ?? { date: today(), ids: [] },
  settings: { ...defaultSettings(), ...d.settings },
})

/* ---------- Copy on this device ---------- */

// Changes stay here until the server confirms them, so nothing is lost while it can't be reached.
// Once they are saved the copy is removed, and nobody can read it here without logging in.
const progressKey = (id: string) => `gradey:progress:${id}`

/** When the newest change in this progress was made. */
export const stamp = (d: UserData) => Date.parse(d.lastActive)

/** False when the browser has no room left. */
export function keepOnDevice(id: string, d: UserData) {
  try {
    localStorage.setItem(progressKey(id), JSON.stringify(d))
    return true
  } catch {
    return false
  }
}

/** Changes the server has not confirmed, or null when there are none. */
export function unsavedOnDevice(id: string): UserData | null {
  try {
    const raw = localStorage.getItem(progressKey(id))
    return raw ? withDefaults(JSON.parse(raw) as UserData) : null
  } catch {
    return null
  }
}

/** Removes the copy, unless it holds a change that was made after `saved`. */
export function removeFromDevice(id: string, saved = Infinity) {
  const local = unsavedOnDevice(id)
  if (!local || stamp(local) <= saved) localStorage.removeItem(progressKey(id))
}
