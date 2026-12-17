import { uid } from './db'
import type { Settings, Subject, UserData } from './types'

export function newSubject(name: string, code: string, settings: Settings, units = 3): Subject {
  return {
    id: uid(),
    name: name.trim(),
    code: code.trim().toUpperCase(),
    units,
    categories: settings.defaultWeights.map((w) => ({ id: uid(), name: w.name, weight: w.weight, scores: [] })),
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

export function nextSemester(label: string, year: string) {
  const [a, b] = year.split(/[–-]/).map((n) => parseInt(n, 10))
  if (/^1/.test(label)) return { label: '2nd Semester', year }
  if (/^2/.test(label) && a && b) return { label: '1st Semester', year: `${a + 1}–${b + 1}` }
  return { label, year }
}
