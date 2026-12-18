import { useEffect, useState, type ReactNode } from 'react'
import FormulaEditor from '../components/FormulaEditor'
import { Btn, Check, Dialog, Input, Select, Toggle } from '../components/ui'
import { api } from '../lib/api'
import { log, useUser } from '../lib/AppContext'
import { formatDate, TIME_ZONES, timeAgo } from '../lib/dates'
import { formatGrade, overallAverage, subjectGrade } from '../lib/game'
import { LANGUAGES, tr, trn, type Language, type Text } from '../lib/i18n'
import { archiveWarning, clearGrades, parseSchoolYear, semesterExists } from '../lib/semesters'
import { cleanGrading, gradingValid, setGrading } from '../lib/subjects'
import { Warning } from '../modals/SubjectModals'
import type { Account, Grading, Settings as S } from '../lib/types'

type Section = 'account' | 'general' | 'academic' | 'pomodoro' | 'quests' | 'cosmetic'

const GROUPS: { label: Text; items: { id: Section; label: Text }[] }[] = [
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

function mapInitialTab(raw: string | null): Section {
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

/** Settings that are on or off. */
type Switch = { [K in keyof S]: S[K] extends boolean ? K : never }[keyof S]

function useSettings() {
  const { data, update } = useUser()
  const set = <K extends keyof S>(k: K, v: S[K]) => update((d) => void (d.settings[k] = v))
  return { st: data.settings, set }
}

function SwitchRow({ name, label, desc }: { name: Switch; label: Text; desc: Text }) {
  const { st, set } = useSettings()
  return (
    <Row label={tr(label)} desc={tr(desc)}>
      <Toggle label={tr(label)} on={st[name]} onChange={(v) => set(name, v)} />
    </Row>
  )
}

export default function Settings() {
  const { initialSettingsTab } = useUser()
  const [section, setSection] = useState<Section>(() => mapInitialTab(initialSettingsTab))
  const title = GROUPS.flatMap((g) => g.items).find((i) => i.id === section)!.label

  return (
    <div className="container-xxl vstack gap-4 px-3 px-sm-4 pt-4 pt-sm-5 pb-5">
      <div>
        <h1>{tr('Settings')}</h1>
        <p className="mt-1 text-body-secondary">
          {tr('Personalize your account, grading preferences, Pomodoro sessions, and visual effects.')}
        </p>
      </div>

      <div className="row g-4">
        {/* Clean Sidebar Navigation */}
        <div className="col-lg-3">
          <nav aria-label={tr('Settings sections')} className="card settings-nav bg-primary-subtle">
            <div className="card-body vstack gap-3 p-3">
              {GROUPS.map((g) => (
                <div key={g.label}>
                  <p className="eyebrow mb-1 px-2">{tr(g.label)}</p>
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
                          {tr(i.label)}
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
          <h2>{tr(title)}</h2>
          {section === 'account' && <AccountPanel />}
          {section === 'general' && <GeneralPanel />}
          {section === 'academic' && <AcademicPanel />}
          {section === 'pomodoro' && <PomodoroPanel />}
          {section === 'quests' && <QuestPanel />}
          {section === 'cosmetic' && (
            <Group title={tr('Cosmetic & Visual Effects')}>
              <SwitchRow
                name="cloudTransitions"
                label="Cloud transitions"
                desc="Play the cloud curtain when entering or switching Gradey Journeys"
              />
              <SwitchRow
                name="ambientMotion"
                label="Ambient world motion"
                desc="Animated birds, clouds, water sparkles, and leaves on the journey map"
              />
              <SwitchRow name="confetti" label="Confetti bursts" desc="Celebrate level completions and EXP gains with confetti" />
            </Group>
          )}
        </main>
      </div>
    </div>
  )
}

/* ---------- General ---------- */

const DATE_FORMATS: S['dateFormat'][] = ['mdy-short', 'mm/dd/yyyy', 'dd/mm/yyyy', 'yyyy-mm-dd']

function GeneralPanel() {
  const { toast } = useUser()
  const { st, set } = useSettings()

  const toggleDesktop = async (on: boolean) => {
    if (on) {
      const permission = 'Notification' in window ? await Notification.requestPermission() : 'denied'
      if (permission !== 'granted') return toast(tr('Your browser is blocking notifications. Allow them for this site first.'))
    }
    set('desktopNotifications', on)
  }

  return (
    <>
      <Group title={tr('Notifications & Reminders')}>
        <div>
          <p className="fw-semibold">{tr('Remind me about…')}</p>
          <p className="small text-body-tertiary">{tr('Reminders appear under the bell at the top of the page.')}</p>
          <div className="row row-cols-1 row-cols-sm-2 g-2 mt-1 settings-checks">
            <OptCheck label={tr('Task deadlines')} on={st.notifyDeadline} onChange={(v) => set('notifyDeadline', v)} />
            <OptCheck label={tr('Achievements')} on={st.notifyAchievements} onChange={(v) => set('notifyAchievements', v)} />
            <OptCheck label={tr('Upcoming exams')} on={st.notifyExam} onChange={(v) => set('notifyExam', v)} />
            <OptCheck label={tr('Low-grade alerts')} on={st.notifyLowGrade} onChange={(v) => set('notifyLowGrade', v)} />
            <OptCheck label={tr('Daily quests')} on={st.notifyQuests} onChange={(v) => set('notifyQuests', v)} />
          </div>
        </div>
        <Row
          label={tr('Desktop notifications')}
          desc={tr('Also show reminders and finished quests as browser notifications while Gradey is open')}
        >
          <Toggle label={tr('Desktop notifications')} on={st.desktopNotifications} onChange={toggleDesktop} />
        </Row>
        <Row label={tr('Email notifications')} desc={tr('Receive email digests when grades drop below your target')}>
          <span className="badge badge-lg rounded-pill bg-body-secondary text-body-secondary">{tr('Coming Soon')}</span>
        </Row>
      </Group>

      <Group title={tr('Language & Region')}>
        <Row label={tr('Language')} desc={tr('Choose your preferred interface language')}>
          <Select
            ariaLabel={tr('Language')}
            className="settings-control"
            value={st.language}
            onChange={(v) => set('language', v as Language)}
            options={LANGUAGES}
          />
        </Row>
        <Row label={tr('Time zone')} desc={tr('Used for streaks and daily quest resets')}>
          <Select
            ariaLabel={tr('Time zone')}
            className="settings-control"
            value={st.timeZone}
            onChange={(v) => set('timeZone', v)}
            options={TIME_ZONES.map((z) => ({ value: z, label: z.replace(/_/g, ' ') }))}
          />
        </Row>
        <Row label={tr('Date format')} desc={tr('How deadlines and logs are displayed')}>
          <Select
            ariaLabel={tr('Date format')}
            className="settings-control"
            value={st.dateFormat}
            onChange={(v) => set('dateFormat', v as S['dateFormat'])}
            options={DATE_FORMATS.map((f) => ({ value: f, label: formatDate('2026-12-31', f) }))}
          />
        </Row>
      </Group>

      <Group title={tr('Application Behavior')}>
        <Row label={tr('Default startup page')} desc={tr('Screen that opens when you sign in to Gradey')}>
          <Select
            ariaLabel={tr('Default startup page')}
            className="settings-control"
            value={st.startupPage}
            onChange={(v) => set('startupPage', v as S['startupPage'])}
            options={[
              { value: 'home', label: tr('Home') },
              { value: 'journey', label: tr('Gradey Journey') },
              { value: 'grades', label: tr('Grades') },
              { value: 'profile', label: tr('Profile') },
            ]}
          />
        </Row>
        <Row label={tr('Completed tasks display')} desc={tr('Choose how finished tasks behave in your TO-DO list')}>
          <Select
            ariaLabel={tr('Completed tasks display')}
            className="settings-control"
            value={st.completedDisplay}
            onChange={(v) => set('completedDisplay', v as S['completedDisplay'])}
            options={[
              { value: 'history', label: tr('Move to history') },
              { value: 'strike', label: tr('Keep crossed off') },
            ]}
          />
        </Row>
        <SwitchRow
          name="autoCalc"
          label="Auto-calculate subject averages"
          desc="Update averages as scores change. When off, press Calculate to see them"
        />
        <SwitchRow
          name="autoCheckQuests"
          label="Auto-complete Daily Quests"
          desc="Mark quests done automatically when a Pomodoro finishes"
        />
        <SwitchRow name="keyboardShortcuts" label="Enable keyboard shortcuts" desc="Press N to add a task, G for Grades, or P for Pomodoro" />
        <SwitchRow
          name="confirmPrompts"
          label="Confirmation prompts"
          desc="Ask before permanently deleting a score, level, or attendance record"
        />
      </Group>
    </>
  )
}

/* ---------- Pomodoro, quests ---------- */

function PomodoroPanel() {
  const { st, set } = useSettings()
  return (
    <Group title={tr('Pomodoro Timer')}>
      <Row label={tr('Focus length (minutes)')} desc={tr('Default duration of each Daily Quest focus session')}>
        <NumBox label={tr('Focus length (minutes)')} value={st.focusMinutes} min={5} max={90} onCommit={(v) => set('focusMinutes', v)} />
      </Row>
      <p className="rounded-2 bg-body-secondary px-3 py-2 small text-body-secondary">
        {tr('Tip: the timer modal includes a Demo (15s) preset for quick testing. It does not change this default focus length.')}
      </p>
      <Row label={tr('Short break (minutes)')} desc={tr('Rest interval between focus blocks')}>
        <NumBox label={tr('Short break (minutes)')} value={st.shortBreak} min={1} max={30} onCommit={(v) => set('shortBreak', v)} />
      </Row>
      <Row label={tr('Long break (minutes)')} desc={tr('Extended break after four focus sessions')}>
        <NumBox label={tr('Long break (minutes)')} value={st.longBreak} min={5} max={60} onCommit={(v) => set('longBreak', v)} />
      </Row>
      <SwitchRow name="autoStartBreaks" label="Auto-start breaks" desc="Start the break timer immediately when focus ends" />
      <SwitchRow name="timerSound" label="Timer chime" desc="Play a gentle sound when a focus session finishes" />
    </Group>
  )
}

function QuestPanel() {
  const { st, set } = useSettings()
  return (
    <Group title={tr('Daily Quests & EXP')}>
      <Row label={tr('Quests per day')} desc={tr('Daily Quests pair automatically with your Smart Suggestions')}>
        <Select
          ariaLabel={tr('Quests per day')}
          className="settings-control"
          value={String(st.questsPerDay)}
          onChange={(v) => set('questsPerDay', Number(v))}
          options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: trn(n, '{n} quest', '{n} quests') }))}
        />
      </Row>
      <Row label={tr('Bonus EXP per quest')} desc={tr('Added to the EXP you earn for the length of the focus session')}>
        <Select
          ariaLabel={tr('Bonus EXP per quest')}
          className="settings-control"
          value={String(st.questExp)}
          onChange={(v) => set('questExp', Number(v))}
          options={[1, 2, 3, 4, 5].map((n) => ({ value: String(n), label: `+${n} EXP` }))}
        />
      </Row>
      <SwitchRow name="expPopups" label="EXP pop-ups" desc="Celebrate completed levels on the Journey map" />
      <SwitchRow name="streakReminders" label="Streak reminders" desc="Remind you before your daily study streak resets" />
      <p className="rounded-2 bg-body-secondary px-3 py-2 small fst-italic text-body-secondary">
        {tr(
          'Journey levels award +4 EXP and final castle checks award +7 EXP upon completion. Every 10 EXP levels you up (+2 HP, +1 Mana).',
        )}
      </p>
    </Group>
  )
}

/* ---------- Academic ---------- */

const DEFAULT_KEY = '__default__'
const SEMESTER_KEY = '__semester__'

function FormulaForm({ initial, onSave }: { initial: Grading; onSave: (g: Grading) => void }) {
  const [saved, setSaved] = useState(initial)
  const [draft, setDraft] = useState(initial)
  const changed = draft !== saved
  return (
    <>
      <FormulaEditor value={draft} onChange={setDraft} />
      <div className="d-flex align-items-center justify-content-end gap-3">
        {changed && <p className="small text-body-secondary">{tr('Not saved yet')}</p>}
        <Btn
          disabled={!changed || !gradingValid(draft)}
          onClick={() => {
            onSave(draft)
            setSaved(draft)
          }}
        >
          {tr('Save formula')}
        </Btn>
      </div>
    </>
  )
}

/** Name and school year of the current semester, saved on leaving a field once they are complete and unused. */
function SemesterFields() {
  const { data, update } = useUser()
  const { semesterLabel, schoolYear } = data.settings
  const years = schoolYear.split(/[–-]/).map((x) => x.trim())
  const [label, setLabel] = useState(semesterLabel)
  const [from, setFrom] = useState(years[0] ?? '')
  const [to, setTo] = useState(years[1] ?? '')
  const year = parseSchoolYear(`${from}–${to}`)
  const problem = !label.trim()
    ? tr('Enter a semester name.')
    : !year
      ? tr('Write the school year as two years in a row, like 2026–2027.')
      : semesterExists(data, label, year, 'current')
        ? tr('You already have an archived semester named {semester}.', { semester: `${label.trim()} · ${year}` })
        : null
  const save = () => {
    if (problem || !year || (label.trim() === semesterLabel && year === schoolYear)) return
    update((d) => void Object.assign(d.settings, { semesterLabel: label.trim(), schoolYear: year }))
  }

  return (
    <div onBlur={save}>
      <Row label={tr('Current semester & school year')}>
        <Input
          aria-label={tr('Semester')}
          className="w-auto"
          size={14}
          maxLength={60}
          value={label}
          onChange={(e) => setLabel(e.target.value)}
        />
        <div className="d-flex align-items-center gap-2">
          <Input
            aria-label={tr('School year start')}
            className="w-auto text-center"
            size={5}
            value={from}
            onChange={(e) => setFrom(e.target.value)}
          />
          <span className="text-body-tertiary">–</span>
          <Input
            aria-label={tr('School year end')}
            className="w-auto text-center"
            size={5}
            value={to}
            onChange={(e) => setTo(e.target.value)}
          />
        </div>
      </Row>
      {problem && (
        <p role="status" className="mt-2 small fw-semibold text-danger">
          {problem} {tr('Not saved yet.')}
        </p>
      )}
    </div>
  )
}

function AcademicPanel() {
  const { data, archive, update, toast } = useUser()
  const { st, set } = useSettings()
  const [formulaTarget, setFormulaTarget] = useState(DEFAULT_KEY)
  const [goalTarget, setGoalTarget] = useState(SEMESTER_KEY)
  const [confirmReset, setConfirmReset] = useState(false)
  const [calculated, setCalculated] = useState<number | null>(null)
  const subject = data.subjects.find((s) => s.id === formulaTarget)

  const saveFormula = (g: Grading) => {
    update((d) => {
      if (!subject) return void (d.settings.defaultGrading = cleanGrading(g))
      const s = d.subjects.find((x) => x.id === subject.id)
      if (s) setGrading(s, g)
    })
    toast(subject ? tr('Formula saved for {subject}', { subject: subject.name }) : tr('Default formula saved for new subjects'))
  }

  const goalSubject = data.subjects.find((s) => s.id === goalTarget)
  const goal = goalSubject ? goalSubject.goal ?? st.targetGoal : st.targetGoal
  const finalGrade = goalSubject ? subjectGrade(goalSubject) : overallAverage(data.subjects)
  const subjectOptions = (first: { value: string; label: string }) => [
    first,
    ...data.subjects.map((s) => ({ value: s.id, label: s.code ? `${s.code} · ${s.name}` : s.name })),
  ]
  const semester = archive?.label ?? `${st.semesterLabel} · ${st.schoolYear}`

  return (
    <>
      <Group title={tr('Grade System')}>
        <Row label={tr('Grading scale')} desc={tr('Choose how averages are formatted across Gradey')}>
          <Select
            ariaLabel={tr('Grading scale')}
            className="settings-control"
            value={st.gradeSystem}
            onChange={(v) => set('gradeSystem', v as S['gradeSystem'])}
            options={[
              { value: 'percent', label: tr('Percentage (0–100%)') },
              { value: 'gpa4', label: tr('4.0 GPA Scale') },
              { value: 'ph', label: tr('PH Scale (1.00–5.00)') },
            ]}
          />
        </Row>
        <Row label={tr('Passing grade')} desc={tr('Used for low-grade alerts and for what you need on your last item')}>
          <NumBox label={tr('Passing grade')} value={st.passingGrade} min={50} max={100} onCommit={(v) => set('passingGrade', v)} />
        </Row>

        <div className="border-top pt-3 vstack gap-3">
          <Row label={tr('Grading formula')} desc={tr('Set the default for new subjects, or change one subject')}>
            <Select
              ariaLabel={tr('Subject for grading formula')}
              className="settings-control"
              value={formulaTarget}
              onChange={setFormulaTarget}
              options={subjectOptions({ value: DEFAULT_KEY, label: tr('Default (new subjects)') })}
            />
          </Row>
          {subject && <Warning text={archiveWarning(archive)} />}
          <FormulaForm key={subject?.id ?? DEFAULT_KEY} initial={subject ?? st.defaultGrading} onSave={saveFormula} />
        </div>
      </Group>

      <Group title={tr('Semester & Target Goal')}>
        <SemesterFields />

        <Row label={tr('Target grade goal')} desc={tr('Customize for the whole semester or a specific course')}>
          <Select
            ariaLabel={tr('Target goal scope')}
            className="settings-control"
            value={goalTarget}
            onChange={(v) => {
              setGoalTarget(v)
              setCalculated(null)
            }}
            options={subjectOptions({ value: SEMESTER_KEY, label: tr('Whole semester') })}
          />
          <NumBox
            label={tr('Target goal')}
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
              toast(tr('Target goal updated to {n}%', { n: v }))
            }}
          />
          <span className="badge badge-lg bg-body-secondary text-body">
            {tr('Current: {grade}', { grade: formatGrade(st.autoCalc ? finalGrade : calculated, st.gradeSystem) })}
          </span>
          {!st.autoCalc && (
            <Btn v="chip" size="sm" onClick={() => setCalculated(finalGrade)}>
              {tr('Calculate')}
            </Btn>
          )}
        </Row>

        <div className="border-top pt-4">
          <Row
            label={tr('Reset semester')}
            desc={tr('Clear every score and attendance record in {semester}. Your subjects, EXP, and level stay.', { semester })}
          >
            <Btn v="danger" disabled={!data.subjects.length} onClick={() => setConfirmReset(true)}>
              {tr('Reset semester')}
            </Btn>
          </Row>
        </div>
      </Group>

      <Group title={tr('Smart Suggestions')}>
        <SwitchRow
          name="suggestRequiredScore"
          label="Required score forecasts"
          desc="Show what ungraded items need for you to pass and to hit your goal"
        />
        <SwitchRow name="smartSuggestions" label="Dashboard study suggestions" desc="Display personalized study prompts on Home" />
        <SwitchRow name="suggestBelowTarget" label="Priority subject alerts" desc="Highlight courses falling below your target grade" />
        <SwitchRow name="questPairing" label="Daily Quest pairing" desc="Match Pomodoro Daily Quests to your lowest-performing courses" />
      </Group>

      {confirmReset && (
        <Dialog
          eyebrow={semester}
          title={tr('Clear all scores and attendance?')}
          onClose={() => setConfirmReset(false)}
          width={450}
          description={trn(
            data.subjects.length,
            'This empties the grades of {n} subject. You can’t undo it.',
            'This empties the grades of {n} subjects. You can’t undo it.',
          )}
          footer={
            <>
              <Btn v="ghost" onClick={() => setConfirmReset(false)}>
                {tr('Cancel')}
              </Btn>
              <Btn
                v="danger"
                onClick={() => {
                  update((d) => {
                    clearGrades(d.subjects)
                    log(d, tr('Reset the grades of {semester}', { semester }), 'subject')
                  })
                  setConfirmReset(false)
                  toast(tr('Scores and attendance cleared'))
                }}
              >
                {tr('Reset semester')}
              </Btn>
            </>
          }
        />
      )}
    </>
  )
}

