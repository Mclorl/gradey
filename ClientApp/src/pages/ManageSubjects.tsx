import { useEffect, useRef, useState } from 'react'
import { Btn, Card, CountPill, Dialog, Input, Label, PageWrap, Pill, Progress, SectionTitle } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { uid } from '../lib/db'
import { CARD_TONES, EMBLEM_SIZES, EMBLEMS, formatGrade, subjectGrade } from '../lib/game'
import { archiveWarning, moveToCurrent, parseSchoolYear, semesterExists, subjectExists } from '../lib/semesters'
import { newSubject, nextSemester, removeSubject, setGrading } from '../lib/subjects'
import type { Semester, Subject } from '../lib/types'
import { DeleteSubjectModal, SubjectModal } from '../modals/SubjectModals'

function Emblem({ i }: { i: number }) {
  const k = i % EMBLEMS.length
  return (
    <span className="icon-tile bg-body-tertiary">
      <img alt="" style={{ width: EMBLEM_SIZES[k] * 0.72, height: EMBLEM_SIZES[k] * 0.72 }} src={EMBLEMS[k]} />
    </span>
  )
}

export default function ManageSubjects() {
  const { data, allData, archive, selectSemester, update, go, toast } = useUser()
  const [menu, setMenu] = useState(false)
  const [expandedWeights, setExpandedWeights] = useState<Record<string, boolean>>({})
  const [modal, setModal] = useState<null | { kind: 'add' } | { kind: 'edit' | 'delete' | 'move'; s: Subject } | { kind: 'semester' | 'rename' }>(() =>
    sessionStorage.getItem('gradey:open-add-subject') ? { kind: 'add' } : null,
  )
  useEffect(() => sessionStorage.removeItem('gradey:open-add-subject'), [])
  const menuRef = useRef<HTMLDivElement>(null)

  const st = data.settings
  const list = data.subjects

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
      <Card bodyClassName="d-flex flex-column flex-lg-row align-items-lg-center justify-content-between gap-3">
        <div>
          <h1 className="h2">Manage subjects</h1>
          <p className="text-body-secondary">
            {archive ? `${archive.label} (Archived)` : `${st.semesterLabel} · ${st.schoolYear}`}
          </p>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2">
          <div className="dropdown" ref={menuRef}>
            <Pill tone="outline" onClick={() => setMenu((m) => !m)} aria-expanded={menu}>
              <img alt="" width={16} height={16} src="/assets/66ca7e63c3374eac.svg" />
              <span>Previous Semester</span>
              <img alt="" width={12} height={8} className="chevron" src="/assets/46f47ef108d84a4f.svg" />
            </Pill>
            {menu && (
              <div role="menu" className="dropdown-menu show anim-card-pop" data-bs-popper="static">
                {data.semesters.length === 0 && (
                  <p className="px-2 py-1 small text-body-secondary">
                    No archived semesters yet. Start a new semester to archive this term.
                  </p>
                )}
                {[...data.semesters].reverse().map((sem) => (
                  <button
                    key={sem.id}
                    role="menuitem"
                    type="button"
                    onClick={() => {
                      selectSemester(sem.id)
                      setMenu(false)
                    }}
                    className={`dropdown-item fw-semibold ${archive?.id === sem.id ? 'active' : ''}`}
                  >
                    {sem.label}
                    <span className="d-block small fw-normal text-body-secondary">
                      {sem.subjects.length} {sem.subjects.length === 1 ? 'subject' : 'subjects'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {archive ? (
            <Pill tone="dark" onClick={() => setModal({ kind: 'rename' })}>
              Rename
            </Pill>
          ) : (
            <Pill tone="dark" onClick={() => setModal({ kind: 'semester' })}>
              <span>+</span> New Semester
            </Pill>
          )}

          {archive ? (
            <Pill tone="orange" onClick={() => selectSemester(null)}>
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
      <Card bodyClassName="vstack gap-4">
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
          <div className="empty-state mx-auto my-4 px-4 py-5">
            <p className="eyebrow">{data.semesters.length ? 'New Semester' : 'Get Started'}</p>
            <p className="h2 mt-2">No subjects yet</p>
            <p className="mt-1 empty-copy text-body-secondary">Add your courses for this term to track grades and build study journeys.</p>
            {!archive && (
              <Pill tone="orange" className="mt-3" onClick={() => setModal({ kind: 'add' })}>
                + Add Subject
              </Pill>
            )}
          </div>
        ) : (
          <div className="row row-cols-1 row-cols-md-2 row-cols-xl-3 g-3 anim-stagger">
            {list.map((s, i) => {
              const tone = CARD_TONES[i % CARD_TONES.length]
              const levels = data.tracks.filter((t) => t.subjectId === s.id).flatMap((t) => t.levels)
              const g = subjectGrade(s)
              const showWeights = expandedWeights[s.id] ?? true
              return (
                <div key={s.id} className="col">
                  <div
                    className="d-flex flex-column gap-3 h-100 rounded-3 p-3 gradey-card-hover"
                    style={{ background: tone.bg, border: `1px solid ${tone.border}` }}
                  >
                    <div className="d-flex align-items-center gap-3">
                      <Emblem i={i} />
                      <div className="flex-grow-1 overflow-hidden">
                        <p className="h4 text-truncate">{s.name}</p>
                        <p className="small text-body-secondary">
                          {s.code || 'No course code'} · {s.units}u
                        </p>
                      </div>
                      <span className="h4">{formatGrade(g, st.gradeSystem)}</span>
                    </div>

                    {/* Grade health points bar (Figma #394:1399) */}
                    <Progress
                      value={g ?? 0}
                      label={`${s.name} grade`}
                      color={g != null && g >= st.passingGrade ? '#286947' : tone.accent}
                      className="bg-body-tertiary"
                    />

                    {/* Toggleable Computation Weight tags (Figma #394:1464) */}
                    <div>
                      <button
                        type="button"
                        aria-expanded={showWeights}
                        onClick={() => toggleWeights(s.id)}
                        className="btn border-0 p-0 w-100 d-flex align-items-center justify-content-between eyebrow"
                      >
                        <span>Computation Weights</span>
                        <span>{showWeights ? '▾' : '▸'}</span>
                      </button>
                      {showWeights && (
                        <div className="vstack gap-2 mt-2 anim-accordion-in">
                          {s.parts.map((p) => (
                            <div key={p.id}>
                              {s.parts.length > 1 && (
                                <p className="mb-1 small fw-semibold">
                                  {p.name} {p.weight}%
                                </p>
                              )}
                              <div className="d-flex flex-wrap gap-1">
                                {p.categories.map((c) => (
                                  <span key={c.id} className="badge rounded-pill bg-body-tertiary text-body-secondary">
                                    {c.name} {c.weight}%
                                  </span>
                                ))}
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-auto border-top border-dark border-opacity-10 pt-3">
                      <span className="badge rounded-pill bg-body-tertiary text-body-secondary">
                        {levels.length
                          ? `Journey · ${levels.filter((l) => l.done).length}/${levels.length}`
                          : 'No journey yet'}
                      </span>
                      <div className="d-flex gap-2">
                        {archive && (
                          <Btn v="ghost" size="sm" onClick={() => setModal({ kind: 'move', s })}>
                            Move to current
                          </Btn>
                        )}
                        <Btn v="ghost" size="sm" onClick={() => setModal({ kind: 'edit', s })}>
                          Edit
                        </Btn>
                        {!archive && (
                          <Btn v="ghost" size="sm" className="text-danger" onClick={() => setModal({ kind: 'delete', s })}>
                            Delete
                          </Btn>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}

        {!archive && list.length > 0 && (
          <p className="text-body-secondary">
            Tip: open{' '}
            <button type="button" className="btn btn-link p-0 align-baseline" onClick={() => go('grades')}>
              Grades
            </button>{' '}
            to record individual scores and class attendance.
          </p>
        )}
      </Card>

      {modal?.kind === 'add' && (
        <SubjectModal
          defaults={st.defaultGrading}
          onClose={() => setModal(null)}
          onSave={(v) =>
            update((d) => {
              const s = newSubject(v.name, v.code, d.settings, v.units)
              setGrading(s, v.grading)
              d.subjects.push(s)
              log(d, `Added subject ${s.name}`, 'subject')
            })
          }
        />
      )}
      {modal?.kind === 'edit' && (
        <SubjectModal
          subject={modal.s}
          defaults={st.defaultGrading}
          warning={archiveWarning(archive)}
          onClose={() => setModal(null)}
          onSave={({ grading, ...v }) =>
            update((d) => {
              const s = d.subjects.find((x) => x.id === modal.s.id)
              if (!s) return
              Object.assign(s, v)
              setGrading(s, grading)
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
      {modal?.kind === 'move' && archive && (
        <MoveSubjectModal
          subject={modal.s}
          from={archive.label}
          to={`${st.semesterLabel} · ${st.schoolYear}`}
          taken={subjectExists(allData.subjects, modal.s)}
          onClose={() => setModal(null)}
          onConfirm={() => {
            update((d) => moveToCurrent(d, modal.s.id), null)
            if (archive.subjects.length === 1) selectSemester(null)
            toast(`${modal.s.name} moved to ${st.semesterLabel} · ${st.schoolYear}`)
          }}
        />
      )}
      {modal?.kind === 'rename' && archive && (
        <SemesterModal
          archive={archive}
          onClose={() => setModal(null)}
          onConfirm={(label, year) => {
            update((d) => {
              const x = d.semesters.find((y) => y.id === archive.id)
              if (x) x.label = `${label} · ${year}`
            })
            toast(`Semester renamed to ${label} · ${year}`)
          }}
        />
      )}
      {modal?.kind === 'semester' && (
        <SemesterModal
          onClose={() => setModal(null)}
          onConfirm={(label, year) => {
            const renaming = data.subjects.length === 0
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
              log(d, `${renaming ? 'Renamed semester to' : 'Started'} ${label} · ${year}`, 'subject')
            })
            toast(renaming ? `Semester renamed to ${label} · ${year}` : `Welcome to ${label} · ${year}!`)
          }}
        />
      )}
    </PageWrap>
  )
}

function MoveSubjectModal({
  subject,
  from,
  to,
  taken,
  onConfirm,
  onClose,
}: {
  subject: Subject
  from: string
  to: string
  taken: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Dialog
      title={`Move ${subject.name}?`}
      onClose={onClose}
      width={450}
      description={
        taken
          ? `${to} already has a subject with this name and code, so this one can’t be moved there.`
          : `It leaves ${from} and joins ${to}, with its scores, journeys, and tasks. You can’t move it back.`
      }
      footer={
        <>
          <Btn v="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn
            disabled={taken}
            onClick={() => {
              onConfirm()
              onClose()
            }}
          >
            Move subject
          </Btn>
        </>
      }
    />
  )
}

/** Starts the next semester, or renames one: the given archive, or a current semester without subjects. */
function SemesterModal({
  archive,
  onClose,
  onConfirm,
}: {
  archive?: Semester
  onClose: () => void
  onConfirm: (label: string, year: string) => void
}) {
  const { data } = useUser()
  const [start] = useState(() => {
    if (archive) {
      const [label, year = ''] = archive.label.split(' · ')
      return { label, year }
    }
    const n = nextSemester(data.settings.semesterLabel)
    let y = parseInt(n.year, 10)
    while (semesterExists(data, n.label, `${y}–${y + 1}`)) y++
    return { label: n.label, year: `${y}–${y + 1}` }
  })
  const [label, setLabel] = useState(start.label)
  const [year, setYear] = useState(start.year)
  const validYear = parseSchoolYear(year)
  const taken = !!validYear && semesterExists(data, label, validYear, archive?.id)
  const count = data.subjects.length
  const starting = !archive && count > 0
  const current = `${data.settings.semesterLabel} · ${data.settings.schoolYear}`

  return (
    <Dialog
      eyebrow="MANAGE SUBJECTS"
      title={starting ? 'Start a new semester' : 'Rename this semester'}
      onClose={onClose}
      width={500}
      description={starting ? `Your ${count} current subject${count === 1 ? '' : 's'} will archive under Previous Semester.` : undefined}
      footer={
        <>
          <Btn v="ghost" onClick={onClose}>
            Cancel
          </Btn>
          <Btn
            disabled={!label.trim() || !validYear || taken}
            onClick={() => {
              if (!validYear) return
              onConfirm(label.trim(), validYear)
              onClose()
            }}
          >
            {starting ? 'Start semester' : 'Rename semester'}
          </Btn>
        </>
      }
    >
      {!archive && count === 0 && (
        <div role="alert" className="alert alert-warning fw-semibold">
          {current} has no subjects yet, so this will rename it instead of creating a new semester. Add a subject first if you want to
          keep it in Previous Semester.
        </div>
      )}
      <div className="row row-cols-1 row-cols-sm-2 g-3">
        <div className="col">
          <Label>Semester</Label>
          <Input value={label} onChange={(e) => setLabel(e.target.value)} />
        </div>
        <div className="col">
          <Label>School year</Label>
          <Input value={year} onChange={(e) => setYear(e.target.value)} />
        </div>
      </div>
      {!validYear && (
        <p role="status" className="fw-semibold text-danger">
          Write the school year as two years in a row, like 2026–2027.
        </p>
      )}
      {taken && (
        <p role="status" className="fw-semibold text-danger">
          You already have a semester named {label.trim()} · {year.trim()}. Use a different semester or school year.
        </p>
      )}
    </Dialog>
  )
}
