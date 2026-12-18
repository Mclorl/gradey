import { useState } from 'react'
import { Btn, Dialog, Input, Label } from '../components/ui'
import { today, uid } from '../lib/db'
import { attendanceRate, categoryAvg, confirmDelete, formatDate, weightsTotal } from '../lib/game'
import type { AttendanceStatus, Category, ScoreEntry, Subject } from '../lib/types'
import { CalendarModal } from './TodoModals'

type W = { id?: string; name: string; weight: number; attendanceWeights?: { present: number; late: number; absent: number } }

const isAttendanceName = (name: string) => /attend/i.test(name)
const defaultAttendanceWeights = () => ({ present: 100, late: 50, absent: 0 })

export function WeightsEditor({ rows, onChange }: { rows: W[]; onChange: (r: W[]) => void }) {
  const total = weightsTotal(rows)
  const ok = total === 100
  const setRow = (i: number, patch: Partial<W>) => onChange(rows.map((x, j) => (j === i ? { ...x, ...patch } : x)))
  const setAttendance = (i: number, key: 'present' | 'late' | 'absent', value: number) => {
    const r = rows[i]
    const w = { ...(r.attendanceWeights ?? defaultAttendanceWeights()), [key]: Math.max(0, Math.min(100, value)) }
    setRow(i, { attendanceWeights: w })
  }
  return (
    <div className="flex flex-col gap-2">
      <Label aside={<span className={ok ? 'text-[#286947]' : 'text-[#b8432e]'}>Total {total}%{ok ? ' ✓' : ' · must equal 100%'}</span>}>
        Requirement weights
      </Label>
      <div className="flex flex-col gap-2">
        {rows.map((r, i) => (
          <div key={r.id ?? i} className="flex flex-col gap-2 rounded-xl border border-[#eadcc2] bg-[#fffdf8] p-2.5">
            <div className="flex items-center gap-2">
              <Input
                aria-label="Requirement name"
                placeholder="Requirement name"
                value={r.name}
                onChange={(e) => {
                  const name = e.target.value
                  const patch: Partial<W> = { name }
                  if (isAttendanceName(name) && !r.attendanceWeights) patch.attendanceWeights = defaultAttendanceWeights()
                  setRow(i, patch)
                }}
              />
              <div className="relative w-[96px] shrink-0">
                <Input
                  aria-label={`${r.name || 'Requirement'} weight`}
                  type="number"
                  min={0}
                  max={100}
                  value={Number.isFinite(r.weight) ? r.weight : 0}
                  onFocus={(e) => e.currentTarget.select()}
                  onChange={(e) => {
                    const raw = e.target.value.replace(/^0+(?=\d)/, '')
                    if (raw !== e.target.value) e.target.value = raw
                    onChange(
                      rows.map((x, j) =>
                        j === i ? { ...x, weight: Math.max(0, Math.min(100, Number(raw) || 0)) } : x,
                      ),
                    )
                  }}
                  className="pr-7"
                />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[13px] font-medium text-[#8a7960]">
                  %
                </span>
              </div>
              <button
                type="button"
                aria-label={`Remove ${r.name || 'requirement'}`}
                disabled={rows.length <= 1}
                onClick={() => onChange(rows.filter((_, j) => j !== i))}
                className="shrink-0 cursor-pointer px-2 text-lg text-[#84561b] hover:text-[#b8432e] disabled:opacity-30"
              >
                ×
              </button>
            </div>
            {isAttendanceName(r.name) && (
              <div className="grid grid-cols-3 gap-2 pl-0.5">
                {([
                  ['present', 'Present'],
                  ['late', 'Late'],
                  ['absent', 'Absent'],
                ] as const).map(([key, label]) => (
                  <div key={key} className="flex flex-col gap-1">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#7a6a52]">{label}</span>
                    <div className="relative">
                      <Input
                        aria-label={`${label} attendance weight`}
                        type="number"
                        min={0}
                        max={100}
                        value={(r.attendanceWeights ?? defaultAttendanceWeights())[key]}
                        onFocus={(e) => e.currentTarget.select()}
                        onChange={(e) => {
                          const raw = e.target.value.replace(/^0+(?=\d)/, '')
                          if (raw !== e.target.value) e.target.value = raw
                          setAttendance(i, key, Number(raw) || 0)
                        }}
                        className="!py-2 pr-7 text-[13px]"
                      />
                      <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[12px] font-medium text-[#8a7960]">%</span>
                    </div>
                  </div>
                ))}
                <p className="col-span-3 text-[11.5px] text-[#7a6a52]">Attendance score uses these values (per logged class) within the Attendance category weight.</p>
              </div>
            )}
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 pt-1">
        <Btn
          v="chip"
          className="!py-1.5 !text-[13px]"
          onClick={() => onChange([...rows, { id: uid(), name: '', weight: Math.max(0, 100 - total) }])}
        >
          + Add requirement
        </Btn>
        {!ok && rows.length > 0 && (
          <Btn
            v="ghost"
            className="!py-1.5 !text-[13px]"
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
    subject ? subject.categories.map((c) => ({ id: c.id, name: c.name, weight: c.weight, attendanceWeights: c.attendanceWeights })) : defaults.map((d) => ({ id: uid(), ...d, ...( /attend/i.test(d.name) ? { attendanceWeights: { present: 100, late: 50, absent: 0 } } : {} ) })),
  )
  const valid = name.trim().length > 0 && weightsTotal(rows) === 100 && rows.every((r) => r.name.trim())

  return (
    <Dialog
      eyebrow={subject ? 'EDIT SUBJECT' : 'ADD SUBJECT'}
      title="Subject details"
      onClose={onClose}
      width={580}
      description="Configure your course name, code, units, and weighted grading breakdown."
    >
      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <Label>Subject name</Label>
          <Input autoFocus placeholder="e.g. Object Oriented Programming" value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <div className="grid grid-cols-[1fr_110px] gap-3">
          <div className="flex flex-col gap-1.5">
            <Label>Course code</Label>
            <Input placeholder="e.g. COMP 005" value={code} onChange={(e) => setCode(e.target.value)} />
          </div>
          <div className="flex flex-col gap-1.5">
            <Label>Units</Label>
            <Input
              type="number"
              min={0}
              max={10}
              value={units}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                const raw = e.target.value.replace(/^0+(?=\d)/, '')
                if (raw !== e.target.value) e.target.value = raw
                setUnits(Number(raw) || 0)
              }}
            />
          </div>
        </div>
        <WeightsEditor rows={rows} onChange={setRows} />
      </div>
      <div className="flex items-center justify-between pt-1">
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
                ...(isAttendanceName(r.name) ? { attendanceWeights: r.attendanceWeights ?? prev.find((p) => p.id === r.id)?.attendanceWeights ?? defaultAttendanceWeights() } : {}),
              })),
            })
            onClose()
          }}
        >
          {subject ? 'Save changes' : 'Add subject'}
        </Btn>
      </div>
    </Dialog>
  )
}