/* ---------- Account ---------- */

function AccountPanel() {
  const { saveNow, toast } = useUser()
  const [exporting, setExporting] = useState(false)

  const exportCsv = async () => {
    setExporting(true)
    // The file is made from the database, so the newest changes have to be there first.
    const saved = await saveNow()
    setExporting(false)
    if (!saved) return toast(tr('Your latest changes aren’t saved yet, so the export would be incomplete. Try again in a moment.'))
    window.location.href = '/api/settings/export/csv'
  }

  return (
    <>
      <ProfileForm />
      <PasswordForm />
      <SessionList />
      <Group title={tr('Your data')}>
        <Row label={tr('Export academic records')} desc={tr('Download your subjects, scores, attendance, tasks, and EXP history as a CSV file')}>
          <Btn v="ghost" disabled={exporting} onClick={exportCsv}>
            {tr('Download CSV')}
          </Btn>
        </Row>
        <div className="border-top pt-4">
          <DeleteAccount />
        </div>
      </Group>
    </>
  )
}

function ProfileForm() {
  const { data, account, setAccount, update, toast } = useUser()
  const [name, setName] = useState(data.profile.displayName)
  const [username, setUsername] = useState(account.username)
  const [email, setEmail] = useState(account.email)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    const res = await api<Account>('PUT', '/api/settings/account', { username, email: email.trim() })
    setBusy(false)
    setErr(res.error)
    if (!res.data) return
    setAccount(res.data)
    setEmail(res.data.email)
    const displayName = name.trim() || res.data.username
    setName(displayName)
    if (displayName !== data.profile.displayName) update((d) => void (d.profile.displayName = displayName))
    toast(tr('Account details updated'))
  }

  return (
    <Group title={tr('Profile')}>
      <Row label={tr('Display name')} desc={tr('Shown on your profile, friends list, and leaderboard')}>
        <Input
          aria-label={tr('Display name')}
          className="settings-control"
          maxLength={60}
          value={name}
          onChange={(e) => setName(e.target.value)}
        />
      </Row>
      <Row label={tr('Username')} desc={tr('Friends find you by this handle')}>
        <Input
          aria-label={tr('Username')}
          className="settings-control"
          maxLength={20}
          value={username}
          onChange={(e) => setUsername(e.target.value.replace(/^@/, ''))}
        />
      </Row>
      <Row label={tr('Email address')} desc={tr('Used to sign in to Gradey')}>
        <Input
          aria-label={tr('Email address')}
          type="email"
          className="settings-control"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Row>
      {err && (
        <p role="alert" className="fw-medium text-danger">
          {err}
        </p>
      )}
      <div className="text-end">
        <Btn disabled={busy} onClick={save}>
          {tr('Save account')}
        </Btn>
      </div>
    </Group>
  )
}

