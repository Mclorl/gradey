import { useEffect, useRef, useState } from 'react'
import { Btn, Card, CountPill, Dialog, Input, Label, PageWrap, Pill, SectionTitle } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { uid } from '../lib/db'
import { CARD_TONES, EMBLEM_SIZES, EMBLEMS, formatGrade, subjectGrade } from '../lib/game'
import { newSubject, nextSemester, removeSubject } from '../lib/subjects'
import type { Subject } from '../lib/types'
import { DeleteSubjectModal, SubjectModal } from '../modals/SubjectModals'

function Emblem({ i }: { i: number }) {
  const k = i % EMBLEMS.length
  return (
    <div className="flex size-[68px] shrink-0 items-center justify-center overflow-clip rounded-[12px] bg-[#fffaedcc]">
      <img alt="" className="block shrink-0" style={{ width: EMBLEM_SIZES[k], height: EMBLEM_SIZES[k] }} src={EMBLEMS[k]} />
    </div>
  )
}

export function SubjectTile({ s, i, children, footer }: { s: Subject; i: number; children?: React.ReactNode; footer: React.ReactNode }) {
  const tone = CARD_TONES[i % CARD_TONES.length]
  return (
    <div className="anim-card-pop flex flex-col gap-[22px] overflow-clip rounded-[14px] border px-[20px] pb-[18px] pt-[20px]" style={{ background: tone.bg, borderColor: tone.border, animationDelay: `${i * 50}ms` }}>
      <div className="flex items-center gap-[16px]">
        <Emblem i={i} />
        <div className="flex min-w-0 flex-1 flex-col gap-[5px]">
          <p className="font-inter-bold text-[18px] text-[#2c293e]">{s.name}</p>
          <p className="font-inter-medium whitespace-nowrap text-[14px] text-[#685639]">{s.code || 'No course code'}</p>
        </div>
        {children}
      </div>
      <div className="flex flex-wrap items-center gap-2">{footer}</div>
    </div>
  )
}

const tag = 'font-inter-semibold rounded-[20px] bg-[#fffaed] px-[11px] py-[5px] text-[12px] text-[#685639]'

