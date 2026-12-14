import { useState } from 'react'
import { Btn, Calendar, Check, Dialog, Input, Label } from '../components/ui'
import { today } from '../lib/db'
import { formatDate, subjectLabel } from '../lib/game'
import type { Intensity, Subject, Todo } from '../lib/types'

const SAMPLES = [
  'GUI review checklist',
  'Finish lab report draft',
  'Practice 10 quiz questions',
  'Outline final project',
  'Read chapter 4 notes',
]

export function CalendarModal({
  eyebrow = 'MY TO-DO LIST',
  title = 'Choose deadline',
  value,
  onPick,
  onClose,
  footerLabel = 'Selected deadline',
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
    <Dialog eyebrow={eyebrow} title={title} onClose={onClose} width={420}>
      <Calendar
        value={v}
        onPick={(d) => {
          setV(d)
          onPick(d)
        }}
      />
      <div className="flex items-center justify-between rounded-xl bg-[#f6edd8] px-3.5 py-2.5 text-[13px]">
        <p className="text-[#66563c]">{footerLabel}</p>
        <p className="font-semibold text-[#84561b]">{v ? formatDate(v) : '—'}</p>
      </div>
      <div className="flex justify-end">
        <Btn onClick={onClose}>Done</Btn>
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
        eyebrow="MY TO-DO LIST"
        title="Add a task"
        onClose={onClose}
        width={580}
        description="Name your task, tag a subject, and pick a deadline and effort level."
      >
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label>Task name</Label>
            <Input
              autoFocus
              placeholder="What do you need to work on?"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && commit()}
            />
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[#7a6950]">Need an idea?</span>
              <button
                type="button"
                onClick={() => {
                  setTitle(SAMPLES[sample % SAMPLES.length])
                  setSample((s) => s + 1)
                }}
                className="cursor-pointer font-semibold text-[#825110] underline underline-offset-2"
              >
                Try sample task
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label aside={subjectLabel(subjects, subjectId)}>Subject tag</Label>
            <div className="flex flex-wrap gap-1.5">
              {subjects.map((s) => (
                <Btn key={s.id} v={subjectId === s.id ? 'chipOn' : 'chip'} className="!py-1.5 !text-[13px]" onClick={() => setSubjectId(s.id)}>
                  {s.code || s.name}
                </Btn>
              ))}
              <Btn v={subjectId === null ? 'chipOn' : 'chip'} className="!py-1.5 !text-[13px]" onClick={() => setSubjectId(null)}>
                Personal
              </Btn>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label aside={formatDate(deadline)}>Deadline</Label>
            <div>
              <Btn v="chip" className="!py-1.5 !text-[13px]" onClick={() => setCal(true)}>
                Choose date
              </Btn>
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <Label aside={intensity[0].toUpperCase() + intensity.slice(1)}>Intensity</Label>
            <div className="flex flex-wrap gap-1.5">
              {(['light', 'medium', 'heavy'] as Intensity[]).map((i) => (
                <Btn key={i} v={intensity === i ? 'chipOn' : 'chip'} className="!py-1.5 !text-[13px]" onClick={() => setIntensity(i)}>
                  {i === 'light' ? 'Light · 15m' : i === 'medium' ? 'Medium · 25m' : 'Heavy · 50m'}
                </Btn>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between pt-1">
          <Btn v="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn disabled={!title.trim()} onClick={commit}>
            Add task
          </Btn>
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
      className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-[#e3cfa9] bg-[#fffdf7] px-4 py-3 text-left transition-all hover:-translate-y-0.5 hover:bg-white"
    >
      <div className="min-w-0">
        <p className="truncate text-[14.5px] font-semibold text-[#2c293e]">{title}</p>
        <p className="text-[12px] text-[#6b5c47]">{sub}</p>
      </div>
      <span className="text-[16px] font-semibold text-[#84561b]">→</span>
    </button>
  )
}

export function FilterModal({ subjects, onPick, onClose }: { subjects: Subject[]; onPick: (f: string) => void; onClose: () => void }) {
  const pick = (f: string) => {
    onPick(f)
    onClose()
  }
  return (
    <Dialog eyebrow="MY TO-DO LIST" title="Filter by subject" onClose={onClose} width={470} description="Show open tasks for a specific course or personal list.">
      <div className="flex max-h-[55vh] flex-col gap-2.5 overflow-auto pr-1">
        <FilterRow title="All subjects" sub="Show every open task" onClick={() => pick('all')} />
        {subjects.map((s) => (
          <FilterRow key={s.id} title={s.name} sub={s.code || 'No course code'} onClick={() => pick(s.id)} />
        ))}
        <FilterRow title="Personal" sub="Tasks without a course" onClick={() => pick('personal')} />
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
      eyebrow="MY TO-DO LIST"
      title="Completion history"
      onClose={onClose}
      width={600}
      description="Finished tasks move here. Uncheck any task to return it to your open list."
    >
      <div className="flex max-h-[50vh] flex-col gap-2 overflow-auto pr-1">
        {done.length === 0 && <p className="py-4 text-[14px] text-[#6b5c47]">No completed tasks yet.</p>}
        {done.map((t) => (
          <div key={t.id} className="flex items-center gap-3 rounded-xl border border-[#e3cfa9] bg-[#fffdf7] px-3.5 py-2.5">
            <Check on onChange={() => onUndo(t.id)} label={`Mark ${t.title} as not done`} />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-semibold text-[#2c293e]">{t.title}</p>
              <p className="text-[11.5px] font-semibold text-[#286947]">{subjectLabel(subjects, t.subjectId)}</p>
            </div>
            <p className="whitespace-nowrap text-[12px] text-[#6b5c47]">{t.completedAt ? formatDate(t.completedAt) : ''}</p>
          </div>
        ))}
      </div>
      <div className="flex justify-end">
        <Btn onClick={onClose}>Back to list</Btn>
      </div>
    </Dialog>
  )
}