const NO_PASSWORDS = { currentPassword: '', newPassword: '', confirmPassword: '' }

function PasswordForm() {
  const { toast } = useUser()
  const [form, setForm] = useState(NO_PASSWORDS)
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async () => {
    setBusy(true)
    const res = await api('POST', '/api/settings/password', form)
    setBusy(false)
    setErr(res.error)
    if (!res.ok) return
    setForm(NO_PASSWORDS)
    toast(tr('Password updated. Other devices were signed out.'))
  }

  const field = (key: keyof typeof form, label: string, desc?: string) => (
    <Row label={label} desc={desc}>
      <Input
        aria-label={label}
        type="password"
        autoComplete={key === 'currentPassword' ? 'current-password' : 'new-password'}
        className="settings-control"
        value={form[key]}
        onChange={(e) => setForm({ ...form, [key]: e.target.value })}
      />
    </Row>
  )

  return (
    <Group title={tr('Security')}>
      {field('currentPassword', tr('Current password'))}
      {field('newPassword', tr('New password'), tr('At least 6 characters'))}
      {field('confirmPassword', tr('Confirm new password'))}
      {err && (
        <p role="alert" className="fw-medium text-danger">
          {err}
        </p>
      )}
      <div className="text-end">
        <Btn v="ghost" disabled={busy || !form.currentPassword || !form.newPassword || !form.confirmPassword} onClick={save}>
          {tr('Update password')}
        </Btn>
      </div>
    </Group>
  )
}