export default function ManageSubjects() {
  const { data, update, go, toast } = useUser()
  const [viewing, setViewing] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const [modal, setModal] = useState<null | { kind: 'add' } | { kind: 'edit' | 'delete'; s: Subject } | { kind: 'semester' }>(null)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (sessionStorage.getItem('gradey:open-add-subject') === '1') {
      sessionStorage.removeItem('gradey:open-add-subject')
      setModal({ kind: 'add' })
    }
  }, [])
  const st = data.settings
  const archive = data.semesters.find((x) => x.id === viewing) ?? null
  const list = archive ? archive.subjects : data.subjects

  useEffect(() => {
    if (!menu) return
    const down = (e: MouseEvent) => !menuRef.current?.contains(e.target as Node) && setMenu(false)
    document.addEventListener('mousedown', down)
    return () => document.removeEventListener('mousedown', down)
  }, [menu])

  return (
    <PageWrap>
      <Card className="flex flex-col gap-5 px-[28px] py-[28px] lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-1">
          <p className="font-inter-bold text-[24px] leading-[34px] text-[#2c293e]">Manage subjects</p>
          <p className="font-inter-regular text-[16px] leading-[22px] text-[#454545]">{archive ? archive.label : `${st.semesterLabel} · ${st.schoolYear}`}</p>
        </div>
        <div className="flex flex-wrap items-center gap-[20px]">
          <div className="relative" ref={menuRef}>
            <Pill tone="outline" onClick={() => setMenu((m) => !m)} aria-expanded={menu} className="w-[205px] !justify-between !px-[9px]">
              <img alt="" className="h-[16px] w-[17px]" src="/assets/66ca7e63c3374eac.svg" />
              <span>Previous Semester</span>
              <img alt="" className={`h-[9px] w-[13px] transition-transform ${menu ? 'rotate-180' : ''}`} src="/assets/46f47ef108d84a4f.svg" />
            </Pill>
            {menu && (
              <div role="menu" className="anim-card-pop absolute left-0 top-[42px] z-20 flex w-[240px] flex-col gap-0.5 rounded-[12px] border border-[#b99252] bg-[#fff9e8] p-2 shadow-[0px_14px_30px_0px_#2c293e3d]">
                {data.semesters.length === 0 && <p className="font-inter-regular px-3 py-2 text-[13px] text-[#66563c]">No previous semesters yet. Start a new semester to archive this one.</p>}
                {[...data.semesters].reverse().map((sem) => (
                  <button key={sem.id} role="menuitem" type="button" onClick={() => (setViewing(sem.id), setMenu(false))} className={`font-inter-semibold cursor-pointer rounded-[8px] px-3 py-2 text-left text-[14px] text-[#2c293e] hover:bg-[#f6edd8] ${viewing === sem.id ? 'bg-[#f6edd8]' : ''}`}>
                    {sem.label}
                    <span className="font-inter-regular block text-[12px] text-[#66563c]">{sem.subjects.length} subjects</span>
                  </button>
                ))}
              </div>
            )}
          </div>
          <Pill tone="dark" onClick={() => setModal({ kind: 'semester' })} className="w-[165px]">
            <span>+</span> New Semester
          </Pill>
          {archive ? (
            <button type="button" onClick={() => setViewing(null)} className="font-inter-semibold cursor-pointer rounded-[9px] border border-[#8f5e22] bg-[#ffb545] px-[17px] py-[11px] text-[15px] leading-[normal] text-[#2c293e] transition-transform hover:-translate-y-0.5 active:scale-95">
              ← Current term
            </button>
          ) : (
            <Pill tone="orange" onClick={() => setModal({ kind: 'add' })} className="!h-[36px] w-[166px] !rounded-[18px] !font-inter-semibold">
              + Add Subject
            </Pill>
          )}
        </div>
      </Card>

      <Card className="flex min-h-[520px] flex-col gap-[28px] px-[27px] pb-[28px] pt-[23px]">
        <SectionTitle title="Track Lists" sub={archive ? 'Archived tracks for this semester' : 'Edit and manage your subjects'} right={<CountPill>{list.length} subjects</CountPill>} />
        {list.length === 0 ? (
          <div className="mx-auto mt-[56px] flex flex-col items-center gap-[11px] rounded-[13px] border border-[#e6d1a7] bg-[#fff7df] px-[42px] py-[28px] text-center">
            <p className="font-inter-bold text-[13px] text-[#856225]">{data.semesters.length ? 'NEW SEMESTER' : 'GET STARTED'}</p>
            <p className="font-inter-bold text-[25px] text-[#2c293e]">No subjects yet</p>
            <p className="font-inter-regular text-[16px] text-[#695b43]">Add your first subject to this semester.</p>
            {!archive && (
              <button type="button" onClick={() => setModal({ kind: 'add' })} className="font-inter-semibold cursor-pointer rounded-[16px] border border-[#a16b24] bg-[#ffb545] px-[17px] py-[8px] text-[14px] text-[#2c293e] transition-transform hover:-translate-y-0.5 active:scale-95">
                + Add Subject
              </button>
            )}
          </div>
        ) : (
          <div className="grid gap-[20px] md:grid-cols-2 xl:grid-cols-3">
            {list.map((s, i) => {
              const track = data.tracks.find((t) => t.subjectId === s.id)
              const g = subjectGrade(s)
              return archive ? (
                <SubjectTile key={s.id} s={s} i={i} footer={<span className={tag}>Archived track</span>}>
                  {g != null && <span className="font-inter-bold text-[15px] text-[#2c293e]">{formatGrade(g, st.gradeSystem)}</span>}
                </SubjectTile>
              ) : (
                <SubjectTile
                  key={s.id}
                  s={s}
                  i={i}
                  footer={
                    <>
                      <span className={tag}>{track ? `Journey · ${track.levels.filter((l) => l.done).length}/${track.levels.length}` : 'No journey yet'}</span>
                      <span className="ml-auto flex gap-1.5">
                        <Btn v="ghost" className="!px-3 !py-1.5 !text-[12px]" onClick={() => setModal({ kind: 'edit', s })}>
                          Edit
                        </Btn>
                        <Btn v="ghost" className="!px-3 !py-1.5 !text-[12px] !text-[#a8452f]" onClick={() => setModal({ kind: 'delete', s })}>
                          Delete
                        </Btn>
                      </span>
                    </>
                  }
                >
                  <span className="font-inter-bold text-[15px] text-[#2c293e]">{formatGrade(g, st.gradeSystem)}</span>
                </SubjectTile>
              )
            })}
          </div>
        )}
        {!archive && list.length > 0 && (
          <p className="font-inter-regular text-[13px] text-[#66563c]">
            Tip: open{' '}
            <button type="button" className="font-inter-semibold cursor-pointer text-[#84561b] underline" onClick={() => go('grades')}>
              Grades
            </button>{' '}
            to log scores and attendance for each subject.
          </p>
        )}
      </Card>

      {modal?.kind === 'add' && (
        <SubjectModal
          defaults={st.defaultWeights}
          onClose={() => setModal(null)}
          onSave={(v) =>
            update((d) => {
              const s = newSubject(v.name, v.code, d.settings, v.units)
              s.categories = v.categories
              d.subjects.push(s)
              log(d, `Added subject ${s.name}`, 'subject')
            })
          }
        />
      )}
      {modal?.kind === 'edit' && (
        <SubjectModal
          subject={modal.s}
          defaults={st.defaultWeights}
          onClose={() => setModal(null)}
          onSave={(v) =>
            update((d) => {
              const s = d.subjects.find((x) => x.id === modal.s.id)
              if (s) Object.assign(s, v)
            })
          }
        />
      )}
      {modal?.kind === 'delete' && (
        <DeleteSubjectModal
          subject={modal.s}
          onClose={() => setModal(null)}
          onConfirm={() =>
            update((d) => {
              const s = removeSubject(d, modal.s.id)
              if (s) log(d, `Removed subject ${s.name}`, 'subject')
            })
          }
        />
      )}
      {modal?.kind === 'semester' && (
        <NewSemesterModal
          onClose={() => setModal(null)}
          onConfirm={(label, year) => {
            update((d) => {
              if (d.subjects.length) d.semesters.push({ id: uid(), label: `${d.settings.semesterLabel} · ${d.settings.schoolYear}`, subjects: d.subjects })
              d.subjects = []
              d.settings.semesterLabel = label
              d.settings.schoolYear = year
              log(d, `Started ${label} · ${year}`, 'subject')
            })
            setViewing(null)
            toast(`Welcome to ${label} · ${year}!`)
          }}
        />
      )}
    </PageWrap>
  )
}

function NewSemesterModal({ onClose, onConfirm }: { onClose: () => void; onConfirm: (label: string, year: string) => void }) {
  const { data } = useUser()
  const n = nextSemester(data.settings.semesterLabel, data.settings.schoolYear)
  const currentYear = new Date().getFullYear()
  const [label, setLabel] = useState(n.label)
  const [year, setYear] = useState(`${currentYear}-${currentYear + 1}`)
  return (
    <Dialog eyebrow="MANAGE SUBJECTS" title="Start a new semester" onClose={onClose} width={520} description={`Your ${data.subjects.length} current subject${data.subjects.length === 1 ? '' : 's'} will move to Previous Semester as archived tracks.`}>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-[7px]">
          <Label>Semester</Label>
          <Input value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <div className="flex flex-col gap-[7px]">
          <Label>School year</Label>
          <Input value={year} onChange={(e) => setYear(e.target.value)} />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <Btn v="ghost" onClick={onClose}>
          Cancel
        </Btn>
        <Btn
          disabled={!label.trim() || !year.trim()}
          onClick={() => {
            onConfirm(label.trim(), year.trim())
            onClose()
          }}
        >
          Start semester
        </Btn>
      </div>
    </Dialog>
  )
}
