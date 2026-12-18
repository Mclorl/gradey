import type { Language } from './i18n'

export type ClassId = 'fighter' | 'mage' | 'necromancer' | 'archer' | 'rogue' | 'paladin'
export type Intensity = 'light' | 'medium' | 'heavy'
export type CoverTheme = 'meadow' | 'frost' | 'ember' | 'starfall'

export type Page =
  | 'landing'
  | 'auth'
  | 'class'
  | 'home'
  | 'journey'
  | 'profile'
  | 'achievements'
  | 'grades'
  | 'settings'
  | 'manage'
  | 'customize'
  | 'friends'
  | 'help'
  | 'about'

export interface Account {
  id: string
  username: string
  email: string
  createdAt: string
}

export interface FileMeta {
  id: string
  name: string
  /** A readable name the student gave the file, used in level titles. */
  label?: string | null
  size: number
  type: string
  dataUrl?: string
  stored?: boolean
  addedAt: string
}

export interface ScoreEntry {
  id: string
  label: string
  /** null until the item is graded */
  score: number | null
  total: number
}

export type AttendanceStatus = 'present' | 'late' | 'absent'

export interface Category {
  id: string
  name: string
  /** Percent of the formula part it belongs to */
  weight: number
  scores: ScoreEntry[]
  /** What each logged class is worth out of 100, for an attendance category */
  attendanceWeights?: Record<AttendanceStatus, number>
}

export type FormulaKind = 'minor' | 'major' | 'custom'

/** One term of a grading formula, such as Class Standing at 70%. */
export interface FormulaPart {
  id: string
  name: string
  weight: number
  categories: Category[]
}

export interface Grading {
  formula: FormulaKind
  parts: FormulaPart[]
}

export interface Subject extends Grading {
  id: string
  name: string
  code: string
  units: number
  goal?: number
  attendance: { date: string; status: AttendanceStatus }[]
  createdAt: string
}

export interface Semester {
  id: string
  label: string
  subjects: Subject[]
}

export interface Todo {
  id: string
  title: string
  subjectId: string | null
  deadline: string
  intensity: Intensity
  done: boolean
  completedAt?: string
}

export interface TrackLevel {
  id: string
  title: string
  task: string
  done: boolean
  completedAt?: string
  files: FileMeta[]
  sources?: string[]
  writtenWork?: string
}

export interface Track {
  id: string
  subjectId: string
  title: string
  topic: string
  mapIndex: number
  levels: TrackLevel[]
  materials: FileMeta[]
  createdAt: string
}

export interface Activity {
  id: string
  date: string
  text: string
  kind: 'journey' | 'quest' | 'todo' | 'subject' | 'social' | 'profile'
}

export interface Settings {
  notifyDeadline: boolean
  notifyExam: boolean
  notifyQuests: boolean
  notifyAchievements: boolean
  notifyLowGrade: boolean
  desktopNotifications: boolean
  language: Language
  timeZone: string
  dateFormat: 'mdy-short' | 'mm/dd/yyyy' | 'dd/mm/yyyy' | 'yyyy-mm-dd'
  startupPage: 'home' | 'journey' | 'grades' | 'profile'
  completedDisplay: 'history' | 'strike'
  autoCalc: boolean
  autoCheckQuests: boolean
  keyboardShortcuts: boolean
  confirmPrompts: boolean
  gradeSystem: 'percent' | 'gpa4' | 'ph'
  defaultGrading: Grading
  semesterLabel: string
  schoolYear: string
  targetGoal: number
  passingGrade: number
  smartSuggestions: boolean
  suggestBelowTarget: boolean
  suggestUpcoming: boolean
  suggestRequiredScore: boolean
  questPairing: boolean
  focusMinutes: number
  shortBreak: number
  longBreak: number
  autoStartBreaks: boolean
  timerSound: boolean
  questsPerDay: number
  questExp: number
  expPopups: boolean
  streakReminders: boolean
  cloudTransitions: boolean
  ambientMotion: boolean
  confetti: boolean
}

export interface UserData {
  profile: {
    displayName: string
    classId: ClassId | null
    bio: string
    coverTheme: CoverTheme
    avatar: { hair: number; clothes: number; body: number }
    showcase: string[]
  }
  exp: number
  expLog: { date: string; amount: number; reason: string }[]
  subjects: Subject[]
  semesters: Semester[]
  todos: Todo[]
  tracks: Track[]
  activeTrackId: string | null
  activity: Activity[]
  heatmap: Record<string, number>
  /** Account ids. The server keeps these lists; changing them here saves nothing. */
  friends: string[]
  incoming: string[]
  outgoing: string[]
  questsDone: { date: string; ids: string[] }
  claimedAchievements: string[]
  /** Achievements and costumes the student was already told about. */
  seenAchievementUnlocks: string[]
  seenCosmetics: string[]
  settings: Settings
  lastActive: string
}

/** What other students can see of each other. */
export interface StudentCard {
  id: string
  username: string
  displayName: string
  classId: ClassId | null
  avatar: UserData['profile']['avatar']
  level: number
  exp: number
  weeklyExp: number
  streak: number
  lastActiveAt: string
}

export interface FriendCircle {
  friends: StudentCard[]
  incoming: StudentCard[]
  outgoing: StudentCard[]
}

/** What the server puts in a page. Its C# twin is PageProps in Models/ViewModels. */
export interface MvcBootstrap {
  initialPage: string
  user: Account | null
  workspace: UserData | null
  authMode: 'signin' | 'signup' | null
  returnUrl: string | null
  initialTab: string | null
  forcedVariant: number | null
  redirectTo: string | null
  durationMs: number | null
}