export function RequirementsModal({ subject, onSave, onClose }: { subject: Subject; onSave: (c: Category[]) => void; onClose: () => void }) {
  const [rows, setRows] = useState<W[]>(subject.categories.map((c) => ({ id: c.id, name: c.name, weight: c.weight, attendanceWeights: c.attendanceWeights })))
  const valid = weightsTotal(rows) === 100 && rows.every((r) => r.name.trim())
  return (
    <Dialog
      eyebrow={subject.code || 'GRADES'}
      title="Edit subject requirements"
      onClose={onClose}
      width={540}
      description={`Adjust the category weights for ${subject.name}. Total must equal 100%.`}
    >
      <WeightsEditor rows={rows} onChange={setRows} />
      <div className="flex items-center justify-between">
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
                ...(isAttendanceName(r.name) ? { attendanceWeights: r.attendanceWeights ?? subject.categories.find((c) => c.id === r.id)?.attendanceWeights ?? defaultAttendanceWeights() } : {}),
              })),
            )
            onClose()
          }}
        >
          Save requirements
        </Btn>
      </div>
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
    >
      <div className="flex items-center justify-between">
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
      </div>
    </Dialog>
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
    >
      <div className="flex max-h-[45vh] flex-col gap-2 overflow-auto pr-1">
        <div className="grid grid-cols-[1fr_80px_14px_80px_28px] items-center gap-2 text-[11.5px] font-bold uppercase tracking-wider text-[#84561b]">
          <span>Item</span>
          <span>Score</span>
          <span />
          <span>Total</span>
          <span />
        </div>
        {rows.map((r, i) => (
          <div key={r.id} className="grid grid-cols-[1fr_80px_14px_80px_28px] items-center gap-2">
            <Input aria-label="Item name" value={r.label} onChange={(e) => set(i, { label: e.target.value })} />
            <Input
              aria-label="Score"
              type="number"
              min={0}
              value={r.score}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                const raw = e.target.value.replace(/^0+(?=\d)/, '')
                if (raw !== e.target.value) e.target.value = raw
                set(i, { score: Number(raw) || 0 })
              }}
              className={r.score > r.total ? '!border-[#b8432e]' : ''}
            />
            <span className="text-center font-medium text-[#8a7960]">/</span>
            <Input
              aria-label="Total"
              type="number"
              min={1}
              value={r.total}
              onFocus={(e) => e.currentTarget.select()}
              onChange={(e) => {
                const raw = e.target.value.replace(/^0+(?=\d)/, '')
                if (raw !== e.target.value) e.target.value = raw
                set(i, { total: Number(raw) || 0 })
              }}
            />
            <button
              type="button"
              aria-label={`Remove ${r.label}`}
              onClick={() => confirmDelete(`“${r.label}”`) && setRows(rows.filter((_, j) => j !== i))}
              className="cursor-pointer text-lg text-[#84561b] hover:text-[#b8432e]"
            >
              ×
            </button>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Btn
          v="chip"
          className="!py-1.5 !text-[13px]"
          onClick={() =>
            setRows([
              ...rows,
              { id: uid(), label: `${category.name.replace(/s$/, '')} ${rows.length + 1}`, score: 0, total: rows[rows.length - 1]?.total ?? 100 },
            ])
          }
        >
          + Add score
        </Btn>
        <p className="text-[14px] font-semibold tabular-nums text-[#2c293e]">Average: {avg == null ? '—' : `${avg.toFixed(1)}%`}</p>
      </div>
      <div className="flex items-center justify-between">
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
      >
        <div className="flex flex-col gap-2">
          <Label aside={formatDate(date)}>Class date</Label>
          <div className="flex flex-wrap items-center gap-1.5">
            <Btn v="chip" className="!py-1.5 !text-[13px]" onClick={() => setCal(true)}>
              Choose date
            </Btn>
            <span className="mx-1 h-5 w-px bg-[#dcc69d]" />
            {STATUS.map((s) => (
              <Btn key={s.v} v={status === s.v ? 'chipOn' : 'chip'} className="!py-1.5 !text-[13px]" onClick={() => setStatus(s.v)}>
                {s.label}
              </Btn>
            ))}
            <Btn className="!py-1.5 !text-[13px]" onClick={add}>
              Log
            </Btn>
          </div>
        </div>

        <div className="flex max-h-[34vh] flex-col gap-1.5 overflow-auto pr-1">
          {sorted.length === 0 && <p className="py-2 text-[13.5px] text-[#6b5c47]">No classes logged yet.</p>}
          {sorted.map((r) => {
            const s = STATUS.find((x) => x.v === r.status)!
            return (
              <div key={r.date} className="flex items-center gap-3 rounded-xl border border-[#e3cfa9] bg-[#fffdf7] px-3.5 py-2">
                <span className="size-2.5 rounded-full" style={{ background: s.color }} />
                <span className="flex-1 text-[13.5px] font-semibold text-[#2c293e]">{formatDate(r.date)}</span>
                <select
                  aria-label="Status"
                  value={r.status}
                  onChange={(e) => setRows(rows.map((x) => (x.date === r.date ? { ...x, status: e.target.value as AttendanceStatus } : x)))}
                  className="cursor-pointer rounded-lg border border-[#dcc69d] bg-white px-2.5 py-1 text-[13px] font-medium"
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
                  className="cursor-pointer text-lg text-[#84561b] hover:text-[#b8432e]"
                >
                  ×
                </button>
              </div>
            )
          })}
        </div>

        <div className="flex items-center justify-between">
          <p className="text-[14px] font-semibold tabular-nums text-[#2c293e]">
            Attendance rate: {rate == null ? '—' : `${rate.toFixed(0)}%`}
          </p>
          <div className="flex gap-2">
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
