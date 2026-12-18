import { useEffect, useState, type ReactNode } from 'react'
import { Btn, Check, Dialog, Input, Select, Toggle } from '../components/ui'
import { useUser } from '../lib/AppContext'
import { changePassword, deleteAccount, uid, updateAccount } from '../lib/db'
import { formatGrade, overallAverage, subjectGrade, weightsTotal } from '../lib/game'
import type { Settings as S } from '../lib/types'

type Section = 'account' | 'general' | 'academic' | 'pomodoro' | 'quests' | 'cosmetic'

const GROUPS: { label: string; items: { id: Section; label: string }[] }[] = [
  {
    label: 'Customize',
    items: [
      { id: 'account', label: 'My account' },
      { id: 'general', label: 'General' },
      { id: 'academic', label: 'Academic Preferences' },
    ],
  },
  {
    label: 'Game Settings',
    items: [
      { id: 'pomodoro', label: 'Pomodoro Timer' },
      { id: 'quests', label: 'Daily Quests & EXP' },
      { id: 'cosmetic', label: 'Cosmetic & Visual Effects' },
    ],
  },
]

function mapInitialTab(raw?: string): Section {
  switch (raw?.toLowerCase()) {
    case 'my-account':
    case 'account':
      return 'account'
    case 'academic':
    case 'academic-preferences':
      return 'academic'
    case 'pomodoro':
    case 'pomodoro-timer':
      return 'pomodoro'
    case 'quests':
    case 'daily-quests':
    case 'daily-quests-xp':
      return 'quests'
    case 'cosmetic':
    case 'cosmetics':
    case 'cosmetics-effects':
      return 'cosmetic'
    default:
      return 'general'
  }
}

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="card">
      <h3 className="card-header h4">{title}</h3>
      <div className="card-body vstack gap-4">{children}</div>
    </section>
  )
}

function Row({ label, desc, children }: { label: string; desc?: string; children?: ReactNode }) {
  return (
    <div className="row align-items-center g-2">
      <div className="col-sm">
        <p className="fw-semibold">{label}</p>
        {desc && <p className="small text-body-tertiary">{desc}</p>}
      </div>
      {children && <div className="col-sm-auto d-flex flex-wrap align-items-center gap-2">{children}</div>}
    </div>
  )
}

function NumBox({
  value,
  onCommit,
  min = 0,
  max = 100,
  w = 72,
  label,
}: {
  value: number | null
  onCommit: (v: number) => void
  min?: number
  max?: number
  w?: number
  label: string
}) {
  const [t, setT] = useState(value == null ? '' : String(value))
  useEffect(() => setT(value == null ? '' : String(value)), [value])
  const commit = () => {
    if (t.trim() === '') return setT(value == null ? '' : String(value))
    const v = Math.max(min, Math.min(max, Number(t) || 0))
    setT(String(v))
    if (v !== value) onCommit(v)
  }
  return (
    <input
      aria-label={label}
      inputMode="decimal"
      value={t}
      onChange={(e) => setT(e.target.value.replace(/[^0-9.]/g, ''))}
      onBlur={commit}
      onKeyDown={(e) => e.key === 'Enter' && commit()}
      className="form-control flex-shrink-0 px-1 text-center fw-semibold"
      style={{ width: w }}
    />
  )
}

const OptCheck = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <label className="d-flex align-items-center gap-2">
    <Check on={on} onChange={onChange} label={label} />
    <span>{label}</span>
  </label>
)