interface Session {
  id: string
  device: string
  ipAddress: string | null
  signedInAt: string
  lastSeenAt: string
  isCurrent: boolean
}

function SessionList() {
  const { toast } = useUser()
  const [sessions, setSessions] = useState<Session[] | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    api<Session[]>('GET', '/api/settings/sessions').then((res) => {
      setSessions(res.data)
      setErr(res.error)
    })
  }, [])

  const end = async (url: string, done: string) => {
    const res = await api<Session[]>('DELETE', url)
    if (!res.data) return toast(res.error)
    setSessions(res.data)
    toast(done)
  }

  return (
    <Group title={tr('Active sessions')}>
      {err && <p className="fw-medium text-danger">{err}</p>}
      {!sessions && !err && <p className="text-body-secondary">{tr('Loading…')}</p>}
      {sessions?.map((s) => (
        <Row
          key={s.id}
          label={s.device === 'Unknown browser' ? tr('Unknown browser') : s.device}
          desc={[
            s.ipAddress,
            tr('Signed in {date}', { date: formatDate(s.signedInAt) }),
            !s.isCurrent && tr('Last used {when}', { when: timeAgo(s.lastSeenAt) }),
          ]
            .filter(Boolean)
            .join(' · ')}
        >
          {s.isCurrent ? (
            <span className="badge badge-lg rounded-pill bg-success-subtle text-success">{tr('This device')}</span>
          ) : (
            <Btn v="ghost" size="sm" onClick={() => end(`/api/settings/sessions/${s.id}`, tr('Signed out {device}', { device: s.device }))}>
              {tr('Sign out')}
            </Btn>
          )}
        </Row>
      ))}
      {sessions && sessions.length > 1 && (
        <div className="text-end">
          <Btn v="ghost" onClick={() => end('/api/settings/sessions', tr('Signed out all other devices'))}>
            {tr('Sign out all other devices')}
          </Btn>
        </div>
      )}
    </Group>
  )
}

