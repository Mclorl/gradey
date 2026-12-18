import type { ReactNode } from 'react'
import { DEFAULT_ATTENDANCE, isAttendance, weightsTotal } from '../lib/game'
import { tr, type Text } from '../lib/i18n'
import { balanceWeights, FORMULAS, MAX_PARTS, newCategory, newPart, withFormula } from '../lib/subjects'
import type { AttendanceStatus, Category, FormulaKind, Grading } from '../lib/types'
import { Btn, Input, Label, NumberInput } from './ui'

const percent = (v: number | null) => Math.max(0, Math.min(100, v ?? 0))

const PART_TEXT: Record<'name' | 'weight' | 'remove' | 'add', Text> = {
  name: 'Part name',
  weight: 'Part weight',
  remove: 'Remove part',
  add: 'Add part',
}
const REQUIREMENT_TEXT: typeof PART_TEXT = {
  name: 'Requirement name',
  weight: 'Requirement weight',
  remove: 'Remove requirement',
  add: 'Add requirement',
}

/** A list of names and percentages that must total 100%. */
function WeightsEditor<T extends { id: string; name: string; weight: number }>({
  label,
  text,
  rows,
  onChange,
  create,
  max = Infinity,
  details,
}: {
  label: string
  text: typeof PART_TEXT
  rows: T[]
  onChange: (rows: T[]) => void
  create: (weight: number) => T
  max?: number
  details?: (row: T, change: (patch: Partial<T>) => void) => ReactNode
}) {
  const total = weightsTotal(rows)
  const left = Math.max(0, Math.round((100 - total) * 100) / 100)
  const change = (id: string, patch: Partial<T>) => onChange(rows.map((r) => (r.id === id ? { ...r, ...patch } : r)))

  return (
    <div>
      <Label aside={total !== 100 && <span className="text-danger">{tr('Adds up to {total}%, must be 100%', { total })}</span>}>{label}</Label>
      <div className="vstack gap-2">
        {rows.map((r) => (
          <div key={r.id}>
            <div className="d-flex align-items-center gap-2">
              <Input
                aria-label={tr(text.name)}
                placeholder={tr(text.name)}
                maxLength={60}
                value={r.name}
                onChange={(e) => change(r.id, { name: e.target.value } as Partial<T>)}
              />
              <div className="input-group flex-shrink-0" style={{ width: 112 }}>
                <NumberInput
                  aria-label={r.name ? `${r.name} %` : tr(text.weight)}
                  min={0}
                  max={100}
                  value={r.weight}
                  onChange={(v) => change(r.id, { weight: percent(v) } as Partial<T>)}
                />
                <span className="input-group-text">%</span>
              </div>
              <button
                type="button"
                aria-label={r.name ? tr('Remove {item}', { item: r.name }) : tr(text.remove)}
                disabled={rows.length <= 1}
                onClick={() => onChange(rows.filter((x) => x.id !== r.id))}
                className="btn-close"
              />
            </div>
            {details?.(r, (patch) => change(r.id, patch))}
          </div>
        ))}
      </div>
      <div className="d-flex flex-wrap gap-3 mt-2">
        {rows.length < max && (
          <button type="button" className="btn btn-link btn-sm p-0" onClick={() => onChange([...rows, create(left)])}>
            {tr(text.add)}
          </button>
        )}
        {total !== 100 && (
          <button type="button" className="btn btn-link btn-sm p-0" onClick={() => onChange(balanceWeights(rows))}>
            {tr('Balance to 100%')}
          </button>
        )}
      </div>
    </div>
  )
}

const ATTENDANCE_TEXT: Record<AttendanceStatus, Text> = { present: 'Present', late: 'Late', absent: 'Absent' }

function AttendanceValues({ category, onChange }: { category: Category; onChange: (patch: Partial<Category>) => void }) {
  const worth = category.attendanceWeights ?? DEFAULT_ATTENDANCE
  return (
    <div className="row row-cols-3 g-2 mt-0 mb-1">
      {(Object.keys(DEFAULT_ATTENDANCE) as AttendanceStatus[]).map((status) => (
        <label key={status} className="col">
          <span className="small text-body-secondary">{tr(ATTENDANCE_TEXT[status])}</span>
          <span className="input-group input-group-sm">
            <NumberInput
              aria-label={tr(ATTENDANCE_TEXT[status])}
              min={0}
              max={100}
              value={worth[status]}
              onChange={(v) => onChange({ attendanceWeights: { ...worth, [status]: percent(v) } })}
            />
            <span className="input-group-text">%</span>
          </span>
        </label>
      ))}
    </div>
  )
}

/** Picks Minor, Major or a custom formula, and sets the weighted requirements inside each part. */
export default function FormulaEditor({ value, onChange }: { value: Grading; onChange: (g: Grading) => void }) {
  const { formula, parts } = value
  return (
    <div className="vstack gap-3">
      <div role="group" aria-label={tr('Grading formula')} className="d-flex flex-wrap gap-2">
        {(Object.keys(FORMULAS) as FormulaKind[]).map((k) => (
          <Btn
            key={k}
            v={formula === k ? 'chipOn' : 'chip'}
            size="sm"
            aria-pressed={formula === k}
            onClick={() => formula !== k && onChange(withFormula(value, k))}
          >
            {tr(FORMULAS[k])}
          </Btn>
        ))}
      </div>

      {formula === 'custom' && (
        <WeightsEditor
          label={tr('Parts of the grade')}
          text={PART_TEXT}
          rows={parts}
          onChange={(next) => onChange({ formula, parts: next })}
          create={newPart}
          max={MAX_PARTS}
        />
      )}

      {parts.map((p) => (
        <div key={p.id} className="rounded-2 border p-3">
          <WeightsEditor
            label={`${p.name || tr('New part')} (${p.weight}%)`}
            text={REQUIREMENT_TEXT}
            rows={p.categories}
            onChange={(categories) => onChange({ formula, parts: parts.map((x) => (x.id === p.id ? { ...x, categories } : x)) })}
            create={newCategory}
            details={(c, change) => isAttendance(c) && <AttendanceValues category={c} onChange={change} />}
          />
        </div>
      ))}
    </div>
  )
}