export default function Settings() {
  const { data, update, initialSettingsTab } = useUser()
  const [section, setSection] = useState<Section>(() => mapInitialTab(initialSettingsTab))
  const st = data.settings
  const set = <K extends keyof S>(k: K, v: S[K]) => update((d) => void (d.settings[k] = v))
  const title = GROUPS.flatMap((g) => g.items).find((i) => i.id === section)!.label

  return (
    <div className="container-xxl vstack gap-4 px-3 px-sm-4 pt-4 pt-sm-5 pb-5">
      <div>
        <h1>Settings</h1>
        <p className="mt-1 text-body-secondary">Personalize your account, grading preferences, Pomodoro sessions, and visual effects.</p>
      </div>

      <div className="row g-4">
        {/* Clean Sidebar Navigation */}
        <div className="col-lg-3">
          <nav aria-label="Settings sections" className="card settings-nav bg-primary-subtle">
            <div className="card-body vstack gap-3 p-3">
              {GROUPS.map((g) => (
                <div key={g.label}>
                  <p className="eyebrow mb-1 px-2">{g.label}</p>
                  <div className="nav nav-pills flex-lg-column gap-1">
                    {g.items.map((i) => {
                      const active = section === i.id
                      return (
                        <button
                          key={i.id}
                          type="button"
                          aria-current={active ? 'page' : undefined}
                          onClick={() => setSection(i.id)}
                          className={`nav-link text-start ${active ? 'active' : ''}`}
                        >
                          {i.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
            </div>
          </nav>
        </div>

        {/* Main Content Area */}
        <main key={section} className="col-lg-9 d-flex flex-column gap-3 anim-page-in">
          <h2>{title}</h2>

          {section === 'general' && (
            <>
              <Group title="Notifications & Reminders">
                <div>
                  <p className="fw-semibold">Notify me about…</p>
                  <div className="row row-cols-1 row-cols-sm-2 g-2 mt-1 settings-checks">
                    <OptCheck label="Task deadlines" on={st.notifyDeadline} onChange={(v) => set('notifyDeadline', v)} />
                    <OptCheck label="Achievements" on={st.notifyAchievements} onChange={(v) => set('notifyAchievements', v)} />
                    <OptCheck label="Upcoming exams" on={st.notifyExam} onChange={(v) => set('notifyExam', v)} />
                    <OptCheck label="Low-grade alerts" on={st.notifyLowGrade} onChange={(v) => set('notifyLowGrade', v)} />
                    <OptCheck label="Daily quests" on={st.notifyQuests} onChange={(v) => set('notifyQuests', v)} />
                  </div>
                </div>
                <Row label="Desktop notifications" desc="Receive browser alerts when quests finish or grades need attention">
                  <Toggle
                    label="Desktop notifications"
                    on={st.desktopNotifications}
                    onChange={async (v) => {
                      if (v && 'Notification' in window && Notification.permission !== 'granted') {
                        const p = await Notification.requestPermission()
                        if (p !== 'granted') return
                      }
                      set('desktopNotifications', v)
                    }}
                  />
                </Row>
                <Row label="Email notifications" desc="Receive email digests when grades drop below your target">
                  <Toggle label="Email notifications" on={st.emailNotifications} onChange={(v) => set('emailNotifications', v)} />
                </Row>
              </Group>

              <Group title="Language & Region">
                <Row label="Language" desc="Choose your preferred interface language">
                  <Select
                    ariaLabel="Language"
                    className="settings-control"
                    value={st.language}
                    onChange={(v) => set('language', v)}
                    options={['English', 'Filipino', 'Español'].map((l) => ({ value: l, label: l }))}
                  />
                </Row>
                <Row label="Time zone" desc="Used for streaks and daily quest resets">
                  <Select
                    ariaLabel="Time zone"
                    className="settings-control"
                    value={st.timeZone}
                    onChange={(v) => set('timeZone', v)}
                    options={Array.from(
                      new Set([
                        st.timeZone,
                        'UTC',
                        'Asia/Manila',
                        'Asia/Singapore',
                        'Asia/Tokyo',
                        'Europe/London',
                        'America/New_York',
                        'America/Los_Angeles',
                      ]),
                    ).map((z) => ({ value: z, label: z.split('/').pop()!.replace('_', ' ') }))}
                  />
                </Row>
                <Row label="Date format" desc="How deadlines and logs are displayed">
                  <Select
                    ariaLabel="Date format"
                    className="settings-control"
                    value={st.dateFormat}
                    onChange={(v) => set('dateFormat', v as S['dateFormat'])}
                    options={[
                      { value: 'mdy-short', label: 'Dec. 12, 2026' },
                      { value: 'mm/dd/yyyy', label: '12/12/2026' },
                      { value: 'dd/mm/yyyy', label: '12/12/2026 (D/M)' },
                      { value: 'yyyy-mm-dd', label: '2026-12-12' },
                    ]}
                  />
                </Row>
              </Group>

              <Group title="Application Behavior">
                <Row label="Default startup page" desc="Screen that opens when you sign in to Gradey">
                  <Select
                    ariaLabel="Default startup page"
                    className="settings-control"
                    value={st.startupPage}
                    onChange={(v) => set('startupPage', v as S['startupPage'])}
                    options={[
                      { value: 'home', label: 'Home' },
                      { value: 'journey', label: 'Gradey Journey' },
                      { value: 'grades', label: 'Grades' },
                      { value: 'profile', label: 'Profile' },
                    ]}
                  />
                </Row>
                <Row label="Completed tasks display" desc="Choose how finished tasks behave in your TO-DO list">
                  <Select
                    ariaLabel="Completed tasks display"
                    className="settings-control"
                    value={st.completedDisplay}
                    onChange={(v) => set('completedDisplay', v as S['completedDisplay'])}
                    options={[
                      { value: 'history', label: 'Move to history' },
                      { value: 'strike', label: 'Keep crossed off' },
                    ]}
                  />
                </Row>
                <Row label="Auto-calculate subject averages" desc="Update grade averages instantly as scores change">
                  <Check label="Auto-calculate subject averages" on={st.autoCalc} onChange={(v) => set('autoCalc', v)} />
                </Row>
                <Row label="Auto-complete Daily Quests" desc="Mark quests done automatically when a Pomodoro finishes">
                  <Check label="Auto-complete Daily Quests" on={st.autoCheckQuests} onChange={(v) => set('autoCheckQuests', v)} />
                </Row>
                <Row label="Enable keyboard shortcuts" desc="Press N to add a task or G to open Grades">
                  <Check label="Enable keyboard shortcuts" on={st.keyboardShortcuts} onChange={(v) => set('keyboardShortcuts', v)} />
                </Row>
                <Row label="Confirmation prompts" desc="Ask before permanently deleting a score, level, or attendance record">
                  <Check label="Confirmation prompts" on={st.confirmPrompts} onChange={(v) => set('confirmPrompts', v)} />
                </Row>
              </Group>
            </>
          )}

          {section === 'academic' && <AcademicPanel />}
          {section === 'account' && <AccountPanel />}

          {section === 'pomodoro' && (
            <Group title="Pomodoro Timer">
              <Row label="Focus length (minutes)" desc="Default duration of each Daily Quest focus session">
                <NumBox label="Focus length" value={st.focusMinutes} min={5} max={90} onCommit={(v) => set('focusMinutes', v)} />
              </Row>
              <p className="rounded-xl bg-[#f7eedb] px-4 py-2.5 text-[12.5px] text-[#6d593e]">
                Tip: the timer modal includes a <span className="font-semibold text-[#5e4522]">Demo (15s)</span> preset for quick testing. It does not change this default focus length.
              </p>
              <Row label="Short break (minutes)" desc="Rest interval between focus blocks">
                <NumBox label="Short break" value={st.shortBreak} min={1} max={30} onCommit={(v) => set('shortBreak', v)} />
              </Row>
              <Row label="Long break (minutes)" desc="Extended break after four focus sessions">
                <NumBox label="Long break" value={st.longBreak} min={5} max={60} onCommit={(v) => set('longBreak', v)} />
              </Row>
              <Row label="Auto-start breaks" desc="Start the break timer immediately when focus ends">
                <Toggle label="Auto-start breaks" on={st.autoStartBreaks} onChange={(v) => set('autoStartBreaks', v)} />
              </Row>
              <Row label="Timer chime" desc="Play a gentle sound when a focus session finishes">
                <Toggle label="Timer chime" on={st.timerSound} onChange={(v) => set('timerSound', v)} />
              </Row>
            </Group>
          )}

          {section === 'quests' && (
            <Group title="Daily Quests & EXP">
              <Row label="Quests per day" desc="Daily Quests pair automatically with your Smart Suggestions">
                <Select
                  ariaLabel="Quests per day"
                  className="settings-control"
                  value={String(st.questsPerDay)}
                  onChange={(v) => set('questsPerDay', Number(v))}
                  options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `${n} quest${n > 1 ? 's' : ''}` }))}
                />
              </Row>
              <Row label="EXP per quest" desc="Experience points earned for each completed Daily Quest">
                <Select
                  ariaLabel="EXP per quest"
                  className="settings-control"
                  value={String(st.questExp)}
                  onChange={(v) => set('questExp', Number(v))}
                  options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `+${n} EXP` }))}
                />
              </Row>
              <Row label="EXP pop-ups" desc="Celebrate completed levels on the Journey map">
                <Toggle label="EXP pop-ups" on={st.expPopups} onChange={(v) => set('expPopups', v)} />
              </Row>
              <Row label="Streak reminders" desc="Remind you before your daily study streak resets">
                <Toggle label="Streak reminders" on={st.streakReminders} onChange={(v) => set('streakReminders', v)} />
              </Row>
              <p className="rounded-2 bg-body-secondary px-3 py-2 small fst-italic text-body-secondary">
                Journey levels award +4 EXP and final castle checks award +7 EXP upon completion. Every 10 EXP levels you up (+2 HP, +1 Mana).
              </p>
            </Group>
          )}

          {section === 'cosmetic' && (
            <Group title="Cosmetic & Visual Effects">
              <Row label="Cloud transitions" desc="Play the cloud curtain when entering or switching Gradey Journeys">
                <Toggle label="Cloud transitions" on={st.cloudTransitions} onChange={(v) => set('cloudTransitions', v)} />
              </Row>
              <Row label="Ambient world motion" desc="Animated birds, clouds, water sparkles, and leaves on the journey map">
                <Toggle label="Ambient world motion" on={st.ambientMotion} onChange={(v) => set('ambientMotion', v)} />
              </Row>
              <Row label="Confetti bursts" desc="Celebrate level completions and EXP gains with confetti">
                <Toggle label="Confetti bursts" on={st.confetti} onChange={(v) => set('confetti', v)} />
              </Row>
            </Group>
          )}
        </main>
      </div>
    </div>
  )
}

