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
    <div className="flex size-14 shrink-0 items-center justify-center rounded-xl bg-[#fffaf0]/90">
      <img alt="" className="block shrink-0" style={{ width: EMBLEM_SIZES[k] * 0.72, height: EMBLEM_SIZES[k] * 0.72 }} src={EMBLEMS[k]} />
    </div>
  )
}

export default function ManageSubjects() {
  const { data, update, go, toast } = useUser()
  const [viewing, setViewing] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const [expandedWeights, setExpandedWeights] = useState<Record<string, boolean>>({})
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

  const toggleWeights = (id: string) => setExpandedWeights((prev) => ({ ...prev, [id]: !prev[id] }))

  return (
    <PageWrap>
      {/* Top Action Bar (Figma #394:1265) */}
      <Card className="flex flex-col gap-5 p-6 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#2c293e]">Manage subjects</h1>
          <p className="mt-0.5 text-[14.5px] text-[#66563c]">
            {archive ? `${archive.label} (Archived)` : `${st.semesterLabel} · ${st.schoolYear}`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative" ref={menuRef}>
            <Pill tone="outline" onClick={() => setMenu((m) => !m)} aria-expanded={menu}>
              <img alt="" className="size-4" src="/assets/66ca7e63c3374eac.svg" />
              <span>Previous Semester</span>
              <img alt="" className={`h-2 w-3 transition-transform ${menu ? 'rotate-180' : ''}`} src="/assets/46f47ef108d84a4f.svg" />
            </Pill>
            {menu && (
              <div
                role="menu"
                className="anim-card-pop absolute left-0 top-[44px] z-20 flex w-[240px] flex-col gap-1 rounded-2xl border border-[#cfa864] bg-[#fffaf0] p-2 shadow-[0_16px_34px_rgba(44,41,62,0.22)]"
              >
                {data.semesters.length === 0 && (
                  <p className="px-3 py-2 text-[13px] text-[#6b5c47]">
                    No archived semesters yet. Start a new semester to archive this term.
                  </p>
                )}
                {[...data.semesters].reverse().map((sem) => (
                  <button
                    key={sem.id}
                    role="menuitem"
                    type="button"
                    onClick={() => {
                      setViewing(sem.id)
                      setMenu(false)
                    }}
                    className={`cursor-pointer rounded-xl px-3 py-2 text-left text-[13.5px] font-semibold text-[#2c293e] hover:bg-[#f6ead0] ${
                      viewing === sem.id ? 'bg-[#f6ead0]' : ''
                    }`}
                  >
                    {sem.label}
                    <span className="block text-[11.5px] font-normal text-[#6b5c47]">{sem.subjects.length} subjects</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <Pill tone="dark" onClick={() => setModal({ kind: 'semester' })}>
            <span>+</span> New Semester
          </Pill>

          {archive ? (
            <Pill tone="orange" onClick={() => setViewing(null)}>
              ← Current term
            </Pill>
          ) : (
            <Pill tone="orange" onClick={() => setModal({ kind: 'add' })}>
              <span>+</span> Add Subject
            </Pill>
          )}
        </div>
      </Card>

      {/* Track Lists Panel (Figma #394:1157) */}
      <Card className="flex min-h-[460px] flex-col gap-6 p-6">
        <SectionTitle
          title="Track Lists"
          sub={archive ? 'Archived subjects and grade standings from this term' : 'Manage enrolled courses, grade weights, and journey progress'}
          right={
            <CountPill>
              {list.length} {list.length === 1 ? 'subject' : 'subjects'}
            </CountPill>
          }
        />

        {list.length === 0 ? (
          <div className="mx-auto my-auto flex max-w-[420px] flex-col items-center gap-2.5 rounded-2xl border border-[#e6d1a7] bg-[#fff6dc] px-8 py-9 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#856225]">
              {data.semesters.length ? 'New Semester' : 'Get Started'}
            </p>
            <p className="text-[22px] font-bold text-[#2c293e]">No subjects yet</p>
            <p className="text-[14px] text-[#695b43]">Add your courses for this term to track grades and build study journeys.</p>
            {!archive && (
              <Pill tone="orange" className="mt-2" onClick={() => setModal({ kind: 'add' })}>
                + Add Subject
              </Pill>
            )}
          </div>
        ) : (
          <div className="anim-stagger grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {list.map((s, i) => {
              const tone = CARD_TONES[i % CARD_TONES.length]
              const track = data.tracks.find((t) => t.subjectId === s.id)
              const g = subjectGrade(s)
              const showWeights = expandedWeights[s.id] ?? true
              return (
                <div
                  key={s.id}
                  className="gradey-card-hover flex flex-col gap-4 rounded-2xl border p-5"
                  style={{ background: tone.bg, borderColor: tone.border }}
                >
                  <div className="flex items-center gap-3.5">
                    <Emblem i={i} />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[16.5px] font-bold text-[#2c293e]">{s.name}</p>
                      <p className="text-[12.5px] font-medium text-[#685639]">
                        {s.code || 'No course code'} · {s.units}u
                      </p>
                    </div>
                    <span className="shrink-0 text-[18px] font-bold tabular-nums text-[#2c293e]">
                      {formatGrade(g, st.gradeSystem)}
                    </span>
                  </div>

                  {/* Grade health points bar (Figma #394:1399) */}
                  <div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#fffaf0]/90">
                      <div
                        className="h-full rounded-full transition-[width] duration-700"
                        style={{ width: `${Math.min(100, g ?? 0)}%`, background: g != null && g >= st.passingGrade ? '#286947' : tone.accent }}
                      />
                    </div>
                  </div>

                  {/* Toggleable Computation Weight tags (Figma #394:1464) */}
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() => toggleWeights(s.id)}
                      className="flex cursor-pointer items-center justify-between text-[11.5px] font-bold uppercase tracking-[0.08em] text-[#685639] hover:text-[#2c293e]"
                    >
                      <span>Computation Weights</span>
                      <span>{showWeights ? '▾' : '▸'}</span>
                    </button>
                    {showWeights && (
                      <div className="anim-accordion-in flex flex-wrap gap-1.5">
                        {s.categories.map((c) => (
                          <span
                            key={c.id}
                            className="rounded-full bg-[#fffaf0]/90 px-2.5 py-0.5 text-[11.5px] font-semibold text-[#5a4a33]"
                          >
                            {c.name} {c.weight}%
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-black/8 pt-3">
                    <span className="rounded-full bg-[#fffaf0] px-2.5 py-1 text-[11.5px] font-semibold text-[#685639]">
                      {archive
                        ? 'Archived track'
                        : track
                          ? `Journey · ${track.levels.filter((l) => l.done).length}/${track.levels.length}`
                          : 'No journey yet'}
                    </span>
                    {!archive && (
                      <div className="flex gap-1.5">
                        <Btn v="ghost" className="!bg-white/90 !px-2.5 !py-1 !text-[12px]" onClick={() => setModal({ kind: 'edit', s })}>
                          Edit
                        </Btn>
                        <Btn
                          v="ghost"
                          className="!bg-white/90 !px-2.5 !py-1 !text-[12px] !text-[#b8432e]"
                          onClick={() => setModal({ kind: 'delete', s })}
                        >
                          Delete
                        </Btn>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {!archive && list.length > 0 && (
          <p className="text-[13px] text-[#6b5c47]">
            Tip: open{' '}
            <button type="button" className="cursor-pointer font-semibold text-[#84561b] underline" onClick={() => go('grades')}>
              Grades
            </button>{' '}
            to record individual scores and class attendance.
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
              if (d.subjects.length) {
                d.semesters.push({
                  id: uid(),
                  label: `${d.settings.semesterLabel} · ${d.settings.schoolYear}`,
                  subjects: d.subjects,
                })
              }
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
    <Dialog
      eyebrow="MANAGE SUBJECTS"
      title="Start a new semester"
      onClose={onClose}
      width={500}
      description={`Your ${data.subjects.length} current subject${data.subjects.length === 1 ? '' : 's'} will archive under Previous Semester.`}
    >
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>Semester</Label>
          <Input value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <div className="flex flex-col gap-1.5">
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
