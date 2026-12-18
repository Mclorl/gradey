import { useState } from 'react'
import { Btn, Card, CountPill, PageWrap, Pill, SectionTitle } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import {
  attendanceRate,
  CARD_TONES,
  categoryGrade,
  ceilScore,
  formatGrade,
  isAttendance,
  overallAverage,
  partGrade,
  passingAlert,
  requiredScore,
  subjectGrade,
} from '../lib/game'
import { archiveWarning } from '../lib/semesters'
import { FORMULAS, newSubject, removeSubject, setGrading } from '../lib/subjects'
import { tr, trn } from '../lib/i18n'
import type { Category, Subject } from '../lib/types'
import { AttendanceModal, DeleteSubjectModal, ScoreModal, SubjectModal } from '../modals/SubjectModals'

type M =
  | { kind: 'add' }
  | { kind: 'details' | 'delete'; s: Subject }
  | { kind: 'attend'; s: Subject; c?: Category }
  | { kind: 'score'; s: Subject; c: Category }

export default function Grades() {
  const { data, archive, update } = useUser()
  const warning = archiveWarning(archive)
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
          <h1>{tr('Grades')}</h1>
          <p className="mt-1 text-body-secondary">
            {tr('{semester} · Target {target}%', {
              semester: archive ? archive.label : `${st.semesterLabel} · ${st.schoolYear}`,
              target: st.targetGoal,
            })}
          </p>
        </div>
        {!archive && (
          <Pill tone="orange" onClick={() => setM({ kind: 'add' })}>
            <span>+</span> {tr('Add Subject')}
          </Pill>
        )}
      </div>

      {/* KPI Row */}
      <div className="row row-cols-1 row-cols-sm-3 g-3 anim-stagger">
        {[
          {
            k: tr('Semester average'),
            v: formatGrade(overall, st.gradeSystem),
            sub: units ? trn(units, '{n} unit graded', '{n} units graded') : tr('No scores recorded yet'),
          },
          {
            k: tr('Target goal'),
            v: formatGrade(st.targetGoal, st.gradeSystem),
            sub:
              overall == null
                ? tr('Log scores to track goal')
                : overall >= st.targetGoal
                  ? tr('On track ✓')
                  : tr('{percent}% below target', { percent: (st.targetGoal - overall).toFixed(2) }),
          },
          {
            k: tr('Subjects'),
            v: String(data.subjects.length),
            sub: tr('{n} with recorded grades', { n: graded.length }),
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
          <p className="h2">{tr('No subjects yet')}</p>
          <p className="mx-auto mt-2 empty-copy text-body-secondary">
            {tr('Add your enrolled subjects to start computing weighted grades, tracking attendance, and forecasting required scores.')}
          </p>
          {!archive && (
            <Pill tone="orange" className="mt-3" onClick={() => setM({ kind: 'add' })}>
              {tr('+ Add Subject')}
            </Pill>
          )}
        </Card>
      )}

      {data.subjects.map((s, i) => {
        const g = subjectGrade(s)
        const target = s.goal ?? st.targetGoal
        const req = requiredScore(s, target)
        const pass = passingAlert(s, st.passingGrade)
        const rate = attendanceRate(s)
        const tone = CARD_TONES[i % CARD_TONES.length]
        return (
          <Card key={s.id} bodyClassName="vstack gap-3">
            <SectionTitle
              title={s.name}
              sub={[
                s.code || tr('No course code'),
                trn(s.units, '{n} unit', '{n} units'),
                tr(FORMULAS[s.formula]),
                tr('Target {n}%', { n: target }),
              ].join(' · ')}
              right={
                <div className="d-flex flex-wrap align-items-center gap-2">
                  <CountPill>{formatGrade(g, st.gradeSystem)}</CountPill>
                  <Btn v="ghost" size="sm" onClick={() => setM({ kind: 'details', s })}>
                    {tr('Details')}
                  </Btn>
                  {!archive && (
                    <Btn v="ghost" size="sm" className="text-danger" onClick={() => setM({ kind: 'delete', s })}>
                      {tr('Delete')}
                    </Btn>
                  )}
                </div>
              }
            />

            {s.parts.map((p) => {
              const earned = partGrade(s, p)
              return (
                <div key={p.id}>
                  {s.parts.length > 1 && (
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
                      <h3 className="h5">
                        {p.name} <span className="fw-medium text-body-secondary">· {p.weight}%</span>
                      </h3>
                      <p className="fw-bold">{earned == null ? '—' : `${earned.toFixed(2)}%`}</p>
                    </div>
                  )}
                  <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3">
                    {p.categories.map((c) => {
                      const att = isAttendance(c)
                      const avg = categoryGrade(s, c)
                      const items = c.scores.length
                      const done = c.scores.filter((x) => x.score != null).length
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
                            <p className="my-1 fs-4 fw-bold">{avg == null ? '—' : `${avg.toFixed(2)}%`}</p>
                            <p className="mb-3 small text-body-secondary">
                              {att
                                ? trn(s.attendance.length, '{n} class logged', '{n} classes logged')
                                : done < items
                                  ? tr('{done} of {total} graded', { done, total: items })
                                  : trn(items, '{n} score recorded', '{n} scores recorded')}
                            </p>
                            <Btn v="ghost" size="sm" className="mt-auto" onClick={() => setM({ kind: att ? 'attend' : 'score', s, c })}>
                              {att ? tr('Log attendance') : tr('Edit scores')}
                            </Btn>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )
            })}

            {!s.parts.some((p) => p.categories.some(isAttendance)) && (
              <div className="d-flex align-items-center justify-content-between gap-2 rounded-2 border bg-body-tertiary px-3 py-2">
                <p className="fw-semibold">{tr('Attendance: {rate}', { rate: rate == null ? '—' : `${rate.toFixed(0)}%` })}</p>
                <Btn v="chip" size="sm" onClick={() => setM({ kind: 'attend', s })}>
                  {tr('Edit attendance')}
                </Btn>
              </div>
            )}

            {st.suggestRequiredScore && req != null && (
              <div className="alert alert-warning fw-semibold vstack gap-1">
                {pass && (
                  <p>
                    {tr('One item left: score at least {score} on {item} to pass with {passing}%.', {
                      score: pass.points != null ? `${pass.percent}% (${pass.points}/${pass.total})` : `${pass.percent}%`,
                      item: pass.label,
                      passing: st.passingGrade,
                    })}
                  </p>
                )}
                <p>
                  {req > 100
                    ? tr('Reaching {target}% isn’t mathematically possible with the remaining ungraded weight — aim for your best finish.', { target })
                    : req <= 0
                      ? tr('You’ve already secured your {target}% target goal for this course.', { target })
                      : tr('Score at least {score}% of the points on each item left to reach {target}%.', { score: ceilScore(req), target })}
                </p>
              </div>
            )}
          </Card>
        )
      })}

      {m?.kind === 'add' && (
        <SubjectModal
          defaults={st.defaultGrading}
          onClose={close}
          onSave={(v) =>
            update((d) => {
              const s = newSubject(v.name, v.code, d.settings, v.units)
              setGrading(s, v.grading)
              d.subjects.push(s)
              log(d, tr('Added subject {subject}', { subject: s.name }), 'subject')
            })
          }
        />
      )}
      {m?.kind === 'details' && (
        <SubjectModal
          subject={m.s}
          defaults={st.defaultGrading}
          warning={warning}
          onClose={close}
          onSave={({ grading, ...v }) =>
            mutS(m.s.id, (s) => {
              Object.assign(s, v)
              setGrading(s, grading)
            })
          }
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
          category={m.c}
          warning={warning}
          onClose={close}
          onSave={(a) => mutS(m.s.id, (s) => void (s.attendance = a))}
        />
      )}
      {m?.kind === 'score' && (
        <ScoreModal
          subject={m.s}
          category={m.c}
          warning={warning}
          onClose={close}
          onSave={(sc) =>
            update((d) => {
              const parts = d.subjects.find((x) => x.id === m.s.id)?.parts ?? []
              const c = parts.flatMap((p) => p.categories).find((x) => x.id === m.c.id)
              if (c) c.scores = sc
              log(d, tr('Updated {category} scores for {subject}', { category: m.c.name, subject: m.s.code || m.s.name }), 'subject')
            })
          }
        />
      )}
    </PageWrap>
  )
}
