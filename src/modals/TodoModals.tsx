import { useState } from 'react'
import { Btn, Calendar, Check, Dialog, Input, Label } from '../components/ui'
import { today } from '../lib/db'
import { formatDate, subjectLabel } from '../lib/game'
import type { Intensity, Subject, Todo } from '../lib/types'

const SAMPLES = ['GUI review checklist', 'Finish lab report draft', 'Practice 10 quiz questions', 'Outline final project', 'Read chapter 4 notes']

export function CalendarModal({ eyebrow = 'MY TO-DO LIST', title = 'Choose deadline', value, onPick, onClose, footerLabel = 'Selected deadline' }: { eyebrow?: string; title?: string; value: string; onPick: (d: string) => void; onClose: () => void; footerLabel?: string }) {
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
      <div className="font-inter-regular flex items-center justify-between rounded-[8px] bg-[#f6edd8] px-[12px] py-[10px] text-[13px]">
        <p className="text-[#66563c]">{footerLabel}</p>
        <p className="font-inter-medium text-[#84561b]">{v ? formatDate(v) : '—'}</p>
      </div>
      <div className="flex justify-end">
        <Btn onClick={onClose}>Done</Btn>
      </div>
    </Dialog>
  )
}

export function AddTaskModal({ subjects, onSave, onClose }: { subjects: Subject[]; onSave: (t: Omit<Todo, 'id' | 'done'>) => void; onClose: () => void }) {
  const [title, setTitle] = useState('')
  const [subjectId, setSubjectId] = useState<string | null>(subjects[0]?.id ?? null)
  const [deadline, setDeadline] = useState(today())
  const [intensity, setIntensity] = useState<Intensity>('medium')
  const [cal, setCal] = useState(false)
  const [sample, setSample] = useState(0)
  return (
    <>
      <Dialog eyebrow="MY TO-DO LIST" title="Add a task" onClose={onClose} width={610} description="Enter a task name, then choose a subject tag, deadline and intensity.">
        <div className="flex flex-col gap-[17px]">
          <div className="flex flex-col gap-[7px]">
            <Label>Task name</Label>
            <Input autoFocus placeholder="What do you need to do?" value={title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && title.trim() && (onSave({ title: title.trim(), subjectId, deadline, intensity }), onClose())} />
            <div className="flex items-center gap-[10px]">
              <p className="font-inter-regular flex-1 text-[12px] text-[#685846]">Need inspiration?</p>
              <button
                type="button"
                onClick={() => {
                  setTitle(SAMPLES[sample % SAMPLES.length])
                  setSample((s) => s + 1)
                }}
                className="font-inter-semibold cursor-pointer py-[3px] text-[13px] text-[#825110] underline"
              >
                Use another sample
              </button>
            </div>
          </div>
          <div className="flex flex-col gap-[7px]">
            <Label aside={subjectLabel(subjects, subjectId)}>Subject tag</Label>
            <div className="flex flex-wrap gap-[6px]">
              {subjects.map((s) => (
                <Btn key={s.id} v={subjectId === s.id ? 'chipOn' : 'chip'} onClick={() => setSubjectId(s.id)}>
                  {s.code || s.name}
                </Btn>
              ))}
              <Btn v={subjectId === null ? 'chipOn' : 'chip'} onClick={() => setSubjectId(null)}>
                Personal
              </Btn>
            </div>
          </div>
          <div className="flex flex-col gap-[7px]">
            <Label aside={formatDate(deadline)}>Deadline</Label>
            <div>
              <Btn v="chip" onClick={() => setCal(true)}>
                Choose date
              </Btn>
            </div>
          </div>
          <div className="flex flex-col gap-[7px]">
            <Label aside={intensity[0].toUpperCase() + intensity.slice(1)}>Intensity</Label>
            <div className="flex flex-wrap gap-[6px]">
              {(['light', 'medium', 'heavy'] as Intensity[]).map((i) => (
                <Btn key={i} v={intensity === i ? 'chipOn' : 'chip'} onClick={() => setIntensity(i)}>
                  {i === 'light' ? 'Light · 15m' : i === 'medium' ? 'Medium · 25m' : 'Heavy · 50m'}
                </Btn>
              ))}
            </div>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <Btn v="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn
            disabled={!title.trim()}
            onClick={() => {
              onSave({ title: title.trim(), subjectId, deadline, intensity })
              onClose()
            }}
          >
            Add task
          </Btn>
        </div>
      </Dialog>
      {cal && <CalendarModal value={deadline} onPick={setDeadline} onClose={() => setCal(false)} />}
    </>
  )
}

