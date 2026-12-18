import { useState } from 'react'
import { Btn, Dialog, Input, Label } from '../components/ui'
import { today, uid } from '../lib/db'
import { attendanceRate, categoryAvg, confirmDelete, formatDate, weightsTotal } from '../lib/game'
import type { AttendanceStatus, Category, ScoreEntry, Subject } from '../lib/types'
import { CalendarModal } from './TodoModals'

type W = { id?: string; name: string; weight: number }

export function WeightsEditor({ rows, onChange }: { rows: W[]; onChange: (r: W[]) => void }) {
  const total = weightsTotal(rows)
  const ok = total === 100
  return (
    <div>
      <Label aside={<span className={ok ? 'text-success' : 'text-danger'}>Total {total}%{ok ? ' ✓' : ' · must equal 100%'}</span>}>
        Requirement weights
      </Label>
      <div className="vstack gap-2">
        {rows.map((r, i) => (
          <div key={r.id ?? i} className="d-flex align-items-center gap-2">
            <Input
              aria-label="Requirement name"
              value={r.name}
              onChange={(e) => onChange(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
            />
            <div className="input-group flex-shrink-0" style={{ width: 112 }}>
              <Input
                aria-label={`${r.name} weight`}
                type="number"
                min={0}
                max={100}
                value={Number.isFinite(r.weight) ? r.weight : 0}
                onChange={(e) =>
                  onChange(
                    rows.map((x, j) =>
                      j === i ? { ...x, weight: Math.max(0, Math.min(100, Number(e.target.value) || 0)) } : x,
                    ),
                  )
                }
              />
              <span className="input-group-text">%</span>
            </div>
            <button
              type="button"
              aria-label={`Remove ${r.name}`}
              disabled={rows.length <= 1}
              onClick={() => onChange(rows.filter((_, j) => j !== i))}
              className="btn-close"
            />
          </div>
        ))}
      </div>
      <div className="d-flex flex-wrap gap-2 mt-2">
        <Btn
          v="chip"
          size="sm"
          onClick={() => onChange([...rows, { id: uid(), name: 'New requirement', weight: Math.max(0, 100 - total) }])}
        >
          + Add requirement
        </Btn>
        {!ok && rows.length > 0 && (
          <Btn
            v="ghost"
            size="sm"
            onClick={() => {
              const base = rows.map((r) => (total > 0 ? Math.floor((r.weight / total) * 100) : Math.floor(100 / rows.length)))
              base[0] += 100 - base.reduce((a, b) => a + b, 0)
              onChange(rows.map((r, i) => ({ ...r, weight: base[i] })))
            }}
          >
            Balance to 100%
          </Btn>
        )}
      </div>
    </div>
  )
}

export function SubjectModal({
  subject,
  defaults,
  onSave,
  onClose,
}: {
  subject?: Subject
  defaults: { name: string; weight: number }[]
  onSave: (s: { name: string; code: string; units: number; categories: Category[] }) => void
  onClose: () => void
}) {
  const [name, setName] = useState(subject?.name ?? '')
  const [code, setCode] = useState(subject?.code ?? '')
  const [units, setUnits] = useState(subject?.units ?? 3)
  const [rows, setRows] = useState<W[]>(
    subject ? subject.categories.map((c) => ({ id: c.id, name: c.name, weight: c.weight })) : defaults.map((d) => ({ id: uid(), ...d })),
  )
  const valid = name.trim().length > 0 && weightsTotal(rows) === 100 && rows.every((r) => r.name.trim())

  return (
    <Dialog
      eyebrow={subject ? 'EDIT SUBJECT' : 'ADD SUBJECT'}
      title="Subject details"
      onClose={onClose}
      width={580}
      description="Configure your course name, code, units, and weighted grading breakdown."
      footer={
        <>
          <Btn v="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn
            disabled={!valid}
            onClick={() => {
              const prev = subject?.categories ?? []
              onSave({
                name: name.trim(),
                code: code.trim().toUpperCase(),
                units,
                categories: rows.map((r) => ({
                  id: r.id ?? uid(),
                  name: r.name.trim(),
                  weight: r.weight,
                  scores: prev.find((p) => p.id === r.id)?.scores ?? [],
                })),
              })
              onClose()
            }}
          >
            {subject ? 'Save changes' : 'Add subject'}
          </Btn>
        </>
      }
    >
      <div>
        <Label>Subject name</Label>
        <Input autoFocus placeholder="e.g. Object Oriented Programming" value={name} onChange={(e) => setName(e.target.value)} />
      </div>
      <div className="row g-3">
        <div className="col-8">
          <Label>Course code</Label>
          <Input placeholder="e.g. COMP 005" value={code} onChange={(e) => setCode(e.target.value)} />
        </div>
        <div className="col-4">
          <Label>Units</Label>
          <Input type="number" min={0} max={10} value={units} onChange={(e) => setUnits(Number(e.target.value) || 0)} />
        </div>
      </div>
      <WeightsEditor rows={rows} onChange={setRows} />
    </Dialog>
  )
}

export function RequirementsModal({ subject, onSave, onClose }: { subject: Subject; onSave: (c: Category[]) => void; onClose: () => void }) {
  const [rows, setRows] = useState<W[]>(subject.categories.map((c) => ({ id: c.id, name: c.name, weight: c.weight })))
  const valid = weightsTotal(rows) === 100 && rows.every((r) => r.name.trim())
  return (
    <Dialog
      eyebrow={subject.code || 'GRADES'}
      title="Edit subject requirements"
      onClose={onClose}
      width={540}
      description={`Adjust the category weights for ${subject.name}. Total must equal 100%.`}
      footer={
        <>
          <Btn v="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn
            disabled={!valid}
            onClick={() => {
              onSave(
                rows.map((r) => ({
                  id: r.id ?? uid(),
                  name: r.name.trim(),
                  weight: r.weight,
                  scores: subject.categories.find((c) => c.id === r.id)?.scores ?? [],
                })),
              )
              onClose()
            }}
          >
            Save requirements
          </Btn>
        </>
      }
    >
      <WeightsEditor rows={rows} onChange={setRows} />
    </Dialog>
  )
}

export function DeleteSubjectModal({ subject, onConfirm, onClose }: { subject: Subject; onConfirm: () => void; onClose: () => void }) {
  return (
    <Dialog
      eyebrow="DELETE SUBJECT"
      title={`Delete ${subject.code || subject.name}?`}
      onClose={onClose}
      width={450}
      description={`This removes ${subject.name}, its grades, attendance, and Gradey Journey. Tasks tagged with it become Personal.`}
      footer={
        <>
          <Btn v="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn
            v="danger"
            onClick={() => {
              onConfirm()
              onClose()
            }}
          >
            Delete subject
          </Btn>
        </>
      }
    />
  )
}

export function ScoreModal({
  subject,
  category,
  onSave,
  onClose,
}: {
  subject: Subject
  category: Category
  onSave: (scores: ScoreEntry[]) => void
  onClose: () => void
}) {
  const [rows, setRows] = useState<ScoreEntry[]>(
    category.scores.length ? category.scores : [{ id: uid(), label: `${category.name.replace(/s$/, '')} 1`, score: 0, total: 100 }],
  )
  const valid = rows.every((r) => r.label.trim() && r.total > 0 && r.score >= 0 && r.score <= r.total)
  const avg = categoryAvg({ ...category, scores: rows })
  const set = (i: number, patch: Partial<ScoreEntry>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)))

  return (
    <Dialog
      eyebrow={`${subject.code || subject.name} · ${category.weight}%`}
      title={`Edit ${category.name} scores`}
      onClose={onClose}
      width={580}
      description="Record each score out of its total. Category and overall grades update automatically."
      footer={
        <>
          <Btn v="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn
            disabled={!valid}
            onClick={() => {
              onSave(rows)
              onClose()
            }}
          >
            Save scores
          </Btn>
        </>
      }
    >
      <div className="modal-scroll">
        <div className="score-row eyebrow mb-2">
          <span>Item</span>
          <span>Score</span>
          <span />
          <span>Total</span>
          <span />
        </div>
        <div className="vstack gap-2">
          {rows.map((r, i) => (
            <div key={r.id} className="score-row">
              <Input aria-label="Item name" value={r.label} onChange={(e) => set(i, { label: e.target.value })} />
              <Input
                aria-label="Score"
                type="number"
                min={0}
                value={r.score}
                onChange={(e) => set(i, { score: Number(e.target.value) || 0 })}
                className={r.score > r.total ? 'border-danger' : ''}
              />
              <span className="text-center text-body-tertiary">/</span>
              <Input
                aria-label="Total"
                type="number"
                min={1}
                value={r.total}
                onChange={(e) => set(i, { total: Number(e.target.value) || 0 })}
              />
              <button
                type="button"
                aria-label={`Remove ${r.label}`}
                onClick={() => confirmDelete(`“${r.label}”`) && setRows(rows.filter((_, j) => j !== i))}
                className="btn-close"
              />
            </div>
          ))}
        </div>
      </div>
      <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
        <Btn
          v="chip"
          size="sm"
          onClick={() =>
            setRows([
              ...rows,
              { id: uid(), label: `${category.name.replace(/s$/, '')} ${rows.length + 1}`, score: 0, total: rows[rows.length - 1]?.total ?? 100 },
            ])
          }
        >
          + Add score
        </Btn>
        <p className="fw-semibold">Average: {avg == null ? '—' : `${avg.toFixed(1)}%`}</p>
      </div>
    </Dialog>
  )
}

