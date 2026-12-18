import { LEVELS, type Level } from '../data/levels'
import { dayKey, getUserTimeZone, today, uid } from './db'
import type { Category, Settings, Subject, Todo, Track, TrackLevel, UserData } from './types'

export const EXP_PER_LEVEL = 10
export const LEVEL_EXP = 4
export const FINAL_EXP = 7
/** Number of visual map slots. Tracks may contain more than this many milestones. */
export const MAX_LEVELS = LEVELS.length
/** Users may keep adding milestones after the 11th task; XP stops after 11/day. */
export const MAX_TRACK_LEVELS = 30
export const JOURNEY_DAILY_XP_TASK_LIMIT = 11

export interface JourneyFileInput {
  name: string
  /** Optional human-friendly name used for milestone titles. */
  label?: string
}

/** Prefer the user-supplied display name; fall back to a cleaned file name. */
export const fileDisplayName = (file: JourneyFileInput) => {
  const clean = file.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim()
  return (file.label ?? '').trim() || clean || 'Study material'
}

/** Journey XP is capped per day, but every milestone can still be completed. */
export function journeyXpForCompletion(d: UserData, amount: number): number {
  const key = today()
  const completedToday = d.tracks.reduce(
    (n, t) =>
      n + t.levels.filter((l) => l.done && l.completedAt && dayKey(new Date(l.completedAt)) === key).length,
    0,
  )
  // The current milestone is already marked done, so 11 completed today still
  // earns XP; the 12th (and later) milestone only advances the journey.
  return completedToday <= JOURNEY_DAILY_XP_TASK_LIMIT ? amount : 0
}

/** Calendar-day difference from today in the user's selected IANA time zone. */
export function daysUntil(deadline: string): number {
  const zone = getUserTimeZone()
  const value = /^\d{4}-\d{2}-\d{2}$/.test(deadline) ? deadline : dayKey(new Date(deadline), zone)
  const a = Date.parse(`${today(zone)}T00:00:00Z`)
  const b = Date.parse(`${value}T00:00:00Z`)
  return Math.round((b - a) / 86400000)
}

export function stats(exp: number) {
  const level = Math.floor(exp / EXP_PER_LEVEL)
  return { level, hp: 5 + level * 2, mana: 3 + level, into: exp % EXP_PER_LEVEL, need: EXP_PER_LEVEL }
}

export const CLASSES = {
  fighter: { name: 'Fighter', blurb: 'Charges head-first into every deadline.' },
  mage: { name: 'Mage', blurb: 'Channels focus into deep mastery.' },
  necromancer: { name: 'Necromancer', blurb: 'Revives forgotten topics before exams.' },
  archer: { name: 'Archer', blurb: 'Hits exam targets with sharp precision.' },
  rogue: { name: 'Rogue', blurb: 'Clears study quests with lightning sprints.' },
  paladin: { name: 'Paladin', blurb: 'Guards steady streaks and uplifts the party.' },
} as const

export const className = (id: string | null | undefined) =>
  id && id in CLASSES ? CLASSES[id as keyof typeof CLASSES].name : 'Adventurer'

/* ---------- Grades ---------- */

export const categoryAvg = (c: Category) => {
  const total = c.scores.reduce((s, x) => s + x.total, 0)
  return total > 0 ? (c.scores.reduce((s, x) => s + x.score, 0) / total) * 100 : null
}

const isAttendance = (c: Category) => /attend/i.test(c.name)

export function attendanceRate(s: Subject): number | null {
  if (!s.attendance.length) return null
  const pts = s.attendance.reduce((p, a) => p + (a.status === 'present' ? 1 : a.status === 'late' ? 0.5 : 0), 0)
  return (pts / s.attendance.length) * 100
}

/** Normalized running average: categories without grades yet don't pull the average down. */
export function subjectGrade(s: Subject): number | null {
  let w = 0
  let sum = 0
  for (const c of s.categories) {
    const avg = isAttendance(c) ? attendanceRate(s) : categoryAvg(c)
    if (avg == null) continue
    w += c.weight
    sum += avg * c.weight
  }
  return w > 0 ? sum / w : null
}

