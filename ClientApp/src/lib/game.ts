import { LEVELS, type Level } from '../data/levels'
import { binarySearch, mergeSort } from './algorithms'
import { addDays, dayKey, daysBetween, today } from './dates'
import { uid } from './db'
import { tr, type Text } from './i18n'
import type {
  AttendanceStatus,
  Category,
  ClassId,
  FormulaPart,
  Intensity,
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
/** The longest a track can get. */
export const MAX_LEVELS = 30

export function stats(exp: number) {
  const level = Math.floor(exp / EXP_PER_LEVEL)
  return { level, hp: 5 + level * 2, mana: 3 + level, into: exp % EXP_PER_LEVEL, need: EXP_PER_LEVEL }
}

/** Journey levels that earn EXP per day. Later ones still count as done, but earn nothing. */
export const DAILY_EXP_LEVELS = 11

export const journeyLevelsDoneToday = (d: UserData) =>
  d.tracks.flatMap((t) => t.levels).filter((l) => l.done && l.completedAt && dayKey(new Date(l.completedAt)) === today()).length

export const CLASSES: Record<ClassId, { name: string; blurb: Text }> = {
  fighter: { name: 'Fighter', blurb: 'Charges head-first into every deadline.' },
  mage: { name: 'Mage', blurb: 'Channels focus into deep mastery.' },
  necromancer: { name: 'Necromancer', blurb: 'Revives forgotten topics before exams.' },
  archer: { name: 'Archer', blurb: 'Hits exam targets with sharp precision.' },
  rogue: { name: 'Rogue', blurb: 'Clears study quests with lightning sprints.' },
  paladin: { name: 'Paladin', blurb: 'Guards steady streaks and uplifts the party.' },
}

export const className = (id: string | null | undefined) =>
  id && id in CLASSES ? CLASSES[id as ClassId].name : tr('Adventurer')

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
    return binarySearch(table, ([min]) => pct >= min)?.[1] ?? '5.00'
  }
  return `${pct.toFixed(2)}%`
}

export const weightsTotal = (ws: { weight: number }[]) =>
  Math.round(ws.reduce((s, w) => s + (Number(w.weight) || 0), 0) * 100) / 100

/* ---------- Smart suggestions & daily quests ---------- */

export interface Suggestion {
  id: string
  kind: 'below' | 'score' | 'task'
  subjectId: string | null
  subject: string
  cue: string
  headline: string
  detail: string
  next: string
  minutes: number
  /** Title of the focus session it starts. */
  session: string
}

/** "“Lab report” is due tomorrow." */
export function dueText(title: string, days: number) {
  if (days < 0) return tr('“{title}” is overdue.', { title })
  if (days === 0) return tr('“{title}” is due today.', { title })
  if (days === 1) return tr('“{title}” is due tomorrow.', { title })
  return tr('“{title}” is due in {n} days.', { title, n: days })
}

