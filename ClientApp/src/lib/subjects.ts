import { defaultSettings, uid } from './db'
import { weightsTotal } from './game'
import type { Text } from './i18n'
import type { Category, FormulaKind, FormulaPart, Grading, ScoreEntry, Settings, Subject, UserData } from './types'

/* ---------- Grading formulas ---------- */

export const FORMULAS: Record<FormulaKind, Text> = {
  minor: 'Minor 70/30',
  major: 'Major 60/40',
  custom: 'Custom',
}
export const MAX_PARTS = 3

const PRESET_PARTS = ['Class Standing', 'Exam']
const PRESET_WEIGHTS = { minor: [70, 30], major: [60, 40] }
const isExam = (c: Category) => /exam(?!ple)|prelim|midterm|finals/i.test(c.name)

export const newCategory = (weight = 100): Category => ({ id: uid(), name: '', weight, scores: [] })
export const newPart = (weight: number): FormulaPart => ({ id: uid(), name: '', weight, categories: [newCategory()] })

/** Scales weights to whole percentages that add up to exactly 100. */
export function balanceWeights<T extends { weight: number }>(rows: T[]): T[] {
  const total = weightsTotal(rows)
  let sum = 0
  let used = 0
  return rows.map((r) => {
    sum += total > 0 ? (r.weight / total) * 100 : 100 / rows.length
    const weight = Math.round(sum) - used
    used += weight
    return { ...r, weight }
  })
}

/** A copy to start a subject from, with its own ids and no scores. */
export const freshGrading = (g: Grading): Grading => ({
  formula: g.formula,
  parts: g.parts.map((p) => ({ ...p, id: uid(), categories: p.categories.map((c) => ({ ...c, id: uid(), scores: [] })) })),
})

/**
 * Changes the formula and keeps the categories with their scores. Minor and Major need a class standing
 * and an exam part, so categories arranged any other way are sorted into those two by name.
 */
export function withFormula(g: Grading, formula: FormulaKind): Grading {
  if (formula === 'custom') return { formula, parts: g.parts }
  let parts = g.parts
  if (parts.map((p) => p.name).join() !== PRESET_PARTS.join()) {
    const all = parts.flatMap((p) => p.categories.map((c) => ({ ...c, weight: (c.weight * p.weight) / 100 })))
    const spare = freshGrading(defaultSettings().defaultGrading)
    parts = spare.parts.map((p, i) => {
      const mine = all.filter((c) => isExam(c) === (i === 1))
      return mine.length ? { ...p, categories: balanceWeights(mine) } : p
    })
  }
  return { formula, parts: parts.map((p, i) => ({ ...p, weight: PRESET_WEIGHTS[formula][i] })) }
}

const complete = (rows: { name: string; weight: number }[]) => weightsTotal(rows) === 100 && rows.every((r) => r.name.trim())
export const gradingValid = (g: Grading) => complete(g.parts) && g.parts.every((p) => complete(p.categories))

/** A formula from the form, ready to save. */
export const cleanGrading = (g: Grading, scoresOf: (categoryId: string) => ScoreEntry[] = () => []): Grading => ({
  formula: g.formula,
  parts: g.parts.map((p) => ({
    ...p,
    name: p.name.trim(),
    categories: p.categories.map((c) => ({ ...c, name: c.name.trim(), scores: scoresOf(c.id) })),
  })),
})

/** Gives a subject a formula. Its recorded scores stay with their category, whichever part that is in now. */
export function setGrading(s: Subject, g: Grading) {
  const categories = s.parts.flatMap((p) => p.categories)
  Object.assign(s, cleanGrading(g, (id) => categories.find((c) => c.id === id)?.scores ?? []))
}

/* ---------- Subjects ---------- */

export function newSubject(name: string, code: string, settings: Settings, units = 3): Subject {
  return {
    id: uid(),
    name: name.trim(),
    code: code.trim().toUpperCase(),
    units,
    ...freshGrading(settings.defaultGrading),
    attendance: [],
    createdAt: new Date().toISOString(),
  }
}

export function removeSubject(d: UserData, id: string) {
  const s = d.subjects.find((x) => x.id === id)
  d.subjects = d.subjects.filter((x) => x.id !== id)
  d.tracks = d.tracks.filter((t) => t.subjectId !== id)
  if (d.activeTrackId && !d.tracks.some((t) => t.id === d.activeTrackId)) d.activeTrackId = d.tracks[0]?.id ?? null
  d.todos.forEach((t) => t.subjectId === id && (t.subjectId = null))
  return s
}

export function nextSemester(label: string, now = new Date()) {
  // January to May belong to the school year that opened the year before.
  const start = now.getFullYear() - (now.getMonth() < 5 ? 1 : 0)
  return {
    label: /^1/.test(label) ? '2nd Semester' : /^2/.test(label) ? '1st Semester' : label,
    year: `${start}–${start + 1}`,
  }
}
