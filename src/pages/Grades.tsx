import { useState } from 'react'
import { Btn, Card, CountPill, PageWrap, SectionTitle } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { attendanceRate, CARD_TONES, categoryAvg, formatGrade, requiredScore, subjectGrade } from '../lib/game'
import { newSubject, removeSubject } from '../lib/subjects'
import type { Category, Subject } from '../lib/types'
import { AttendanceModal, DeleteSubjectModal, RequirementsModal, ScoreModal, SubjectModal } from '../modals/SubjectModals'

type M = { kind: 'add' } | { kind: 'details' | 'delete' | 'reqs' | 'attend'; s: Subject } | { kind: 'score'; s: Subject; c: Category }

/** "B- Add subject" button from the design. */
function AddSubjectButton({ onClick }: { onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="font-inter-medium relative flex h-[33px] w-[165px] shrink-0 cursor-pointer items-center justify-center gap-[8px] rounded-[16.5px] border-2 border-[#2c293e] bg-[#ffb545] text-[15px] leading-[22.5px] text-[#2c293e] transition-transform hover:-translate-y-0.5 active:scale-95">
      <span aria-hidden>+</span>
      <span>Add Subject</span>
    </button>
  )
}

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
  const overall = units ? graded.reduce((a, x) => a + x.g! * (x.s.units || 1), 0) / units : null

  return (
    <PageWrap>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-inter-bold text-[30px] leading-[34px] text-[#2c293e]">Grades</p>
          <p className="font-inter-regular mt-2 text-[16px] text-[#454545]">
            {st.semesterLabel} · {st.schoolYear} · Target {st.targetGoal}%
          </p>
        </div>
        <AddSubjectButton onClick={() => setM({ kind: 'add' })} />
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { k: 'Semester average', v: formatGrade(overall, st.gradeSystem), sub: units ? `${units} units graded` : 'No grades yet' },
          { k: 'Target goal', v: formatGrade(st.targetGoal, st.gradeSystem), sub: overall == null ? '—' : overall >= st.targetGoal ? 'On track ✓' : `${(st.targetGoal - overall).toFixed(1)}% to go` },
          { k: 'Subjects', v: String(data.subjects.length), sub: `${graded.length} with grades` },
        ].map((x) => (
          <Card key={x.k} className="px-5 py-4">
            <p className="font-inter-bold text-[12px] tracking-[0.08em] text-[#84561b]">{x.k.toUpperCase()}</p>
            <p className="font-inter-bold mt-1 text-[28px] text-[#2c293e]">{x.v}</p>
            <p className="font-inter-medium text-[13px] text-[#66563c]">{x.sub}</p>
          </Card>
        ))}
      </div>

      {data.subjects.length === 0 && (
        <Card className="flex flex-col items-center gap-3 px-6 py-12 text-center">
          <p className="font-inter-bold text-[25px] text-[#2c293e]">No subjects yet</p>
          <p className="font-inter-regular text-[16px] text-[#695b43]">Add a subject to start computing weighted grades.</p>
          <AddSubjectButton onClick={() => setM({ kind: 'add' })} />
        </Card>
      )}

      {data.subjects.map((s, i) => {
        const g = subjectGrade(s)
        const req = requiredScore(s, st.targetGoal)
        const tone = CARD_TONES[i % 3]
        return (
          <Card key={s.id} className="flex flex-col gap-5 px-6 py-6">
            <SectionTitle
              title={s.name}
              sub={`${s.code || 'No code'} · ${s.units} units`}
              right={
                <div className="flex flex-wrap items-center gap-2">
                  <CountPill>{formatGrade(g, st.gradeSystem)}</CountPill>
                  <Btn v="ghost" onClick={() => setM({ kind: 'details', s })}>
                    Subject details
                  </Btn>
                  <Btn v="ghost" onClick={() => setM({ kind: 'reqs', s })}>
                    Edit requirements
                  </Btn>
                  <Btn v="ghost" className="!text-[#a8452f]" onClick={() => setM({ kind: 'delete', s })}>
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
                  <div key={c.id} className="flex flex-col gap-2 rounded-[14px] border p-4" style={{ background: tone.bg, borderColor: tone.border }}>
                    <div className="flex items-center justify-between gap-2">
                      <p className="font-inter-bold truncate text-[15px] text-[#2c293e]">{c.name}</p>
                      <span className="font-inter-semibold rounded-[20px] bg-[#fffaed] px-[9px] py-[3px] text-[12px] text-[#685639]">{c.weight}%</span>
                    </div>
                    <p className="font-inter-bold text-[24px] text-[#2c293e]">{avg == null ? '—' : `${avg.toFixed(1)}%`}</p>
                    <p className="font-inter-regular text-[12px] text-[#66563c]">{att ? `${s.attendance.length} classes logged` : `${c.scores.length} score${c.scores.length === 1 ? '' : 's'} recorded`}</p>
                    <Btn v="ghost" className="mt-auto !py-1.5 !text-[12px]" onClick={() => setM(att ? { kind: 'attend', s } : { kind: 'score', s, c })}>
                      {att ? 'Edit attendance' : 'Edit score'}
                    </Btn>
                  </div>
                )
              })}
            </div>
            {!s.categories.some((c) => /attend/i.test(c.name)) && (
              <div className="flex items-center justify-between rounded-[12px] border border-[#dcc69d] bg-[#fffcf5] px-4 py-3">
                <p className="font-inter-semibold text-[14px] text-[#2c293e]">Attendance: {(() => { const ac = s.categories.find((x) => /attend/i.test(x.name)); const r = attendanceRate(s, ac); return r == null ? '-' : `${r.toFixed(0)}%`; })()}</p>
                <Btn v="chip" onClick={() => setM({ kind: 'attend', s })}>
                  Edit attendance
                </Btn>
              </div>
            )}
            {req != null && st.suggestRequiredScore && (
              <p className="font-inter-semibold text-[14px] text-[#84561b]">
                {req > 100 ? `Reaching ${st.targetGoal}% isn't possible with the remaining requirements.` : req <= 0 ? `You've already secured your ${st.targetGoal}% target.` : `Score an average of ${Math.ceil(req)}% on remaining requirements to hit ${st.targetGoal}%.`}
              </p>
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
      {m?.kind === 'details' && <SubjectModal subject={m.s} defaults={st.defaultWeights} onClose={close} onSave={(v) => mutS(m.s.id, (s) => Object.assign(s, v))} />}
      {m?.kind === 'reqs' && <RequirementsModal subject={m.s} onClose={close} onSave={(c) => mutS(m.s.id, (s) => void (s.categories = c))} />}
      {m?.kind === 'delete' && <DeleteSubjectModal subject={m.s} onClose={close} onConfirm={() => update((d) => void removeSubject(d, m.s.id))} />}
      {m?.kind === 'attend' && <AttendanceModal subject={m.s} onClose={close} onSave={(a) => mutS(m.s.id, (s) => void (s.attendance = a))} />}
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
