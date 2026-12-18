import { useState } from 'react'
import FormulaEditor from '../components/FormulaEditor'
import { Btn, Dialog, Input, Label, NumberInput } from '../components/ui'
import { formatDate, today } from '../lib/dates'
import { uid } from '../lib/db'
import { attendanceRate, categoryAvg, confirmDelete, DEFAULT_ATTENDANCE } from '../lib/game'
import { useUser } from '../lib/AppContext'
import { subjectExists } from '../lib/semesters'
import { freshGrading, gradingValid } from '../lib/subjects'
import { tr, type Text } from '../lib/i18n'
import type { AttendanceStatus, Category, Grading, ScoreEntry, Subject } from '../lib/types'
import { CalendarModal } from './TodoModals'

export const Warning = ({ text }: { text?: string }) =>
  text ? (
    <div role="alert" className="alert alert-warning fw-semibold">
      {text}
    </div>
  ) : null

interface SubjectForm {
  name: string
  code: string
  units: number
  grading: Grading
}

export function SubjectModal({
  subject,
  defaults,
  warning,
  onSave,
  onClose,
}: {
  subject?: Subject
  defaults: Grading
  warning?: string
  onSave: (v: SubjectForm) => void
  onClose: () => void
}) {
  const [name, setName] = useState(subject?.name ?? '')
  const [code, setCode] = useState(subject?.code ?? '')
  const [units, setUnits] = useState(subject?.units ?? 3)
  const [grading, setGrading] = useState<Grading>(() => subject ?? freshGrading(defaults))
  const { data } = useUser()
  const taken = name.trim().length > 0 && subjectExists(data.subjects, { id: subject?.id, name, code })
  const valid = name.trim().length > 0 && !taken && gradingValid(grading)

  return (
    <Dialog
      title={subject ? tr('Edit subject') : tr('Add subject')}
      onClose={onClose}
      width={580}
      footer={
        <>
          <Btn v="ghost" onClick={onClose}>
            {tr('Cancel')}
          </Btn>
          <Btn
            disabled={!valid}
            onClick={() => {
              onSave({ name: name.trim(), code: code.trim().toUpperCase(), units, grading })
              onClose()
            }}
          >
            {subject ? tr('Save changes') : tr('Add subject')}
          </Btn>
        </>
      }
    >
      <Warning text={warning} />
      <div>
        <label htmlFor="subject-name" className="form-label">
          {tr('Subject name')}
        </label>
        <Input
          id="subject-name"
          autoFocus
          placeholder={tr('e.g. Object Oriented Programming')}
          maxLength={120}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </div>
      <div className="row g-3">
        <div className="col-8">
          <label htmlFor="subject-code" className="form-label">
            {tr('Course code')}
          </label>
          <Input id="subject-code" placeholder={tr('e.g. COMP 005')} maxLength={30} value={code} onChange={(e) => setCode(e.target.value)} />
        </div>
        <div className="col-4">
          <label htmlFor="subject-units" className="form-label">
            {tr('Units')}
          </label>
          <NumberInput id="subject-units" min={0} max={10} value={units} onChange={(v) => setUnits(Math.max(0, v ?? 0))} />
        </div>
      </div>
      {taken && (
        <p role="status" className="fw-semibold text-danger">
          {tr('This semester already has a subject with this name and code.')}
        </p>
      )}
      <div>
        <Label>{tr('Grading formula')}</Label>
        <FormulaEditor value={grading} onChange={setGrading} />
      </div>
    </Dialog>
  )
}

export function DeleteSubjectModal({ subject, onConfirm, onClose }: { subject: Subject; onConfirm: () => void; onClose: () => void }) {
  return (
    <Dialog
      eyebrow={tr('DELETE SUBJECT')}
      title={tr('Delete {subject}?', { subject: subject.code || subject.name })}
      onClose={onClose}
      width={450}
      description={tr('This removes {subject}, its grades, attendance, and Gradey Journey. Tasks tagged with it become Personal.', {
        subject: subject.name,
      })}
      footer={
        <>
          <Btn v="ghost" onClick={onClose}>
            {tr('Cancel')}
          </Btn>
          <Btn
            v="danger"
            onClick={() => {
              onConfirm()
              onClose()
            }}
          >
            {tr('Delete subject')}
          </Btn>
        </>
      }
    />
  )
}