export function overallAverage(subjects: Subject[]): number | null {
  const graded = subjects.map((s) => ({ g: subjectGrade(s), u: s.units || 1 })).filter((x) => x.g != null)
  const units = graded.reduce((a, x) => a + x.u, 0)
  return units ? graded.reduce((a, x) => a + x.g! * x.u, 0) / units : null
}

export function highestGrade(subjects: Subject[]): number | null {
  const vals = subjects.map((s) => subjectGrade(s)).filter((g): g is number => g != null)
  return vals.length ? Math.max(...vals) : null
}

export function requiredScore(s: Subject, target: number): number | null {
  let gradedW = 0
  let sum = 0
  let openW = 0
  for (const c of s.categories) {
    const avg = isAttendance(c) ? attendanceRate(s) : categoryAvg(c)
    if (avg == null) openW += c.weight
    else {
      gradedW += c.weight
      sum += avg * c.weight
    }
  }
  if (openW <= 0) return null
  return (target * (gradedW + openW) - sum) / openW
}

export function formatGrade(pct: number | null, system: Settings['gradeSystem']) {
  if (pct == null) return '—'
  if (system === 'gpa4') return Math.max(0, Math.min(4, ((pct - 60) / 40) * 4)).toFixed(2)
  if (system === 'ph') {
    const table: [number, string][] = [
      [97, '1.00'],
      [94, '1.25'],
      [91, '1.50'],
      [88, '1.75'],
      [85, '2.00'],
      [82, '2.25'],
      [79, '2.50'],
      [76, '2.75'],
      [75, '3.00'],
    ]
    return table.find(([min]) => pct >= min)?.[1] ?? '5.00'
  }
  return `${pct.toFixed(1)}%`
}

export const weightsTotal = (ws: { weight: number }[]) => ws.reduce((s, w) => s + (Number(w.weight) || 0), 0)

/* ---------- Smart suggestions & daily quests ---------- */

export interface Suggestion {
  id: string
  subjectId: string | null
  subject: string
  cue: string
  headline: string
  detail: string
  next: string
  minutes: number
  focus: string
}