export function suggestions(d: UserData): Suggestion[] {
  const st = d.settings
  if (!st.smartSuggestions) return []
  const out: Suggestion[] = []
  for (const s of d.subjects) {
    const g = subjectGrade(s)
    const target = s.goal ?? st.targetGoal
    const weakest = s.parts
      .flatMap((p) => p.categories)
      .map((c) => ({ c, avg: categoryAvg(c) }))
      .filter((x) => x.avg != null)
      .sort((a, b) => a.avg! - b.avg!)[0]
    const review = (focus: string) => tr('{subject} — {focus} Review', { subject: s.name, focus })
    if (st.suggestBelowTarget && g != null && g < target) {
      const focus = weakest?.c.name ?? tr('core topics')
      out.push({
        id: `below-${s.id}`,
        kind: 'below',
        subjectId: s.id,
        subject: s.name,
        cue: tr('BELOW TARGET'),
        headline: tr('{percent}% below target. Focus next study session on {focus}', { percent: (target - g).toFixed(2), focus }),
        detail: tr('Review your lowest {focus} results first, then redo one problem from each without notes.', { focus }),
        next: tr('Next step: Start the {subject} {focus} review daily quest.', { subject: s.code || s.name, focus }),
        minutes: st.focusMinutes,
        session: review(focus),
      })
    }
    if (st.suggestRequiredScore) {
      const req = requiredScore(s, target)
      const open = openItems(s)[0]?.category
      if (req != null && req > 0 && open && !out.some((o) => o.subjectId === s.id)) {
        out.push({
          id: `req-${s.id}`,
          kind: 'score',
          subjectId: s.id,
          subject: s.name,
          cue: tr('TARGET SCORE'),
          headline:
            req > 100
              ? tr('Your {target}% goal is out of reach this term—aim for your best on {item}', { target, item: open.name })
              : tr('Need {score}% of the points on upcoming {item} to stay on track for your {target}% goal', {
                  score: ceilScore(req),
                  item: open.name,
                  target,
                }),
          detail: tr('Start with previous mistakes, then practice a short mixed set without your notes.'),
          next: tr('Next step: Do one timed practice set.'),
          minutes: st.focusMinutes,
          session: review(open.name),
        })
      }
    }
  }
  if (st.suggestUpcoming) {
    for (const t of d.todos) {
      if (t.done) continue
      const days = daysBetween(today(), t.deadline)
      if (days < 0 || days > 7) continue
      const sub = d.subjects.find((s) => s.id === t.subjectId)
      out.push({
        id: `todo-${t.id}`,
        kind: 'task',
        subjectId: t.subjectId,
        subject: sub?.name ?? tr('Personal'),
        cue: days === 0 ? tr('DUE TODAY') : tr('UPCOMING'),
        headline: dueText(t.title, days),
        detail: tr('Break it into small steps and finish the hardest part first. Intensity: {intensity}.', {
          intensity: tr(INTENSITIES[t.intensity]),
        }),
        next: tr('Next step: Start a focus session on this task.'),
        minutes: t.intensity === 'heavy' ? 50 : t.intensity === 'medium' ? 25 : 15,
        session: t.title,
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
    title: s.session,
    subject: s.subject,
    minutes: s.minutes,
  }))
  const fill: Quest[] = d.subjects.map((s) => ({
    id: `study-${s.id}`,
    title: tr('{subject} — Study session', { subject: s.name }),
    subject: s.code || s.name,
    minutes: d.settings.focusMinutes,
  }))
  const generic: Quest = {
    id: 'focus-general',
    title: tr('Deep focus sprint'),
    subject: tr('Any subject'),
    minutes: d.settings.focusMinutes,
  }
  const seen = new Set<string>()
  return [...fromSuggestions, ...fill, generic]
    .filter((q) => (seen.has(q.id) ? false : (seen.add(q.id), true)))
    .slice(0, d.settings.questsPerDay)
}

/* ---------- Journey Tracks ---------- */

const TEMPLATES: [Text, Text][] = [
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

/** The name a student gave a file, or the file's own name without its extension. */
const fileTitle = (f: { name: string; label?: string | null }) => f.label?.trim() || f.name.replace(/\.[^.]+$/, '')

export function generateTrack(
  subject: Subject,
  topic: string,
  files: { name: string; label?: string | null }[],
  count = DEFAULT_LEVELS,
  takenMaps: number[] = [],
): Track {
  const t = topic.trim() || subject.name
  const levels: TrackLevel[] = []
  const regular = Math.min(Math.max(count, 2), MAX_LEVELS) - 1
  const fileLevels = files
    .slice(0, Math.max(0, regular - 2))
    .map((f) => ({
      title: tr('Study: {file}', { file: fileTitle(f) }),
      task: tr('Read through {file} and submit 3 key takeaways from the lesson', { file: fileTitle(f) }),
    }))
  const tpl = TEMPLATES.map(([a, b]) => ({ title: `${t} · ${tr(a)}`, task: tr(b) }))
  const pool = [tpl[0], ...fileLevels, ...tpl.slice(1)]
  for (let i = 0; i < regular; i++) {
    const { title, task } = pool[i % pool.length]
    const round = Math.floor(i / pool.length) + 1
    levels.push({ id: uid(), title: round > 1 ? `${title} (${round})` : title, task, done: false, files: [] })
  }
  levels.push({
    id: uid(),
    title: tr('{topic} Mastery Check', { topic: t }),
    task: tr('Upload your final work and lesson sources to conquer the castle'),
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

/** Renames a track, along with the levels that are named after its topic. */
export function renameTrack(track: Track, topic: string) {
  for (const l of track.levels) {
    if (l.title.startsWith(`${track.topic} `)) l.title = topic + l.title.slice(track.topic.length)
  }
  track.topic = topic
  track.title = topic
}

const ROAD = LEVELS.slice(0, -1)
const CASTLE = LEVELS[LEVELS.length - 1]
/** Length of the shortest stretch between two spots, times the number of stretches. */
const TIGHTEST_ROAD = 3700

/** Where a level stands. With more levels than spots on the map, they spread out along the road between the spots. */
function roadSpot(i: number, count: number): Level {
  if (count <= ROAD.length) return ROAD[i]
  const at = (i * (ROAD.length - 1)) / (count - 1)
  const from = ROAD[Math.floor(at)]
  const to = ROAD[Math.ceil(at)]
  const size = Math.min(ROAD[0].size, TIGHTEST_ROAD / (count - 1))
  const between = (a: number, b: number) => a + (b - a) * (at % 1)
  return {
    ...ROAD[i % ROAD.length],
    stage: ROAD[Math.round(at)].stage,
    size,
    x: between(from.x + from.size / 2, to.x + to.size / 2) - size / 2,
    y: between(from.y + from.size / 2, to.y + to.size / 2) - size / 2,
  }
}

export function trackToLevels(track: Track): Level[] {
  const n = track.levels.length
  return track.levels.map((tl, i) => {
    const final = i === n - 1
    return {
      ...(final ? CASTLE : roadSpot(i, n - 1)),
      id: i + 1,
      heading: final ? tr('FINAL STAGE:') : tr('LEVEL {n}:', { n: i + 1 }),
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
  let day = today()
  if (!heatmap[day]) day = addDays(day, -1)
  while (heatmap[day]) {
    n++
    day = addDays(day, -1)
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

export interface Cosmetic {
  kind: CosmeticKind
  /** Place in the HAIR or CLOTHES list. */
  index: number
}

/** Costumes that stay locked until an achievement is earned. Everything else is free. */
const COSMETIC_UNLOCKS: (Cosmetic & { achievement: string })[] = [
  { kind: 'hair', index: 4, achievement: 'first-step' },
  { kind: 'hair', index: 5, achievement: 'knowledge-seeker' },
  { kind: 'hair', index: 6, achievement: 'consistency' },
  { kind: 'hair', index: 7, achievement: 'castle' },
  { kind: 'clothes', index: 4, achievement: 'master-of-tasks' },
  { kind: 'clothes', index: 5, achievement: 'scholar' },
  { kind: 'clothes', index: 6, achievement: 'high-achiever' },
  { kind: 'clothes', index: 7, achievement: 'level5' },
]

export const cosmeticKey = (c: Cosmetic) => `${c.kind}:${c.index}`

/** The achievement that unlocks a costume, or null when it is free. */
export function cosmeticSource(all: UserData, kind: CosmeticKind, index: number): Achievement | null {
  const rule = COSMETIC_UNLOCKS.find((u) => u.kind === kind && u.index === index)
  return achievements(all).find((a) => a.id === rule?.achievement) ?? null
}

export const isCosmeticUnlocked = (all: UserData, kind: CosmeticKind, index: number) =>
  cosmeticSource(all, kind, index)?.earned ?? true

/** The costume that comes with an achievement. */
export const cosmeticOf = (achievement: string): Cosmetic | null =>
  COSMETIC_UNLOCKS.find((u) => u.achievement === achievement) ?? null

/** Unlocked costumes the student has not seen yet. */
export function newCosmetics(all: UserData): Cosmetic[] {
  const earned = new Set(achievements(all).filter((a) => a.earned).map((a) => a.id))
  return COSMETIC_UNLOCKS.filter((u) => earned.has(u.achievement) && !all.seenCosmetics.includes(cosmeticKey(u)))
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
    name: Text,
    desc: Text,
    icon: string,
    current: number,
    target: number,
    expReward: number,
  ): Achievement => ({
    id,
    name: tr(name),
    desc: tr(desc),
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
  const s = subjects.find((x) => x.id === id)
  return s ? s.code || s.name : tr('Personal')
}

let confirmOn = true
export const setConfirmPrompts = (on: boolean) => (confirmOn = on)
export const confirmDelete = (what: string) => !confirmOn || window.confirm(tr('Delete {what}? This can’t be undone.', { what }))

export const INTENSITIES: Record<Intensity, Text> = { light: 'Light', medium: 'Medium', heavy: 'Heavy' }

const INTENSITY_ORDER = { heavy: 0, medium: 1, light: 2 }

export const sortTodos = (ts: Todo[], by: 'due' | 'intensity' = 'due') =>
  mergeSort(
    ts,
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
