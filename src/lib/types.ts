export type ClassId = 'fighter' | 'mage' | 'necromancer' | 'archer' | 'rogue' | 'paladin'
export type Intensity = 'light' | 'medium' | 'heavy'
export type Page =
  | 'landing'
  | 'auth'
  | 'class'
  | 'home'
  | 'journey'
  | 'profile'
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
  passwordHash: string
  createdAt: string
}

export interface FileMeta {
  id: string
  name: string
  /** Optional user-supplied display name, used for milestone titles. */
  label?: string
  size: number
  type: string
  /** Legacy inline copy (older uploads). New uploads keep their contents in IndexedDB. */
  dataUrl?: string
  /** Contents saved in the IndexedDB file store under `id`. */
  stored?: boolean
  addedAt: string
}

export interface ScoreEntry {
  id: string
  label: string
  score: number
  total: number
}

export interface Category {
  id: string
  name: string
  weight: number
  scores: ScoreEntry[]
}

export type AttendanceStatus = 'present' | 'late' | 'absent'

export interface Subject {
  id: string
  name: string
  code: string
  units: number
  /** Per-subject target goal (%); falls back to the semester goal. */
  goal?: number
  categories: Category[]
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
  // General · Notifications & Reminders
  notifyDeadline: boolean
  notifyExam: boolean
  notifyQuests: boolean
  notifyAchievements: boolean
  notifyLowGrade: boolean
  desktopNotifications: boolean
  emailNotifications: boolean
  // General · Language & Region
  language: string
  timeZone: string
  dateFormat: 'mdy-short' | 'mm/dd/yyyy' | 'dd/mm/yyyy' | 'yyyy-mm-dd'
  // General · Application Behavior
  startupPage: 'home' | 'journey' | 'grades' | 'profile'
  completedDisplay: 'history' | 'strike'
  autoCalc: boolean
  autoCheckQuests: boolean
  persistentTimer: boolean
  keyboardShortcuts: boolean
  confirmPrompts: boolean
  // Academic
  gradeSystem: 'percent' | 'gpa4' | 'ph'
  defaultWeights: { name: string; weight: number }[]
  semesterLabel: string
  schoolYear: string
  targetGoal: number
  passingGrade: number
  smartSuggestions: boolean
  suggestBelowTarget: boolean
  suggestUpcoming: boolean
  suggestRequiredScore: boolean
  questPairing: boolean
  // Pomodoro
  focusMinutes: number
  shortBreak: number
  longBreak: number
  autoStartBreaks: boolean
  timerSound: boolean
  // Quests & EXP
  questsPerDay: number
  questExp: number
  expPopups: boolean
  streakReminders: boolean
  // Cosmetic
  cloudTransitions: boolean
  ambientMotion: boolean
  confetti: boolean
}

export interface UserData {
  profile: {
    displayName: string
    classId: ClassId | null
    bio: string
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
  friends: string[]
  incoming: string[]
  outgoing: string[]
  questsDone: { date: string; ids: string[] }
  settings: Settings
  lastActive: string
}