const STATUS: { v: AttendanceStatus; label: string; color: string }[] = [
  { v: 'present', label: 'Present', color: '#286947' },
  { v: 'late', label: 'Late', color: '#d48b1b' },
  { v: 'absent', label: 'Absent', color: '#b8432e' },
]

export function AttendanceModal({
  subject,
  onSave,
  onClose,
}: {
  subject: Subject
  onSave: (a: Subject['attendance']) => void
  onClose: () => void
}) {
  const [rows, setRows] = useState(subject.attendance)
  const [date, setDate] = useState(today())
  const [status, setStatus] = useState<AttendanceStatus>('present')
  const [cal, setCal] = useState(false)
  const rate = attendanceRate({ ...subject, attendance: rows })
  const sorted = [...rows].sort((a, b) => b.date.localeCompare(a.date))
  const add = () => setRows([...rows.filter((r) => r.date !== date), { date, status }])

  return (
    <>
      <Dialog
        eyebrow={subject.code || subject.name}
        title="Edit attendance"
        onClose={onClose}
        width={540}
        description="Log each class meeting. Late counts as half attendance."
        footer={
          <>
            <p className="fw-semibold">Attendance rate: {rate == null ? '—' : `${rate.toFixed(0)}%`}</p>
            <div className="d-flex gap-2">
              <Btn v="ghost" onClick={onClose}>
                Cancel
              </Btn>
              <Btn
                onClick={() => {
                  onSave(rows)
                  onClose()
                }}
              >
                Save attendance
              </Btn>
            </div>
          </>
        }
      >
        <div>
          <Label aside={formatDate(date)}>Class date</Label>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Btn v="chip" size="sm" onClick={() => setCal(true)}>
              Choose date
            </Btn>
            <div className="vr my-1" />
            {STATUS.map((s) => (
              <Btn key={s.v} v={status === s.v ? 'chipOn' : 'chip'} size="sm" onClick={() => setStatus(s.v)}>
                {s.label}
              </Btn>
            ))}
            <Btn size="sm" onClick={add}>
              Log
            </Btn>
          </div>
        </div>

        <div className="modal-scroll vstack gap-2">
          {sorted.length === 0 && <p className="text-body-secondary">No classes logged yet.</p>}
          {sorted.map((r) => {
            const s = STATUS.find((x) => x.v === r.status)!
            return (
              <div key={r.date} className="d-flex align-items-center gap-3 rounded-2 border bg-body-tertiary px-3 py-2">
                <span className="status-dot" style={{ background: s.color }} />
                <span className="flex-grow-1 fw-semibold">{formatDate(r.date)}</span>
                <select
                  aria-label="Status"
                  value={r.status}
                  onChange={(e) => setRows(rows.map((x) => (x.date === r.date ? { ...x, status: e.target.value as AttendanceStatus } : x)))}
                  className="form-select form-select-sm w-auto"
                >
                  {STATUS.map((o) => (
                    <option key={o.v} value={o.v}>
                      {o.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label="Remove"
                  onClick={() => confirmDelete(`the ${formatDate(r.date)} attendance record`) && setRows(rows.filter((x) => x.date !== r.date))}
                  className="btn-close"
                />
              </div>
            )
          })}
        </div>
      </Dialog>
      {cal && (
        <CalendarModal
          eyebrow={subject.code || 'ATTENDANCE'}
          title="Choose class date"
          footerLabel="Selected class date"
          value={date}
          onPick={setDate}
          onClose={() => setCal(false)}
        />
      )}
    </>
  )
}
