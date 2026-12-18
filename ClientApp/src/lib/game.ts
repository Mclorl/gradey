import { LEVELS, type Level } from '../data/levels'
import { dayKey, today, uid } from './db'
import type {
  AttendanceStatus,
  Category,
  FormulaPart,
  ScoreEntry,
  Settings,
  Subject,
  Todo,
  Track,
  TrackLevel,
  UserData,
} from './types'

export const EXP_PER_LEVEL = 10
export const LEVEL_EXP = 4
export const FINAL_EXP = 7
export const MAX_LEVELS = LEVELS.length

export function stats(exp: number) {
  const level = Math.floor(exp / EXP_PER_LEVEL)
  return { level, hp: 5 + level * 2, mana: 3 + level, into: exp % EXP_PER_LEVEL, need: EXP_PER_LEVEL }
}

export const DAILY_JOURNEY_TASK_LIMIT = 11

export const journeyTasksDoneToday = (d: UserData) =>
  d.tracks.flatMap((t) => t.levels).filter((l) => l.done && l.completedAt && dayKey(new Date(l.completedAt)) === today()).length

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

/** Weighted mean of what has a grade so far, so work that isn't graded yet doesn't pull it down. */
function weightedMean(items: { grade: number | null; weight: number }[]): number | null {
  const graded = items.filter((x) => x.grade != null)
  const total = graded.reduce((a, x) => a + x.weight, 0)
  return total > 0 ? graded.reduce((a, x) => a + x.grade! * x.weight, 0) / total : null
}

const round2 = (n: number | null) => (n == null ? null : Math.round(n * 100) / 100)

/** Every score counts from a base of 50: zero earns 50% and a perfect score earns 100%. */
const onBase50 = (score: number, total: number) => (score / total) * 50 + 50

export const categoryAvg = (c: Category) =>
  weightedMean(c.scores.map((x) => ({ grade: x.score != null && x.total > 0 ? onBase50(x.score, x.total) : null, weight: 1 })))

export const isAttendance = (c: { name: string }) => /attend/i.test(c.name)

export const DEFAULT_ATTENDANCE: Record<AttendanceStatus, number> = { present: 100, late: 50, absent: 0 }

/** Average of the logged classes out of 100, before base 50. */
export function attendanceRate(s: Subject, c?: Category): number | null {
  if (!s.attendance.length) return null
  const worth = c?.attendanceWeights ?? DEFAULT_ATTENDANCE
  return s.attendance.reduce((a, x) => a + worth[x.status], 0) / s.attendance.length
}

export function categoryGrade(s: Subject, c: Category): number | null {
  if (!isAttendance(c)) return categoryAvg(c)
  const rate = attendanceRate(s, c)
  return rate == null ? null : onBase50(rate, 100)
}

export const partGrade = (s: Subject, p: FormulaPart) =>
  weightedMean(p.categories.map((c) => ({ grade: categoryGrade(s, c), weight: c.weight })))

const formulaGrade = (s: Subject) => weightedMean(s.parts.map((p) => ({ grade: partGrade(s, p), weight: p.weight })))

export const subjectGrade = (s: Subject) => round2(formulaGrade(s))

export const overallAverage = (subjects: Subject[]) =>
  round2(weightedMean(subjects.map((s) => ({ grade: subjectGrade(s), weight: s.units || 1 }))))

export function highestGrade(subjects: Subject[]): number | null {
  const vals = subjects.map((s) => subjectGrade(s)).filter((g): g is number => g != null)
  return vals.length ? Math.max(...vals) : null
}

/** What is left to grade. A category without items counts as one; attendance only counts once logged. */
export function openItems(s: Subject): { category: Category; entry?: ScoreEntry }[] {
  return s.parts
    .filter((p) => p.weight > 0)
    .flatMap((p) => p.categories)
    .filter((c) => c.weight > 0 && !isAttendance(c))
    .flatMap((category) =>
      category.scores.length
        ? category.scores.filter((x) => x.score == null).map((entry) => ({ category, entry }))
        : [{ category }],
    )
}

/** The percent of points every open item must earn for the subject to end on `target`. */
export function requiredScore(s: Subject, target: number): number | null {
  const endingWith = (pct: number) =>
    formulaGrade({
      ...s,
      parts: s.parts.map((p) => ({
        ...p,
        categories: p.categories.map((c) => ({
          ...c,
          scores: (c.scores.length ? c.scores : [{ id: '', label: '', score: null, total: 100 }]).map((x) =>
            x.score == null ? { ...x, score: (x.total * pct) / 100 } : x,
          ),
        })),
      })),
    })
  const low = endingWith(0)
  const high = endingWith(100)
  if (low == null || high == null || high <= low) return null
  return Math.round(((target - low) / (high - low)) * 1e6) / 1e4
}

/** Rounds a needed score up, ignoring floating-point dust such as 42.0000001. */
export const ceilScore = (n: number) => Math.ceil(n - 1e-4)

/** What the last ungraded item needs for a passing grade, while that is still needed and possible. */
export function passingAlert(s: Subject, passing: number): { label: string; percent: number; points?: number; total?: number } | null {
  const open = openItems(s)
  const need = open.length === 1 ? requiredScore(s, passing) : null
  if (need == null || need <= 0 || need > 100) return null
  const { category, entry } = open[0]
  return {
    label: entry?.label ?? category.name,
    percent: ceilScore(need),
    ...(entry && { points: ceilScore((need * entry.total) / 100), total: entry.total }),
  }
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
  return `${pct.toFixed(2)}%`
}