function DeleteAccount() {
  const { leave } = useUser()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const close = () => {
    setOpen(false)
    setPassword('')
    setErr('')
  }

  const remove = async () => {
    setBusy(true)
    const res = await api('DELETE', '/api/settings/account', { password })
    setBusy(false)
    if (res.ok) leave()
    else setErr(res.error)
  }

  return (
    <>
      <Row label={tr('Delete account')} desc={tr('Permanently remove your account, grades, journeys, and saved progress')}>
        <Btn v="danger" onClick={() => setOpen(true)}>
          {tr('Delete account')}
        </Btn>
      </Row>
      {open && (
        <Dialog
          eyebrow={tr('MY ACCOUNT')}
          title={tr('Delete your account?')}
          onClose={close}
          width={450}
          description={tr('This permanently removes your account and every piece of saved progress. This action cannot be undone.')}
          footer={
            <>
              <Btn v="ghost" onClick={close}>
                {tr('Cancel')}
              </Btn>
              <Btn v="danger" disabled={busy || !password} onClick={remove}>
                {tr('Delete forever')}
              </Btn>
            </>
          }
        >
          <div>
            <label htmlFor="delete-password" className="form-label">
              {tr('Enter your password to confirm')}
            </label>
            <Input
              id="delete-password"
              type="password"
              autoFocus
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && password && remove()}
            />
            {err && (
              <p role="alert" className="mt-2 fw-medium text-danger">
                {err}
              </p>
            )}
          </div>
        </Dialog>
      )}
    </>
  )
}
