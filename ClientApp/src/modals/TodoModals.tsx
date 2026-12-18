import { useState } from 'react'
import { Btn, Calendar, Check, Dialog, Input, Label } from '../components/ui'
import { formatDate, today } from '../lib/dates'
import { INTENSITIES, subjectLabel } from '../lib/game'
import { tr, type Text } from '../lib/i18n'
import type { Intensity, Subject, Todo } from '../lib/types'

const SAMPLES: Text[] = [
  'GUI review checklist',
  'Finish lab report draft',
  'Practice 10 quiz questions',
  'Outline final project',
  'Read chapter 4 notes',
]

export function CalendarModal({
  eyebrow = tr('MY TO-DO LIST'),
  title = tr('Choose deadline'),
  value,
  onPick,
  onClose,
  footerLabel = tr('Selected deadline'),
}: {
  eyebrow?: string
  title?: string
  value: string
  onPick: (d: string) => void
  onClose: () => void
  footerLabel?: string
}) {
  const [v, setV] = useState(value)
  return (
    <Dialog
      eyebrow={eyebrow}
      title={title}
      onClose={onClose}
      width={420}
      footer={
        <Btn className="ms-auto" onClick={onClose}>
          {tr('Done')}
        </Btn>
      }
    >
      <Calendar
        value={v}
        onPick={(d) => {
          setV(d)
          onPick(d)
        }}
      />
      <div className="d-flex align-items-center justify-content-between rounded-2 bg-body-secondary px-3 py-2">
        <p className="text-body-secondary">{footerLabel}</p>
        <p className="fw-semibold text-primary-emphasis">{v ? formatDate(v) : '—'}</p>
      </div>
    </Dialog>
  )
}

