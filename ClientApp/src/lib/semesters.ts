import { tr } from './i18n'
import type { Semester, Subject, UserData } from './types'

export const findSemester = (d: UserData, id: string | null): Semester | null => d.semesters.find((x) => x.id === id) ?? null

/**
 * The student's data as one semester sees it: its subjects, with their journeys and tasks.
 * Without an archived semester that is the current one. Personal tasks show in every semester.
 */
export function viewSemester(d: UserData, id: string | null): UserData {
  const archive = findSemester(d, id)
  const subjects = archive ? archive.subjects : d.subjects
  const mine = new Set(subjects.map((s) => s.id))
  const archived = new Set(d.semesters.flatMap((x) => x.subjects.map((s) => s.id)))
  const belongs = (subjectId: string) => (archive ? mine.has(subjectId) : !archived.has(subjectId))
  return {
    ...d,
    subjects,
    tracks: d.tracks.filter((t) => belongs(t.subjectId)),
    todos: d.todos.filter((t) => t.subjectId == null || belongs(t.subjectId)),
  }
}

/** Runs a change on one semester's view of `d` and puts the result back beside the other semesters. */
export function editSemester(d: UserData, id: string | null, change: (view: UserData) => void): UserData {
  const archive = findSemester(d, id)
  const view = viewSemester(d, id)
  const tracks = d.tracks.filter((t) => !view.tracks.includes(t))
  const todos = d.todos.filter((t) => !view.todos.includes(t))
  change(view)
  return {
    ...view,
    subjects: archive ? d.subjects : view.subjects,
    semesters: archive ? view.semesters.map((x) => (x.id === archive.id ? { ...x, subjects: view.subjects } : x)) : view.semesters,
    tracks: [...tracks, ...view.tracks],
    todos: [...todos, ...view.todos],
  }
}

const plain = (label: string) => label.toLowerCase().replace(/[–—]/g, '-').replace(/\s+/g, '')

/**
 * Whether a semester already has this name, ignoring case, spacing and dash style.
 * `except` is the semester being renamed: its id, or 'current'.
 */
export function semesterExists(d: UserData, label: string, year: string, except?: string) {
  const all = [{ id: 'current', label: `${d.settings.semesterLabel} · ${d.settings.schoolYear}` }, ...d.semesters]
  return all.some((x) => x.id !== except && plain(x.label) === plain(`${label} · ${year}`))
}

/** A school year written as two years in a row, such as 2026–2027, or null when it isn't one. */
export function parseSchoolYear(text: string) {
  const m = /^\s*(\d{4})\s*[-–—]\s*(\d{4})\s*$/.exec(text)
  return m && Number(m[2]) === Number(m[1]) + 1 ? `${m[1]}–${m[2]}` : null
}

/** Whether another of these subjects has the same name and course code. */
export const subjectExists = (subjects: Subject[], x: { id?: string; name: string; code: string }) =>
  subjects.some((s) => s.id !== x.id && plain(s.name) === plain(x.name) && plain(s.code) === plain(x.code))

/** Clears the scores and attendance of every subject, and keeps the subjects with their grading formulas. */
export function clearGrades(subjects: Subject[]) {
  for (const s of subjects) {
    s.attendance = []
    for (const c of s.parts.flatMap((p) => p.categories)) c.scores = []
  }
}

/** Moves an archived subject to the current semester. Its journeys and tasks follow it; an emptied archive is dropped. */
export function moveToCurrent(d: UserData, subjectId: string) {
  for (const x of d.semesters) {
    const s = x.subjects.find((y) => y.id === subjectId)
    if (!s) continue
    x.subjects = x.subjects.filter((y) => y !== s)
    d.subjects.push(s)
    if (!x.subjects.length) d.semesters = d.semesters.filter((y) => y !== x)
    return
  }
}

export const archiveWarning = (semester: Semester | null) =>
  semester
    ? tr('You are editing an archived subject from {semester}. Changes are saved to the archive and can’t be reverted.', {
        semester: semester.label,
      })
    : undefined