export function ScoreModal({
  subject,
  category,
  warning,
  onSave,
  onClose,
}: {
  subject: Subject
  category: Category
  warning?: string
  onSave: (scores: ScoreEntry[]) => void
  onClose: () => void
}) {
  const blank = (n: number, total: number): ScoreEntry => ({
    id: uid(),
    label: `${category.name.replace(/s$/, '')} ${n}`,
    score: null,
    total,
  })
  const [rows, setRows] = useState<ScoreEntry[]>(() => (category.scores.length ? category.scores : [blank(1, 100)]))
  const fits = (r: ScoreEntry) => r.score == null || (r.score >= 0 && r.score <= r.total)
  const valid = rows.every((r) => r.label.trim() && r.total > 0 && fits(r))
  const { data } = useUser()
  const liveAvg = categoryAvg({ ...category, scores: rows })
  const [calculated, setCalculated] = useState(liveAvg)
  const avg = data.settings.autoCalc ? liveAvg : calculated
  const part = subject.parts.length > 1 && subject.parts.find((p) => p.categories.some((c) => c.id === category.id))
  const set = (i: number, patch: Partial<ScoreEntry>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)))

  return (
    <Dialog
      eyebrow={[subject.code || subject.name, part && part.name, `${category.name} ${category.weight}%`].filter(Boolean).join(' · ')}
      title={tr('Edit {category} scores', { category: category.name })}
      onClose={onClose}
      width={580}
      description={tr('Leave a score blank until it’s graded. Each one counts as score ÷ total × 50 + 50, so 40/50 is 90%.')}
      footer={
        <>
          <Btn v="ghost" onClick={onClose}>
            {tr('Cancel')}
          </Btn>
          <Btn
            disabled={!valid}
            onClick={() => {
              onSave(rows)
              onClose()
            }}
          >
            {tr('Save scores')}
          </Btn>
        </>
      }
    >
      <Warning text={warning} />
      <div className="modal-scroll">
        <div className="score-row eyebrow mb-2">
          <span>{tr('Item')}</span>
          <span>{tr('Score')}</span>
          <span />
          <span>{tr('Total')}</span>
          <span />
        </div>
        <div className="vstack gap-2">
          {rows.map((r, i) => (
            <div key={r.id} className="score-row">
              <Input aria-label={tr('Item name')} maxLength={80} value={r.label} onChange={(e) => set(i, { label: e.target.value })} />
              <NumberInput
                aria-label={tr('Score')}
                min={0}
                placeholder="—"
                value={r.score}
                onChange={(score) => set(i, { score })}
                className={fits(r) ? '' : 'border-danger'}
              />
              <span className="text-center text-body-tertiary">/</span>
              <NumberInput aria-label={tr('Total')} min={1} value={r.total} onChange={(v) => set(i, { total: v ?? 0 })} />
              <button
                type="button"
                aria-label={tr('Remove {item}', { item: r.label })}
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
          onClick={() => setRows([...rows, blank(rows.length + 1, rows[rows.length - 1]?.total ?? 100)])}
        >
          {tr('+ Add score')}
        </Btn>
        <div className="d-flex align-items-center gap-2">
          {!data.settings.autoCalc && (
            <Btn v="ghost" size="sm" onClick={() => setCalculated(liveAvg)}>
              {tr('Calculate')}
            </Btn>
          )}
          <p className="fw-semibold">{tr('Average: {grade}', { grade: avg == null ? '—' : `${avg.toFixed(2)}%` })}</p>
        </div>
      </div>
    </Dialog>
  )
}

const STATUS: { v: AttendanceStatus; label: Text; color: string }[] = [
  { v: 'present', label: 'Present', color: '#286947' },
  { v: 'late', label: 'Late', color: '#d48b1b' },
  { v: 'absent', label: 'Absent', color: '#b8432e' },
]

export function AttendanceModal({
  subject,
  category,
  warning,
  onSave,
  onClose,
}: {
  subject: Subject
  category?: Category
  warning?: string
  onSave: (a: Subject['attendance']) => void
  onClose: () => void
}) {
  const [rows, setRows] = useState(subject.attendance)
  const [date, setDate] = useState(today())
  const [status, setStatus] = useState<AttendanceStatus>('present')
  const [cal, setCal] = useState(false)
  const rate = attendanceRate({ ...subject, attendance: rows }, category)
  const worth = category?.attendanceWeights ?? DEFAULT_ATTENDANCE
  const sorted = [...rows].sort((a, b) => b.date.localeCompare(a.date))
  const add = () => setRows([...rows.filter((r) => r.date !== date), { date, status }])

  return (
    <>
      <Dialog
        eyebrow={subject.code || subject.name}
        title={tr('Edit attendance')}
        onClose={onClose}
        width={540}
        description={tr('Log each class meeting. Present counts as {present}%, late {late}%, and absent {absent}%.', worth)}
        footer={
          <>
            <p className="fw-semibold">{tr('Attendance rate: {rate}', { rate: rate == null ? '—' : `${rate.toFixed(0)}%` })}</p>
            <div className="d-flex gap-2">
              <Btn v="ghost" onClick={onClose}>
                {tr('Cancel')}
              </Btn>
              <Btn
                onClick={() => {
                  onSave(rows)
                  onClose()
                }}
              >
                {tr('Save attendance')}
              </Btn>
            </div>
          </>
        }
      >
        <Warning text={warning} />
        <div>
          <Label aside={formatDate(date)}>{tr('Class date')}</Label>
          <div className="d-flex flex-wrap align-items-center gap-2">
            <Btn v="chip" size="sm" onClick={() => setCal(true)}>
              {tr('Choose date')}
            </Btn>
            <div className="vr my-1" />
            {STATUS.map((s) => (
              <Btn key={s.v} v={status === s.v ? 'chipOn' : 'chip'} size="sm" onClick={() => setStatus(s.v)}>
                {tr(s.label)}
              </Btn>
            ))}
            <Btn size="sm" onClick={add}>
              {tr('Log')}
            </Btn>
          </div>
        </div>

        <div className="modal-scroll vstack gap-2">
          {sorted.length === 0 && <p className="text-body-secondary">{tr('No classes logged yet.')}</p>}
          {sorted.map((r) => {
            const s = STATUS.find((x) => x.v === r.status)!
            return (
              <div key={r.date} className="d-flex align-items-center gap-3 rounded-2 border bg-body-tertiary px-3 py-2">
                <span className="status-dot" style={{ background: s.color }} />
                <span className="flex-grow-1 fw-semibold">{formatDate(r.date)}</span>
                <select
                  aria-label={tr('Status')}
                  value={r.status}
                  onChange={(e) => setRows(rows.map((x) => (x.date === r.date ? { ...x, status: e.target.value as AttendanceStatus } : x)))}
                  className="form-select form-select-sm w-auto"
                >
                  {STATUS.map((o) => (
                    <option key={o.v} value={o.v}>
                      {tr(o.label)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={tr('Remove')}
                  onClick={() => confirmDelete(tr('the {date} attendance record', { date: formatDate(r.date) })) && setRows(rows.filter((x) => x.date !== r.date))}
                  className="btn-close"
                />
              </div>
            )
          })}
        </div>
      </Dialog>
      {cal && (
        <CalendarModal
          eyebrow={subject.code || tr('ATTENDANCE')}
          title={tr('Choose class date')}
          footerLabel={tr('Selected class date')}
          value={date}
          onPick={setDate}
          onClose={() => setCal(false)}
        />
      )}
    </>
  )
}