export const weightsTotal = (ws: { weight: number }[]) =>
  Math.round(ws.reduce((s, w) => s + (Number(w.weight) || 0), 0) * 100) / 100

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
  const now = new Date(today())
  for (const s of d.subjects) {
    const g = subjectGrade(s)
    const target = s.goal ?? st.targetGoal
    const weakest = s.parts
      .flatMap((p) => p.categories)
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
        headline: `${(target - g).toFixed(2)}% below target. Focus next study session on ${focus}`,
        detail: `Review your lowest ${focus.toLowerCase()} results first, then redo one problem from each without notes.`,
        next: `Next step: Start the ${s.code || s.name} ${focus} review daily quest.`,
        minutes: st.focusMinutes,
        focus,
      })
    }
    if (st.suggestRequiredScore) {
      const req = requiredScore(s, target)
      const open = openItems(s)[0]?.category
      if (req != null && req > 0 && open && !out.some((o) => o.subjectId === s.id)) {
        out.push({
          id: `req-${s.id}`,
          subjectId: s.id,
          subject: s.name,
          cue: 'TARGET SCORE',
          headline:
            req > 100
              ? `Your ${target}% goal is out of reach this term—aim for your best on ${open.name}`
              : `Need ${ceilScore(req)}% of the points on upcoming ${open.name} to stay on track for your ${target}% goal`,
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
      const days = Math.round((new Date(t.deadline).getTime() - now.getTime()) / 86400000)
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
  files: { name: string }[],
  count = DEFAULT_LEVELS,
  takenMaps: number[] = [],
): Track {
  const t = topic.trim() || subject.name
  const levels: TrackLevel[] = []
  const regular = Math.min(Math.max(count, 2), MAX_LEVELS) - 1
  const fileLevels = files
    .slice(0, Math.max(0, regular - 2))
    .map((f) => ({
      title: `Study: ${f.name.replace(/\.[^.]+$/, '')}`,
      task: `Read through ${f.name} and submit 3 key takeaways from the lesson`,
    }))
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

export function trackToLevels(track: Track): Level[] {
  const n = track.levels.length
  return track.levels.map((tl, i) => {
    const final = i === n - 1
    const slot = final ? LEVELS[LEVELS.length - 1] : LEVELS[i]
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
  const d = new Date()
  if (!heatmap[dayKey(d)]) d.setDate(d.getDate() - 1)
  while (heatmap[dayKey(d)]) {
    n++
    d.setDate(d.getDate() - 1)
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

export type CosmeticKind = 'hair' | 'clothes'
export interface CosmeticUnlock {
  kind: CosmeticKind
  index: number
  achievementIds: string[]
}

export const COSMETIC_UNLOCKS: CosmeticUnlock[] = [
  { kind: 'hair', index: 4, achievementIds: ['first-step'] },
  { kind: 'hair', index: 5, achievementIds: ['knowledge-seeker'] },
  { kind: 'hair', index: 6, achievementIds: ['consistency'] },
  { kind: 'hair', index: 7, achievementIds: ['castle'] },
  { kind: 'clothes', index: 4, achievementIds: ['master-of-tasks'] },
  { kind: 'clothes', index: 5, achievementIds: ['scholar'] },
  { kind: 'clothes', index: 6, achievementIds: ['high-achiever'] },
  { kind: 'clothes', index: 7, achievementIds: ['level5'] },
]

export const cosmeticKey = (kind: CosmeticKind, index: number) => `${kind}:${index}`

export function cosmeticUnlockFor(kind: CosmeticKind, index: number) {
  return COSMETIC_UNLOCKS.find((u) => u.kind === kind && u.index === index) ?? null
}

export function isCosmeticUnlocked(d: UserData, kind: CosmeticKind, index: number) {
  const rule = cosmeticUnlockFor(kind, index)
  if (!rule) return true
  const earned = new Set(achievements(d).filter((a) => a.earned).map((a) => a.id))
  return rule.achievementIds.every((id) => earned.has(id))
}

export function cosmeticUnlockText(d: UserData, kind: CosmeticKind, index: number) {
  const rule = cosmeticUnlockFor(kind, index)
  if (!rule) return ''
  const byId = new Map(achievements(d).map((a) => [a.id, a]))
  const names = rule.achievementIds.map((id) => byId.get(id)?.name ?? id)
  return names.length === 1 ? `Unlock by completing: ${names[0]}` : `Unlock by completing: ${names.join(', ')}`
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

const INTENSITY_ORDER = { heavy: 0, medium: 1, light: 2 }

export const sortTodos = (ts: Todo[], by: 'due' | 'intensity' = 'due') =>
  [...ts].sort(
    (a, b) =>
      (by === 'intensity' ? INTENSITY_ORDER[a.intensity] - INTENSITY_ORDER[b.intensity] : 0) || a.deadline.localeCompare(b.deadline),
  )

export const EMBLEMS = ['/assets/dbda441197f72878.svg', '/assets/281d8a5d6ff4893b.svg', '/assets/240cd2da36087e80.svg']
export const EMBLEM_SIZES = [52, 60, 56]
export const CARD_TONES = [
  { bg: '#FDEEC7', border: '#E4CB93', accent: '#F77D31' },
  { bg: '#E8EDD8', border: '#CBD5B6', accent: '#286947' },
  { bg: '#EFE6F7', border: '#D9CBE4', accent: '#7C54A8' },
]
