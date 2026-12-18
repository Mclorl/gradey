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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-extrabold tracking-[-0.025em] text-[#2c293e] sm:text-[32px]">Grades</h1>
          <p className="mt-1 text-[14.5px] text-[#66563c]">
            {st.semesterLabel} · {st.schoolYear} · Target {st.targetGoal}%
          </p>
        </div>
        <Pill tone="orange" onClick={() => setM({ kind: 'add' })}>
          <span>+</span> Add Subject
        </Pill>
      </div>

      {/* KPI Row */}
      <div className="anim-stagger grid gap-4 sm:grid-cols-3">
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
          <Card key={x.k} className="gradey-card-hover px-5 py-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#84561b]">{x.k}</p>
            <p className="mt-1 text-[28px] font-bold tabular-nums text-[#2c293e]">{x.v}</p>
            <p className="text-[13px] font-medium text-[#6b5c47]">{x.sub}</p>
          </Card>
        ))}
      </div>

      {data.subjects.length === 0 && (
        <Card className="flex flex-col items-center gap-3 px-6 py-14 text-center">
          <p className="text-[22px] font-bold text-[#2c293e]">No subjects yet</p>
          <p className="max-w-[380px] text-[14.5px] text-[#6b5c47]">
            Add your enrolled subjects to start computing weighted grades, tracking attendance, and forecasting required scores.
          </p>
          <Pill tone="orange" className="mt-2" onClick={() => setM({ kind: 'add' })}>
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
          <Card key={s.id} className="flex flex-col gap-5 p-6">
            <SectionTitle
              title={s.name}
              sub={`${s.code || 'No course code'} · ${s.units} unit${s.units === 1 ? '' : 's'} · Target ${target}%`}
              right={
                <div className="flex flex-wrap items-center gap-2">
                  <CountPill>{formatGrade(g, st.gradeSystem)}</CountPill>
                  <Btn v="ghost" className="!py-1.5 !text-[13px]" onClick={() => setM({ kind: 'details', s })}>
                    Details
                  </Btn>
                  <Btn v="ghost" className="!py-1.5 !text-[13px] !text-[#b8432e]" onClick={() => setM({ kind: 'delete', s })}>
                    Delete
                  </Btn>
                </div>
              }
            />

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {s.categories.map((c) => {
                const att = /attend/i.test(c.name)
                const avg = att ? attendanceRate(s) : categoryAvg(c)
                return (
                  <div
                    key={c.id}
                    className="flex flex-col gap-2 rounded-2xl border p-4"
                    style={{ background: tone.bg, borderColor: tone.border }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-[14.5px] font-bold text-[#2c293e]">{c.name}</p>
                      <span className="rounded-full bg-[#fffaf0] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#685639]">
                        {c.weight}%
                      </span>
                    </div>
                    <p className="text-[24px] font-bold tabular-nums text-[#2c293e]">
                      {avg == null ? '—' : `${avg.toFixed(1)}%`}
                    </p>
                    <p className="text-[12px] text-[#66563c]">
                      {att
                        ? `${s.attendance.length} class${s.attendance.length === 1 ? '' : 'es'} logged`
                        : `${c.scores.length} score${c.scores.length === 1 ? '' : 's'} recorded`}
                    </p>
                    <Btn
                      v="ghost"
                      className="mt-auto !bg-white/90 !py-1.5 !text-[12.5px]"
                      onClick={() => setM(att ? { kind: 'attend', s } : { kind: 'score', s, c })}
                    >
                      {att ? 'Log attendance' : 'Edit scores'}
                    </Btn>
                  </div>
                )
              })}
            </div>

            {!s.categories.some((c) => /attend/i.test(c.name)) && (
              <div className="flex items-center justify-between rounded-xl border border-[#e3cfa9] bg-[#fffdf7] px-4 py-3">
                <p className="text-[13.5px] font-semibold text-[#2c293e]">
                  Attendance: {(() => { const ac = s.categories.find((x) => /attend/i.test(x.name)); const r = attendanceRate(s, ac); return r == null ? '-' : `${r.toFixed(0)}%`; })()}
                </p>
                <Btn v="chip" className="!py-1.5 !text-[12.5px]" onClick={() => setM({ kind: 'attend', s })}>
                  Edit attendance
                </Btn>
              </div>
            )}

            {req != null && st.suggestRequiredScore && (
              <div className="rounded-xl border border-[#e6d1a7] bg-[#fff5d8] px-4 py-2.5 text-[13.5px] font-semibold text-[#7a5018]">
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