export function suggestions(d: UserData): Suggestion[] {
  const st = d.settings
  if (!st.smartSuggestions) return []
  const out: Suggestion[] = []
  for (const s of d.subjects) {
    const g = subjectGrade(s)
    const target = s.goal ?? st.targetGoal
    const weakest = [...s.categories]
      .map((c) => ({ c, avg: categoryAvg(c) }))
      .filter((x) => x.avg != null)
      .sort((a, b) => a.avg! - b.avg!)[0]
    if (st.suggestBelowTarget && g != null && g < target) {
      const focus = weakest?.c.name ?? 'core topics'
      out.push({
        id: `below-${s.id}`,
        subjectId: s.id,
        subject: s.name,
        cue: 'BELOW TARGET',
        headline: `${(target - g).toFixed(1)}% below target. Focus next study session on ${focus}`,
        detail: `Review your lowest ${focus.toLowerCase()} results first, then redo one problem from each without notes.`,
        next: `Next step: Start the ${s.code || s.name} ${focus} review daily quest.`,
        minutes: st.focusMinutes,
        focus,
      })
    }
    if (st.suggestRequiredScore) {
      const req = requiredScore(s, target)
      const open = s.categories.find((c) => !c.scores.length && !isAttendance(c))
      if (req != null && open && !out.some((o) => o.subjectId === s.id)) {
        out.push({
          id: `req-${s.id}`,
          subjectId: s.id,
          subject: s.name,
          cue: 'TARGET SCORE',
          headline:
            req > 100
              ? `Your ${target}% goal is out of reach this term—aim for your best on ${open.name}`
              : `Need ${Math.max(0, Math.ceil(req))}% on upcoming ${open.name} to stay on track for your ${target}% goal`,
          detail: 'Start with previous mistakes, then practice a short mixed set without your notes.',
          next: 'Next step: Do one timed practice set.',
          minutes: st.focusMinutes,
          focus: open.name,
        })
      }
    }
  }
  if (st.suggestUpcoming) {
    for (const t of d.todos) {
      if (t.done) continue
      const days = daysUntil(t.deadline)
      if (days < 0 || days > 7) continue
      const sub = d.subjects.find((s) => s.id === t.subjectId)
      out.push({
        id: `todo-${t.id}`,
        subjectId: t.subjectId,
        subject: sub?.name ?? 'Personal',
        cue: days === 0 ? 'DUE TODAY' : 'UPCOMING',
        headline: `“${t.title}” is due ${days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`}.`,
        detail: `Break it into small steps and finish the hardest part first. Intensity: ${t.intensity}.`,
        next: 'Next step: Start a focus session on this task.',
        minutes: t.intensity === 'heavy' ? 50 : t.intensity === 'medium' ? 25 : 15,
        focus: t.title,
      })
    }
  }
  return out
}

export interface Quest {
  id: string
  title: string
  subject: string
  minutes: number
}

export function dailyQuests(d: UserData): Quest[] {
  const fromSuggestions = (d.settings.questPairing ? suggestions(d) : []).map((s) => ({
    id: s.id,
    title:
      s.cue === 'UPCOMING' || s.cue === 'DUE TODAY'
        ? s.headline.split('”')[0].replace('“', '')
        : `${s.subject} — ${s.focus} Review`,
    subject: s.subject,
    minutes: s.minutes,
  }))
  const fill: Quest[] = d.subjects.map((s) => ({
    id: `study-${s.id}`,
    title: `${s.name} — Study session`,
    subject: s.code || s.name,
    minutes: d.settings.focusMinutes,
  }))
  const generic: Quest = {
    id: 'focus-general',
    title: 'Deep focus sprint',
    subject: 'Any subject',
    minutes: d.settings.focusMinutes,
  }
  const seen = new Set<string>()
  return [...fromSuggestions, ...fill, generic]
    .filter((q) => (seen.has(q.id) ? false : (seen.add(q.id), true)))
    .slice(0, d.settings.questsPerDay)
}

/* ---------- Journey Tracks ---------- */

const TEMPLATES = [
  ['Foundations', 'Skim the overview and write 5 key terms in your own words'],
  ['Core Concepts', 'Summarize the main ideas clearly with examples'],
  ['Worked Examples', 'Re-solve two worked examples step by step'],
  ['Practice Set I', 'Answer practice questions without looking at notes'],
  ['Deep Dive', 'Explain the hardest concept in your own words with sources'],
  ['Practice Set II', 'Complete a mixed timed practice set'],
  ['Common Mistakes', 'List and correct your three most frequent errors'],
  ['Application', 'Apply the topic to a real problem or mini-project'],
  ['Review Sprint', 'Create review notes and run a focused revision pass'],
]

export const MAP_COUNT = 4

export function pickMap(taken: number[] = []) {
  const used = new Set(taken.map((i) => ((i % MAP_COUNT) + MAP_COUNT) % MAP_COUNT))
  const free = Array.from({ length: MAP_COUNT }, (_, i) => i).filter((i) => !used.has(i))
  const pool = free.length ? free : Array.from({ length: MAP_COUNT }, (_, i) => i)
  return pool[Math.floor(Math.random() * pool.length)]
}

export const DEFAULT_LEVELS = 7

export function generateTrack(
  subject: Subject,
  topic: string,
  files: JourneyFileInput[],
  count = DEFAULT_LEVELS,
  takenMaps: number[] = [],
): Track {
  const t = topic.trim() || subject.name
  const levels: TrackLevel[] = []
  const regular = Math.min(Math.max(count, 2), MAX_TRACK_LEVELS) - 1
  const fileLevels = files
    .slice(0, Math.max(0, regular - 2))
    .map((f) => {
      const label = fileDisplayName(f)
      return {
        title: `Study: ${label}`,
        task: `Read through ${label} and submit 3 key takeaways from the lesson`,
      }
    })
  const tpl = TEMPLATES.map(([a, b]) => ({ title: `${t} · ${a}`, task: b }))
  const pool = [tpl[0], ...fileLevels, ...tpl.slice(1)]
  for (let i = 0; i < regular; i++) {
    levels.push({ id: uid(), title: pool[i % pool.length].title, task: pool[i % pool.length].task, done: false, files: [] })
  }
  levels.push({
    id: uid(),
    title: `${t} Mastery Check`,
    task: 'Upload your final work and lesson sources to conquer the castle',
    done: false,
    files: [],
  })
  return {
    id: uid(),
    subjectId: subject.id,
    title: `${subject.code ? `${subject.code} : ` : ''}${subject.name}`.toUpperCase(),
    topic: t,
    mapIndex: pickMap(takenMaps),
    levels,
    materials: [],
    createdAt: new Date().toISOString(),
  }
}

/**
 * Renaming a track topic (or its subject title) must also rename the
 * generated milestone titles that were derived from the old name.
 */
export function renameTrack(track: Track, nextTopic: string, nextTitle?: string) {
  const oldTopic = track.topic
  const topic = nextTopic.trim()
  if (topic && topic !== oldTopic) {
    for (const level of track.levels) {
      if (level.title.startsWith(`${oldTopic} · `)) {
        level.title = `${topic} · ${level.title.slice(oldTopic.length + 3)}`
      } else if (level.title === `${oldTopic} Mastery Check`) {
        level.title = `${topic} Mastery Check`
      }
    }
    track.topic = topic
  }
  const title = nextTitle?.trim()
  if (title && title !== track.title) track.title = title
}

export function trackToLevels(track: Track): Level[] {
  const n = track.levels.length
  return track.levels.map((tl, i) => {
    const final = i === n - 1
    // Tracks may have more milestones than visual map slots; cycle the art,
    // reserving the castle slot for the final mastery check.
    const slot = final ? LEVELS[LEVELS.length - 1] : LEVELS[i % (LEVELS.length - 1)]
    return {
      ...slot,
      id: i + 1,
      heading: final ? 'FINAL STAGE:' : `LEVEL ${i + 1}:`,
      topic: tl.title.endsWith(':') ? tl.title : `${tl.title}:`,
      task: tl.task,
      exp: final ? FINAL_EXP : LEVEL_EXP,
      kind: 'upload',
    }
  })
}

/* ---------- Streaks & Figma-aligned Achievements ---------- */

export function streak(heatmap: Record<string, number>) {
  let n = 0
  // Walk 24h steps and let dayKey format in the selected IANA zone, so a
  // streak resets at the user's midnight rather than the browser's.
  let cursor = Date.now()
  if (!heatmap[dayKey(new Date(cursor))]) cursor -= 86400000
  while (heatmap[dayKey(new Date(cursor))]) {
    n++
    cursor -= 86400000
  }
  return n
}

export function weeklyExp(d: UserData) {
  const cutoff = Date.now() - 7 * 86400000
  return d.expLog.filter((e) => new Date(e.date).getTime() >= cutoff).reduce((s, e) => s + e.amount, 0)
}

export interface Achievement {
  id: string
  name: string
  desc: string
  icon: string
  current: number
  target: number
  expReward: number
  earned: boolean
  claimed: boolean
}

export function achievements(d: UserData): Achievement[] {
  const levelsDone = d.tracks.reduce((s, t) => s + t.levels.filter((l) => l.done).length, 0)
  const tracksDone = d.tracks.filter((t) => t.levels.length && t.levels.every((l) => l.done)).length
  const todosDone = d.todos.filter((t) => t.done).length
  const questsCount = d.activity.filter((a) => a.kind === 'quest').length
  const studySessions = levelsDone + questsCount
  const curStreak = streak(d.heatmap)
  const avg = Math.round(overallAverage(d.subjects) ?? 0)
  const lvl = stats(d.exp).level
  const claimed = new Set(d.claimedAchievements ?? [])
  const a = (f: string) => `/assets/${f}`

  const make = (
    id: string,
    name: string,
    desc: string,
    icon: string,
    current: number,
    target: number,
    expReward: number,
  ): Achievement => ({
    id,
    name,
    desc,
    icon,
    current: Math.min(current, target),
    target,
    expReward,
    earned: current >= target,
    claimed: claimed.has(id),
  })

  return [
    make('first-step', 'First Steps', 'Complete your first study task or journey level.', a('948ac.png'), levelsDone + todosDone + questsCount, 1, 3),
    make('knowledge-seeker', 'Knowledge Seeker', 'Complete 5 study sessions across quests or journey.', a('5dbd2.png'), studySessions, 5, 5),
    make('consistency', 'Consistency Matters', 'Maintain a 7-day study streak.', a('703a9.png'), curStreak, 7, 6),
    make('high-achiever', 'High Achiever', 'Reach a semester grade average of 90%.', a('trophy-c.png'), avg, 90, 8),
    make('master-of-tasks', 'Master of Tasks', 'Complete 10 to-do tasks or daily quests.', a('notebook-c.png'), todosDone + questsCount, 10, 6),
    make('castle', 'Castle Conqueror', 'Finish an entire Gradey Journey track.', a('bb604.png'), tracksDone, 1, 10),
    make('scholar', 'Course Collector', 'Track at least 3 subjects this semester.', a('c9275.png'), d.subjects.length, 3, 4),
    make('social', 'Study Buddy', 'Connect with your first friend in Study Circle.', a('star-c.png'), d.friends.length, 1, 3),
    make('level5', 'Rising Star', 'Reach adventurer Level 5.', a('bb604.png'), lvl, 5, 8),
  ]
}

export const subjectLabel = (subjects: Subject[], id: string | null) => {
  if (!id) return 'Personal'
  const s = subjects.find((x) => x.id === id)
  return s ? s.code || s.name : 'Personal'
}

let confirmOn = true
export const setConfirmPrompts = (on: boolean) => (confirmOn = on)
export const confirmDelete = (what: string) => !confirmOn || window.confirm(`Delete ${what}? This can't be undone.`)

let dateFmt: Settings['dateFormat'] = 'mdy-short'
export const setDateFormat = (f: Settings['dateFormat']) => (dateFmt = f)

export const formatDate = (iso: string) => {
  const d = new Date(iso.length === 10 ? `${iso}T00:00:00` : iso)
  const dd = String(d.getDate()).padStart(2, '0')
  const mm = String(d.getMonth() + 1).padStart(2, '0')
  if (dateFmt === 'mm/dd/yyyy') return `${mm}/${dd}/${d.getFullYear()}`
  if (dateFmt === 'dd/mm/yyyy') return `${dd}/${mm}/${d.getFullYear()}`
  if (dateFmt === 'yyyy-mm-dd') return `${d.getFullYear()}-${mm}-${dd}`
  return `${d.toLocaleString('en-US', { month: 'short' })}. ${d.getDate()}, ${d.getFullYear()}`
}

export const sortTodos = (ts: Todo[]) => [...ts].sort((a, b) => a.deadline.localeCompare(b.deadline))

export const EMBLEMS = ['/assets/dbda441197f72878.svg', '/assets/281d8a5d6ff4893b.svg', '/assets/240cd2da36087e80.svg']
export const EMBLEM_SIZES = [52, 60, 56]
export const CARD_TONES = [
  { bg: '#FDEEC7', border: '#E4CB93', accent: '#F77D31' },
  { bg: '#E8EDD8', border: '#CBD5B6', accent: '#286947' },
  { bg: '#EFE6F7', border: '#D9CBE4', accent: '#7C54A8' },
]