function Row({ title, sub, onClick }: { title: string; sub: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex w-full cursor-pointer items-center justify-between rounded-[10px] border border-[#dcc69d] bg-[#fffcf5] px-[13px] py-[11px] text-left transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-white">
      <div className="flex min-w-0 flex-col gap-[2px]">
        <p className="font-inter-semibold truncate text-[15px] leading-[21px] text-[#2c293e]">{title}</p>
        <p className="font-inter-regular text-[12px] leading-[17px] text-[#66563c]">{sub}</p>
      </div>
      <p className="font-inter-medium text-[19px] leading-[27px] text-[#84561b]">→</p>
    </button>
  )
}

export function FilterModal({ subjects, onPick, onClose }: { subjects: Subject[]; onPick: (f: string) => void; onClose: () => void }) {
  const pick = (f: string) => (onPick(f), onClose())
  return (
    <Dialog eyebrow="MY TO-DO LIST" title="Filter by subject" onClose={onClose} width={490} description="Choose a subject to show only its open tasks.">
      <div className="flex max-h-[55vh] flex-col gap-[12px] overflow-auto">
        <Row title="All subjects" sub="Show every open task" onClick={() => pick('all')} />
        {subjects.map((s) => (
          <Row key={s.id} title={s.name} sub={s.code || 'No code'} onClick={() => pick(s.id)} />
        ))}
        <Row title="Personal" sub="Tasks without a course" onClick={() => pick('personal')} />
      </div>
    </Dialog>
  )
}

export function HistoryModal({ todos, subjects, onUndo, onClose }: { todos: Todo[]; subjects: Subject[]; onUndo: (id: string) => void; onClose: () => void }) {
  const done = todos.filter((t) => t.done).sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''))
  return (
    <Dialog eyebrow="MY TO-DO LIST" title="Completion history" onClose={onClose} width={630} description="Completed tasks are removed from your widget. Uncheck one to move it back to your list.">
      <div className="flex max-h-[50vh] flex-col gap-[8px] overflow-auto">
        {done.length === 0 && <p className="font-inter-regular text-[14px] text-[#66563c]">Nothing completed yet.</p>}
        {done.map((t) => (
          <div key={t.id} className="flex items-center gap-[11px] rounded-[10px] border border-[#dcc69d] bg-[#fffcf5] px-[12px] py-[10px]">
            <div className="flex items-center rounded-[7px] bg-[#e6f0e2] px-[7px] py-[4px]">
              <Check on onChange={() => onUndo(t.id)} label={`Mark ${t.title} as not done`} />
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-px">
              <p className="font-inter-semibold truncate text-[14px] leading-[20px] text-[#2c293e]">{t.title}</p>
              <p className="font-inter-bold text-[12px] leading-[17px] text-[#386347]">{subjectLabel(subjects, t.subjectId)}</p>
            </div>
            <p className="font-inter-regular whitespace-nowrap text-[12px] text-[#66563c]">{t.completedAt ? formatDate(t.completedAt) : ''}</p>
          </div>
        ))}
      </div>
      <div>
        <Btn onClick={onClose}>Back to list</Btn>
      </div>
    </Dialog>
  )
}
