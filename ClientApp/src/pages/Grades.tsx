import { useState } from 'react'
import { Btn, Card, CountPill, PageWrap, Pill, SectionTitle } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { attendanceRate, CARD_TONES, categoryAvg, formatGrade, overallAverage, requiredScore, subjectGrade } from '../lib/game'
import { newSubject, removeSubject } from '../lib/subjects'
import type { Category, Subject } from '../lib/types'
import { AttendanceModal, DeleteSubjectModal, ScoreModal, SubjectModal } from '../modals/SubjectModals'

type M =
  | { kind: 'add' }
  | { kind: 'details' | 'delete' | 'attend'; s: Subject }
  | { kind: 'score'; s: Subject; c: Category }

export default function Grades() {
  const { data, update } = useUser()
  const st = data.settings
  const [m, setM] = useState<M | null>(null)
  const close = () => setM(null)

  const mutS = (id: string, fn: (s: Subject) => void) =>
    update((d) => {
      const s = d.subjects.find((x) => x.id === id)
      if (s) fn(s)
    })

  const graded = data.subjects.map((s) => ({ s, g: subjectGrade(s) })).filter((x) => x.g != null)
  const units = graded.reduce((a, x) => a + (x.s.units || 1), 0)
  const overall = overallAverage(data.subjects)

  return (
    <PageWrap>
      <div className="d-flex flex-wrap align-items-end justify-content-between gap-3">
        <div>
          <h1>Grades</h1>
          <p className="mt-1 text-body-secondary">
            {st.semesterLabel} · {st.schoolYear} · Target {st.targetGoal}%
          </p>
        </div>
        <Pill tone="orange" onClick={() => setM({ kind: 'add' })}>
          <span>+</span> Add Subject
        </Pill>
      </div>

      {/* KPI Row */}
      <div className="row row-cols-1 row-cols-sm-3 g-3 anim-stagger">
        {[
          {
            k: 'Semester average',
            v: formatGrade(overall, st.gradeSystem),
            sub: units ? `${units} units graded` : 'No scores recorded yet',
          },
          {
            k: 'Target goal',
            v: formatGrade(st.targetGoal, st.gradeSystem),
            sub:
              overall == null
                ? 'Log scores to track goal'
                : overall >= st.targetGoal
                  ? 'On track ✓'
                  : `${(st.targetGoal - overall).toFixed(1)}% below target`,
          },
          {
            k: 'Subjects',
            v: String(data.subjects.length),
            sub: `${graded.length} with recorded grades`,
          },
        ].map((x) => (
          <div key={x.k} className="col">
            <Card className="gradey-card-hover h-100" bodyClassName="py-3">
              <p className="eyebrow">{x.k}</p>
              <p className="my-1 fs-3 fw-bold lh-sm">{x.v}</p>
              <p className="small text-body-secondary">{x.sub}</p>
            </Card>
          </div>
        ))}
      </div>

      {data.subjects.length === 0 && (
        <Card bodyClassName="py-5 text-center">
          <p className="h2">No subjects yet</p>
          <p className="mx-auto mt-2 empty-copy text-body-secondary">
            Add your enrolled subjects to start computing weighted grades, tracking attendance, and forecasting required scores.
          </p>
          <Pill tone="orange" className="mt-3" onClick={() => setM({ kind: 'add' })}>
            + Add Subject
          </Pill>
        </Card>
      )}

      {data.subjects.map((s, i) => {
        const g = subjectGrade(s)
        const target = s.goal ?? st.targetGoal
        const req = requiredScore(s, target)
        const tone = CARD_TONES[i % CARD_TONES.length]
        return (
          <Card key={s.id} bodyClassName="vstack gap-3">
            <SectionTitle
              title={s.name}
              sub={`${s.code || 'No course code'} · ${s.units} unit${s.units === 1 ? '' : 's'} · Target ${target}%`}
              right={
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <CountPill>{formatGrade(g, st.gradeSystem)}</CountPill>
                  <Btn v="ghost" size="sm" onClick={() => setM({ kind: 'details', s })}>
                    Details
                  </Btn>
                  <Btn v="ghost" size="sm" className="text-danger" onClick={() => setM({ kind: 'delete', s })}>
                    Delete
                  </Btn>
                </div>
              }
            />

            <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3">
              {s.categories.map((c) => {
                const att = /attend/i.test(c.name)
                const avg = att ? attendanceRate(s) : categoryAvg(c)
                return (
                  <div key={c.id} className="col">
                    <div
                      className="d-flex flex-column h-100 rounded-3 p-3"
                      style={{ background: tone.bg, border: `1px solid ${tone.border}` }}
                    >
                      <div className="d-flex align-items-center justify-content-between gap-2">
                        <p className="fw-bold text-truncate">{c.name}</p>
                        <span className="badge rounded-pill bg-body text-body-secondary">{c.weight}%</span>
                      </div>
                      <p className="my-1 fs-4 fw-bold">{avg == null ? '—' : `${avg.toFixed(1)}%`}</p>
                      <p className="mb-3 small text-body-secondary">
                        {att
                          ? `${s.attendance.length} class${s.attendance.length === 1 ? '' : 'es'} logged`
                          : `${c.scores.length} score${c.scores.length === 1 ? '' : 's'} recorded`}
                      </p>
                      <Btn
                        v="ghost"
                        size="sm"
                        className="mt-auto"
                        onClick={() => setM(att ? { kind: 'attend', s } : { kind: 'score', s, c })}
                      >
                        {att ? 'Log attendance' : 'Edit scores'}
                      </Btn>
                    </div>
                  </div>
                )
              })}
            </div>

            {!s.categories.some((c) => /attend/i.test(c.name)) && (
              <div className="d-flex align-items-center justify-content-between gap-2 rounded-2 border bg-body-tertiary px-3 py-2">
                <p className="fw-semibold">
                  Attendance: {attendanceRate(s) == null ? '—' : `${attendanceRate(s)!.toFixed(0)}%`}
                </p>
                <Btn v="chip" size="sm" onClick={() => setM({ kind: 'attend', s })}>
                  Edit attendance
                </Btn>
              </div>
            )}

            {req != null && st.suggestRequiredScore && (
              <div className="alert alert-warning fw-semibold">
                {req > 100
                  ? `Reaching ${target}% isn't mathematically possible with the remaining ungraded weight — aim for your best finish.`
                  : req <= 0
                    ? `You’ve already secured your ${target}% target goal for this course.`
                    : `Score an average of ${Math.ceil(req)}% on remaining requirements to reach ${target}%.`}
              </div>
            )}
          </Card>
        )
      })}

      {m?.kind === 'add' && (
        <SubjectModal
          defaults={st.defaultWeights}
          onClose={close}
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
      {m?.kind === 'details' && (
        <SubjectModal
          subject={m.s}
          defaults={st.defaultWeights}
          onClose={close}
          onSave={(v) => mutS(m.s.id, (s) => Object.assign(s, v))}
        />
      )}
      {m?.kind === 'delete' && (
        <DeleteSubjectModal
          subject={m.s}
          onClose={close}
          onConfirm={() => update((d) => void removeSubject(d, m.s.id))}
        />
      )}
      {m?.kind === 'attend' && (
        <AttendanceModal
          subject={m.s}
          onClose={close}
          onSave={(a) => mutS(m.s.id, (s) => void (s.attendance = a))}
        />
      )}
      {m?.kind === 'score' && (
        <ScoreModal
          subject={m.s}
          category={m.c}
          onClose={close}
          onSave={(sc) =>
            update((d) => {
              const c = d.subjects.find((x) => x.id === m.s.id)?.categories.find((x) => x.id === m.c.id)
              if (c) c.scores = sc
              log(d, `Updated ${m.c.name} scores for ${m.s.code || m.s.name}`, 'subject')
            })
          }
        />
      )}
    </PageWrap>
  )
}