export function AddTaskModal({
  subjects,
  onSave,
  onClose,
}: {
  subjects: Subject[]
  onSave: (t: Omit<Todo, 'id' | 'done'>) => void
  onClose: () => void
}) {
  const [title, setTitle] = useState('')
  const [subjectId, setSubjectId] = useState<string | null>(subjects[0]?.id ?? null)
  const [deadline, setDeadline] = useState(today())
  const [intensity, setIntensity] = useState<Intensity>('medium')
  const [cal, setCal] = useState(false)
  const [sample, setSample] = useState(0)

  const commit = () => {
    if (!title.trim()) return
    onSave({ title: title.trim(), subjectId, deadline, intensity })
    onClose()
  }

  return (
    <>
      <Dialog
        eyebrow={tr('MY TO-DO LIST')}
        title={tr('Add a task')}
        onClose={onClose}
        width={580}
        description={tr('Name your task, tag a subject, and pick a deadline and effort level.')}
        footer={
          <>
            <Btn v="ghost" onClick={onClose}>
              {tr('Cancel')}
            </Btn>
            <Btn disabled={!title.trim()} onClick={commit}>
              {tr('Add task')}
            </Btn>
          </>
        }
      >
        <div>
          <Label>{tr('Task name')}</Label>
          <Input
            autoFocus
            placeholder={tr('What do you need to work on?')}
            value={title}
            maxLength={200}
            onChange={(e) => setTitle(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && commit()}
          />
          <div className="d-flex align-items-center justify-content-between mt-1 small">
            <span className="text-body-tertiary">{tr('Need an idea?')}</span>
            <button
              type="button"
              onClick={() => {
                setTitle(tr(SAMPLES[sample % SAMPLES.length]))
                setSample((s) => s + 1)
              }}
              className="btn btn-link btn-sm p-0"
            >
              {tr('Try sample task')}
            </button>
          </div>
        </div>

        <div>
          <Label aside={subjectLabel(subjects, subjectId)}>{tr('Subject tag')}</Label>
          <div className="d-flex flex-wrap gap-2">
            {subjects.map((s) => (
              <Btn key={s.id} v={subjectId === s.id ? 'chipOn' : 'chip'} size="sm" className="mw-100 text-truncate" onClick={() => setSubjectId(s.id)}>
                {s.code || s.name}
              </Btn>
            ))}
            <Btn v={subjectId === null ? 'chipOn' : 'chip'} size="sm" onClick={() => setSubjectId(null)}>
              {tr('Personal')}
            </Btn>
          </div>
        </div>

        <div>
          <Label aside={formatDate(deadline)}>{tr('Deadline')}</Label>
          <Btn v="chip" size="sm" onClick={() => setCal(true)}>
            {tr('Choose date')}
          </Btn>
        </div>

        <div>
          <Label aside={tr(INTENSITIES[intensity])}>{tr('Intensity')}</Label>
          <div className="d-flex flex-wrap gap-2">
            {(Object.keys(INTENSITIES) as Intensity[]).map((i) => (
              <Btn key={i} v={intensity === i ? 'chipOn' : 'chip'} size="sm" onClick={() => setIntensity(i)}>
                {tr(INTENSITIES[i])}
              </Btn>
            ))}
          </div>
        </div>
      </Dialog>
      {cal && <CalendarModal value={deadline} onPick={setDeadline} onClose={() => setCal(false)} />}
    </>
  )
}

function FilterRow({ title, sub, onClick }: { title: string; sub: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="list-group-item list-group-item-action d-flex align-items-center justify-content-between gap-3"
    >
      <div className="overflow-hidden">
        <p className="fw-semibold text-truncate">{title}</p>
        <p className="small text-body-secondary">{sub}</p>
      </div>
      <span className="fw-semibold text-primary-emphasis">→</span>
    </button>
  )
}

export function FilterModal({ subjects, onPick, onClose }: { subjects: Subject[]; onPick: (f: string) => void; onClose: () => void }) {
  const pick = (f: string) => {
    onPick(f)
    onClose()
  }
  return (
    <Dialog eyebrow={tr('MY TO-DO LIST')} title={tr('Filter by subject')} onClose={onClose} width={470} description={tr('Show open tasks for a specific course or personal list.')}>
      <div className="modal-scroll list-group">
        <FilterRow title={tr('All subjects')} sub={tr('Show every open task')} onClick={() => pick('all')} />
        {subjects.map((s) => (
          <FilterRow key={s.id} title={s.name} sub={s.code || tr('No course code')} onClick={() => pick(s.id)} />
        ))}
        <FilterRow title={tr('Personal')} sub={tr('Tasks without a course')} onClick={() => pick('personal')} />
      </div>
    </Dialog>
  )
}

export function HistoryModal({
  todos,
  subjects,
  onUndo,
  onClose,
}: {
  todos: Todo[]
  subjects: Subject[]
  onUndo: (id: string) => void
  onClose: () => void
}) {
  const done = todos.filter((t) => t.done).sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  return (
    <Dialog
      eyebrow={tr('MY TO-DO LIST')}
      title={tr('Completion history')}
      onClose={onClose}
      width={600}
      description={tr('Finished tasks move here. Uncheck any task to return it to your open list.')}
      footer={
        <Btn className="ms-auto" onClick={onClose}>
          {tr('Back to list')}
        </Btn>
      }
    >
      <div className="modal-scroll vstack gap-2">
        {done.length === 0 && <p className="text-body-secondary">{tr('No completed tasks yet.')}</p>}
        {done.map((t) => (
          <div key={t.id} className="d-flex align-items-center gap-3 rounded-2 border bg-body-tertiary px-3 py-2">
            <Check on onChange={() => onUndo(t.id)} label={tr('Reopen {task}', { task: t.title })} />
            <div className="flex-grow-1 overflow-hidden">
              <p className="fw-semibold text-truncate">{t.title}</p>
              <p className="small fw-semibold text-success">{subjectLabel(subjects, t.subjectId)}</p>
            </div>
            <p className="small text-nowrap text-body-secondary">{t.completedAt ? formatDate(t.completedAt) : ''}</p>
          </div>
        ))}
      </div>
    </Dialog>
  )
}