const DEFAULT_KEY = '__default__'
const SEMESTER_KEY = '__semester__'

function AcademicPanel() {
  const { data, update, toast } = useUser()
  const st = data.settings
  const set = <K extends keyof S>(k: K, v: S[K]) => update((d) => void (d.settings[k] = v))
  const [weightTarget, setWeightTarget] = useState(DEFAULT_KEY)
  const [goalTarget, setGoalTarget] = useState(SEMESTER_KEY)
  const subject = data.subjects.find((s) => s.id === weightTarget)
  const source = subject
    ? subject.categories.map((c) => ({ id: c.id, name: c.name, weight: c.weight }))
    : st.defaultWeights.map((w) => ({ id: uid(), ...w }))
  const [rows, setRows] = useState(source)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => setRows(source), [weightTarget])

  const total = weightsTotal(rows)
  const valid = total === 100 && rows.every((r) => r.name.trim())

  const commitWeights = (next: typeof rows) => {
    setRows(next)
    if (weightsTotal(next) !== 100 || next.some((r) => !r.name.trim())) return
    update((d) => {
      if (subject) {
        const s = d.subjects.find((x) => x.id === subject.id)
        if (s) {
          s.categories = next.map((r) => ({
            id: r.id,
            name: r.name.trim(),
            weight: r.weight,
            scores: s.categories.find((c) => c.id === r.id)?.scores ?? [],
          }))
        }
      } else {
        d.settings.defaultWeights = next.map((r) => ({ name: r.name.trim(), weight: r.weight }))
      }
    })
  }

  const [y1, y2] = st.schoolYear.split(/[–-]/).map((x) => x.trim())
  const goalSubject = data.subjects.find((s) => s.id === goalTarget)
  const goal = goalSubject ? goalSubject.goal ?? st.targetGoal : st.targetGoal
  const finalGrade = goalSubject ? subjectGrade(goalSubject) : overallAverage(data.subjects)
  const subjectOptions = (first: { value: string; label: string }) => [
    first,
    ...data.subjects.map((s) => ({ value: s.id, label: s.code ? `${s.code} · ${s.name}` : s.name })),
  ]

  return (
    <>
      <Group title="Grade System">
        <Row label="Grading scale" desc="Choose how averages are formatted across Gradey">
          <Select
            ariaLabel="Grading scale"
            className="settings-control"
            value={st.gradeSystem}
            onChange={(v) => set('gradeSystem', v as S['gradeSystem'])}
            options={[
              { value: 'percent', label: 'Percentage (0–100%)' },
              { value: 'gpa4', label: '4.0 GPA Scale' },
              { value: 'ph', label: 'PH Scale (1.00–5.00)' },
            ]}
          />
        </Row>

        <div className="border-top pt-3 vstack gap-3">
          <Row label="Computation weights" desc="Customize default or per-subject category weights">
            <Select
              ariaLabel="Subject for computation weight"
              className="settings-control"
              value={weightTarget}
              onChange={setWeightTarget}
              options={subjectOptions({ value: DEFAULT_KEY, label: 'Default (new subjects)' })}
            />
          </Row>

          <div className="row row-cols-1 row-cols-md-2 g-2">
            {rows.map((r, i) => (
              <div key={r.id} className="col d-flex align-items-center gap-2">
                <Input
                  aria-label="Category name"
                  value={r.name}
                  onChange={(e) => setRows(rows.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))}
                  onBlur={() => commitWeights(rows)}
                />
                <NumBox
                  label={`${r.name} weight`}
                  w={64}
                  value={r.weight}
                  onCommit={(v) => commitWeights(rows.map((x, j) => (j === i ? { ...x, weight: v } : x)))}
                />
                <span className="text-body-tertiary">%</span>
                {rows.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remove ${r.name}`}
                    onClick={() => commitWeights(rows.filter((_, j) => j !== i))}
                    className="btn-close"
                  />
                )}
              </div>
            ))}
          </div>

          <div className="d-flex flex-wrap align-items-center justify-content-between gap-2">
            <Btn
              v="chip"
              size="sm"
              onClick={() => setRows([...rows, { id: uid(), name: 'New category', weight: Math.max(0, 100 - total) }])}
            >
              + Add category
            </Btn>
            <p className={`small fw-semibold ${valid ? 'text-success' : 'text-danger'}`}>
              Total: {total}% {valid ? '✓' : '(must equal 100%)'}
            </p>
          </div>
        </div>
      </Group>

      <Group title="Semester & Target Goal">
        <Row label="Current semester & school year">
          <Input
            aria-label="Semester"
            className="w-auto"
            size={14}
            value={st.semesterLabel}
            onChange={(e) => set('semesterLabel', e.target.value)}
          />
          <div className="d-flex align-items-center gap-2">
            <Input
              aria-label="School year start"
              className="w-auto text-center"
              size={5}
              value={y1 ?? ''}
              onChange={(e) => set('schoolYear', `${e.target.value}–${y2 ?? ''}`)}
            />
            <span className="text-body-tertiary">–</span>
            <Input
              aria-label="School year end"
              className="w-auto text-center"
              size={5}
              value={y2 ?? ''}
              onChange={(e) => set('schoolYear', `${y1 ?? ''}–${e.target.value}`)}
            />
          </div>
        </Row>

        <Row label="Target grade goal" desc="Customize for the whole semester or a specific course">
          <Select
            ariaLabel="Target goal scope"
            className="settings-control"
            value={goalTarget}
            onChange={setGoalTarget}
            options={subjectOptions({ value: SEMESTER_KEY, label: 'Whole semester' })}
          />
          <NumBox
            label="Target goal"
            value={goal}
            min={50}
            max={100}
            onCommit={(v) => {
              update((d) => {
                if (goalSubject) {
                  const s = d.subjects.find((x) => x.id === goalSubject.id)
                  if (s) s.goal = v
                } else {
                  d.settings.targetGoal = v
                }
              })
              toast(`Target goal updated to ${v}%`)
            }}
          />
          <span className="badge badge-lg bg-body-secondary text-body">
            Current: {formatGrade(finalGrade, st.gradeSystem)}
          </span>
        </Row>
      </Group>

      <Group title="Smart Suggestions">
        <Row label="Required score forecasts" desc="Show the minimum average needed on ungraded items to hit your goal">
          <Toggle label="Required score forecasts" on={st.suggestRequiredScore} onChange={(v) => set('suggestRequiredScore', v)} />
        </Row>
        <Row label="Dashboard study suggestions" desc="Display personalized study prompts on Home">
          <Toggle label="Dashboard study suggestions" on={st.smartSuggestions} onChange={(v) => set('smartSuggestions', v)} />
        </Row>
        <Row label="Priority subject alerts" desc="Highlight courses falling below your target grade">
          <Toggle label="Priority subject alerts" on={st.suggestBelowTarget} onChange={(v) => set('suggestBelowTarget', v)} />
        </Row>
        <Row label="Daily Quest pairing" desc="Match Pomodoro Daily Quests to your lowest-performing courses">
          <Toggle label="Daily Quest pairing" on={st.questPairing} onChange={(v) => set('questPairing', v)} />
        </Row>
      </Group>
    </>
  )
}

function AccountPanel() {
  const { data, account, update, toast, refresh, signOut } = useUser()
  const [name, setName] = useState(data.profile.displayName)
  const [username, setUsername] = useState(account.username)
  const [email, setEmail] = useState(account.email)
  const [pw, setPw] = useState({ cur: '', next: '' })
  const [err, setErr] = useState('')
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <>
      <Group title="Profile">
        <Row label="Display name" desc="Shown on your profile, friends list, and leaderboard">
          <Input aria-label="Display name" className="settings-control" value={name} onChange={(e) => setName(e.target.value)} />
        </Row>
        <Row label="Username" desc="Friends find you by this handle">
          <Input
            aria-label="Username"
            className="settings-control"
            value={username}
            onChange={(e) => setUsername(e.target.value.replace(/^@/, ''))}
          />
        </Row>
        <Row label="Email address" desc="Used to sign in to Gradey">
          <Input aria-label="Email" type="email" className="settings-control" value={email} onChange={(e) => setEmail(e.target.value)} />
        </Row>
        {err && <p className="fw-medium text-danger">{err}</p>}
        <div className="text-end">
          <Btn
            onClick={() => {
              if (!/^[a-zA-Z0-9_.]{3,20}$/.test(username)) {
                return setErr('Username must be 3–20 letters, numbers, dots or underscores.')
              }
              const e = updateAccount(account.id, { username, email: email.trim().toLowerCase() })
              if (e) return setErr(e)
              setErr('')
              update((d) => void (d.profile.displayName = name.trim() || username))
              refresh()
              toast('Account details updated')
            }}
          >
            Save account
          </Btn>
        </div>
      </Group>

      <Group title="Security">
        <Row label="Current password">
          <Input
            aria-label="Current password"
            type="password"
            className="settings-control"
            value={pw.cur}
            onChange={(e) => setPw({ ...pw, cur: e.target.value })}
          />
        </Row>
        <Row label="New password" desc="At least 6 characters">
          <Input
            aria-label="New password"
            type="password"
            className="settings-control"
            value={pw.next}
            onChange={(e) => setPw({ ...pw, next: e.target.value })}
          />
        </Row>
        <div className="text-end">
          <Btn
            v="ghost"
            disabled={!pw.cur || !pw.next}
            onClick={async () => {
              const e = await changePassword(account.id, pw.cur, pw.next)
              if (e) return toast(e)
              setPw({ cur: '', next: '' })
              toast('Password updated')
            }}
          >
            Update password
          </Btn>
        </div>
        <div className="border-top pt-4">
          <Row label="Delete account" desc="Permanently remove your account, grades, journeys, and saved progress">
            <Btn v="danger" onClick={() => setConfirmDelete(true)}>
              Delete account
            </Btn>
          </Row>
        </div>
      </Group>

      {confirmDelete && (
        <Dialog
          eyebrow="MY ACCOUNT"
          title="Delete your account?"
          onClose={() => setConfirmDelete(false)}
          width={450}
          description="This permanently removes your account and every piece of saved progress. This action cannot be undone."
          footer={
            <>
              <Btn v="ghost" onClick={() => setConfirmDelete(false)}>
                Cancel
              </Btn>
              <Btn
                v="danger"
                onClick={() => {
                  deleteAccount(account.id)
                  signOut()
                }}
              >
                Delete forever
              </Btn>
            </>
          }
        />
      )}
    </>
  )
}
