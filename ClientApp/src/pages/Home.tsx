import { useEffect, useRef, useState } from 'react'
import { CharacterSprite } from '../components/Character'
import { ClassIcon } from '../components/ClassArt'
import PixelLandscape, { HOME_LANDSCAPE } from '../components/PixelLandscape'
import { Btn, Card, Check } from '../components/ui'
import { grantExp, log, useUser } from '../lib/AppContext'
import { today, uid } from '../lib/db'
import { toFileMetas } from '../lib/files'
import {
  className,
  dailyQuests,
  DEFAULT_LEVELS,
  formatDate,
  formatGrade,
  generateTrack,
  sortTodos,
  stats,
  streak,
  subjectGrade,
  subjectLabel,
  suggestions,
  type Suggestion,
} from '../lib/game'
import { newSubject } from '../lib/subjects'
import { usePomodoro, expForFocusSeconds } from '../lib/PomodoroContext'
import type { Page } from '../lib/types'
import SuggestionsModal from '../modals/SuggestionsModal'
import { AddTaskModal, FilterModal, HistoryModal } from '../modals/TodoModals'

function StreakPill({ days }: { days: number }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#ff683a]/25 px-3 py-1 text-[11.5px] font-semibold text-[#ffae42]">
      <img alt="" className="h-3.5 w-3" src="/assets/f758d2d3b5077dc8.svg" />
      {days}-Day Streak
    </span>
  )
}

function formatQuestTimer(seconds: number, live: boolean) {
  const total = Math.max(0, Math.ceil(seconds))
  const mm = String(Math.floor(total / 60)).padStart(2, '0')
  const ss = String(total % 60).padStart(2, '0')
  return live || total < 60 ? `${mm}:${ss}` : `${Math.round(total / 60)}m`
}

function JourneyHeroRow() {
  const { data, account } = useUser()
  const s = stats(data.exp)
  const pct = Math.min(100, (s.into / s.need) * 100)
  const remaining = s.need - s.into

  return (
    <div className="grid items-stretch gap-5 lg:grid-cols-[460px_minmax(0,1fr)]">
      {/* Dark Journey Progress Card */}
      <div className="relative flex flex-col justify-between overflow-hidden rounded-2xl bg-[#2c293e] p-6 text-[#fff3d1] shadow-[0_14px_30px_-14px_rgba(44,41,62,0.45)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3.5">
            <ClassIcon id={data.profile.classId} size={62} active />
            <div className="min-w-0">
              <p className="truncate text-[21px] font-bold leading-tight text-[#fff3d1]">
                {data.profile.displayName}
              </p>
              <p className="mt-0.5 truncate text-[13px] text-[#d9ccb0]">@{account.username}</p>
            </div>
          </div>

          <div className="relative -my-3 -mr-1 h-[110px] w-[80px] shrink-0 overflow-hidden">
            <CharacterSprite avatar={data.profile.avatar} pose="jump" className="absolute inset-0 size-full" />
          </div>
        </div>

        <div className="mt-5">
          <div className="flex items-baseline justify-between gap-2 text-[13.5px]">
            <span className="font-semibold text-white">
              Level {s.level} {className(data.profile.classId)}
            </span>
            <span className="text-[12.5px] font-medium tabular-nums text-[#e5dac0]">
              {s.into} / {s.need} XP
            </span>
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#4e465c]">
            <div
              className="gradey-bar-sheen h-full rounded-full bg-[#ffb545] transition-[width] duration-700 ease-[cubic-bezier(0.16,1,0.3,1)]"
              style={{ width: `${pct}%` }}
            />
          </div>
          <div className="mt-3.5 flex items-center justify-between">
            <StreakPill days={streak(data.heatmap)} />
            <span className="text-[12px] font-medium text-[#cfc2a8]">
              HP {s.hp} · Mana {s.mana}
            </span>
          </div>
        </div>
      </div>

      {/* Pixel Road to Next Level */}
      <div className="flex flex-col justify-center rounded-2xl border border-[#e6d3ad] bg-[#fffaf0]/85 px-6 py-5 shadow-[0_10px_28px_-18px_rgba(44,41,62,0.14)]">
        <div className="flex items-baseline justify-between gap-3">
          <p className="text-[16px] font-bold text-[#2c293e]">Your Gradey Journey</p>
          <p className="text-[12.5px] font-semibold tabular-nums text-[#8b6532]">{remaining} XP to next level</p>
        </div>

        <div className="relative mt-4 h-[108px] w-full overflow-hidden rounded-xl bg-gradient-to-b from-[#fff5dc] to-[#f8e7be] px-4">
          {/* Pixel ground road */}
          <img
            alt=""
            aria-hidden
            src="/assets/44072bc4a69240de.svg"
            className="pointer-events-none absolute bottom-2 left-4 right-4 h-4 w-[calc(100%-2rem)] object-fill"
          />
          {/* Grass / path accents */}
          <img
            alt=""
            aria-hidden
            src="/assets/2e745aa9bd4ac191.svg"
            className="pointer-events-none absolute bottom-6 left-8 h-5 w-[72%] object-contain opacity-90"
          />
          {/* Floating coins */}
          <img
            alt=""
            aria-hidden
            src="/assets/97b7ea95649b91f3.svg"
            className="anim-coin-bob pointer-events-none absolute bottom-10 left-[28%] size-4"
          />
          <img
            alt=""
            aria-hidden
            src="/assets/97b7ea95649b91f3.svg"
            className="anim-coin-bob pointer-events-none absolute bottom-10 left-[56%] size-4"
            style={{ animationDelay: '-2.5s' }}
          />
          {/* Goal flag */}
          <img
            alt=""
            aria-hidden
            src="/assets/b980b191a92e5b9b.svg"
            className="pointer-events-none absolute bottom-6 right-5 h-14 w-auto"
          />
          {/* Running character sprite along road */}
          <div
            className="absolute bottom-2.5 h-[88px] w-[64px] transition-[left] duration-700 ease-out"
            style={{ left: `calc(14px + ${Math.min(0.84, s.into / s.need)} * (100% - 104px))` }}
          >
            <CharacterSprite avatar={data.profile.avatar} pose="run" className="size-full" />
          </div>
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[10.5px] font-bold uppercase tracking-[0.12em] text-[#8b775a]">
          <span>Level {s.level}</span>
          <span>Level {s.level + 1}</span>
        </div>
      </div>
    </div>
  )
}

function StudyCompanionBanner({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { update, toast } = useUser()
  const [text, setText] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [done, setDone] = useState(false)
  const input = useRef<HTMLInputElement>(null)

  const steps = [text.trim().length > 0, files.length > 0, done]

  const create = async () => {
    const raw = text.trim()
    if (!raw) return toast('Type a subject or topic first')
    setBusy(true)
    const [subjPart, ...rest] = raw.split(/\s+[—–-]\s+/)
    const topic = rest.join(' — ').trim() || subjPart

    const metas = await toFileMetas(files)
    const key = subjPart.trim().toLowerCase()
    let replaced = false
    update((d) => {
      let s = d.subjects.find((x) => x.name.toLowerCase() === key || x.code.toLowerCase() === key)
      if (!s) {
        s = newSubject(subjPart, '', d.settings)
        d.subjects.push(s)
        log(d, `Added subject ${s.name}`, 'subject')
      }
      replaced = d.tracks.some((t) => t.subjectId === s!.id)
      const track = generateTrack(
        s,
        topic,
        files,
        DEFAULT_LEVELS,
        d.tracks.filter((t) => t.subjectId !== s!.id).map((t) => t.mapIndex),
      )
      track.materials = metas
      d.tracks = d.tracks.filter((t) => t.subjectId !== s!.id)
      d.tracks.push(track)
      d.activeTrackId = track.id
      log(d, `Created a Gradey Journey for ${s.name}: ${track.topic}`, 'journey')
      if (d.tracks.length === 1) grantExp(d, 1, 'First journey created')
    })

    setBusy(false)
    setDone(true)
    toast(replaced ? 'Journey updated with your new track' : 'Your new Gradey Journey is ready!')
    if (metas.length) sessionStorage.setItem('gradey:show-materials', '1')
    setTimeout(() => onNavigate('journey'), 650)
  }

  return (
    <section className="relative overflow-hidden rounded-2xl border-2 border-[#a87e34] bg-[#fff3d1] p-6 shadow-[0_6px_0_rgba(140,101,37,0.18),0_18px_36px_-18px_rgba(44,41,62,0.22)] sm:p-7">
      <PixelLandscape a={HOME_LANDSCAPE} className="opacity-70" />

      <div className="relative z-10 flex flex-col gap-4">
        {/* Top nameplate + 3 step badges */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <span className="inline-flex items-center rounded-md bg-[#2c293e] px-3 py-1 text-[10.5px] font-bold uppercase tracking-[0.14em] text-[#ffe4a0]">
            Gradey AI · Your Study Companion
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {[
              ['01', 'Subject', steps[0]],
              ['02', 'Materials', steps[1]],
              ['03', 'Your Track', steps[2]],
            ].map(([n, lbl, on]) => (
              <span
                key={n as string}
                className={`rounded-md border px-2.5 py-0.5 text-[10.5px] font-bold uppercase tracking-[0.06em] transition-colors ${
                  on
                    ? 'border-[#b58b45] bg-[#ffda84] text-[#5e3b11]'
                    : 'border-[#d9c7a3] bg-[#f7e8c7]/90 text-[#7a6a50]'
                }`}
              >
                {n} {lbl}
              </span>
            ))}
          </div>
        </div>

        {/* Heading + copy */}
        <div className="max-w-[700px]">
          <h1 className="text-[24px] font-bold leading-tight tracking-[-0.025em] text-[#2c293e] sm:text-[28px]">
            What subject will you learn?
          </h1>
          <p className="mt-1 text-[14px] leading-relaxed text-[#6b563c]">
            Tell Gradey what you’re studying and attach your lesson notes to generate a step-by-step study track.
          </p>
        </div>

        {/* Composer bar */}
        <div className="flex flex-col gap-2.5 rounded-xl border-2 border-[#a88e64] bg-[#fffdfa] p-2 shadow-[0_4px_12px_rgba(44,41,62,0.08)] sm:flex-row sm:items-center">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              aria-label="Add study files"
              onClick={() => input.current?.click()}
              className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg bg-[#2c293e] text-[24px] leading-none text-[#ffe4a0] transition-transform hover:bg-[#383450] active:scale-95"
            >
              +
            </button>
            <input
              ref={input}
              type="file"
              multiple
              accept=".pdf,.doc,.docx,.ppt,.pptx,image/*,.txt,.md,.cs,.js,.ts,.py"
              className="hidden"
              onChange={(e) => {
                const picked = Array.from(e.target.files ?? [])
                if (picked.length) {
                  setFiles((p) => [...p, ...picked])
                }
                e.target.value = ''
              }}
            />
            <div className="min-w-0 flex-1">
              <input
                aria-label="Subject or topic"
                value={text}
                onChange={(e) => {
                  setText(e.target.value)
                  setDone(false)
                }}
                onKeyDown={(e) => e.key === 'Enter' && create()}
                placeholder="e.g. Computer Programming — C# Fundamentals"
                className="w-full bg-transparent text-[15px] font-medium text-[#2c293e] outline-none placeholder:font-normal placeholder:text-[#8d806e]"
              />
              <p className="truncate text-[11.5px] text-[#7c6d59]">
                {files.length
                  ? `${files.length} file${files.length > 1 ? 's' : ''} attached: ${files.map((f) => f.name).join(', ')}`
                  : 'Format: Subject — Specific Topic (optional notes, slides, or syllabus)'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={create}
            className="h-11 shrink-0 cursor-pointer rounded-lg border-2 border-[#8c5a14] bg-[#ffb545] px-5 text-[14px] font-bold text-[#3d260b] shadow-[0_3px_0_rgba(130,81,16,0.3)] transition-all hover:-translate-y-0.5 hover:bg-[#ffc05d] active:translate-y-0 disabled:opacity-60"
          >
            {busy ? 'Creating…' : 'Create my track →'}
          </button>
        </div>

        {/* File helper row */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#6d593e]">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="cursor-pointer font-semibold text-[#5a452b] hover:underline"
            >
              + Add files: PDF, DOCX, PPTX, TXT, code, or images
            </button>
            {files.length > 0 && (
              <button
                type="button"
                onClick={() => setFiles([])}
                className="cursor-pointer font-semibold text-[#a8452f] hover:underline"
              >
                Clear files
              </button>
            )}
          </div>
          <span className="text-[11.5px] font-medium text-[#7b6340]">
            Uploaded files are not automatically checked — please attach materials related to your lesson.
          </span>
        </div>
      </div>
    </section>
  )
}

const SUBJECT_GRADIENTS = [
  { accent: '#f77d31', to: '#ffe1bd' },
  { accent: '#f59e0b', to: '#ffedc4' },
  { accent: '#286947', to: '#d7eed2' },
]

export default function Home({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { data, update, toast } = useUser()
  const pomo = usePomodoro()
  const st = data.settings
  const [modal, setModal] = useState<null | 'add' | 'filter' | 'history' | 'suggest'>(() =>
    sessionStorage.getItem('gradey:openAddTask') ? 'add' : null,
  )
  const [filter, setFilter] = useState('all')
  const [spin, setSpin] = useState(0)
  const [hoveredQuestId, setHoveredQuestId] = useState<string | null>(null)

  const quests = dailyQuests(data)
  const doneToday = data.questsDone.date === today() ? data.questsDone.ids : []
  const sugg = suggestions(data)
  const shown: Suggestion[] = sugg.length
    ? [...sugg.slice(spin % sugg.length), ...sugg.slice(0, spin % sugg.length)].slice(0, 2)
    : []

  const matches = (subjectId: string | null) =>
    filter === 'all' ? true : filter === 'personal' ? !subjectId : subjectId === filter
  const open = sortTodos(data.todos.filter((t) => !t.done && matches(t.subjectId)))
  const crossed = st.completedDisplay === 'strike' ? data.todos.filter((t) => t.done && matches(t.subjectId)) : []
  const filterLabel =
    filter === 'all' ? 'All subjects' : filter === 'personal' ? 'Personal' : subjectLabel(data.subjects, filter)

  useEffect(() => {
    sessionStorage.removeItem('gradey:openAddTask')
    const on = () => setModal('add')
    window.addEventListener('gradey:add-task', on)
    return () => window.removeEventListener('gradey:add-task', on)
  }, [])

  const toggleTodo = (id: string, done: boolean) =>
    update((d) => {
      const t = d.todos.find((x) => x.id === id)
      if (!t) return
      t.done = done
      t.completedAt = done ? new Date().toISOString() : undefined
      if (done) log(d, `Crossed off “${t.title}”`, 'todo')
    })

  return (
    <>
      <div className="anim-page-in mx-auto flex w-full max-w-[1280px] flex-col gap-7 px-4 pb-16 pt-7 sm:px-8">
        {/* Row 1: Journey progress + Pixel road */}
        <JourneyHeroRow />

        {/* Row 2: AI study companion */}
        <StudyCompanionBanner onNavigate={onNavigate} />

        {/* Row 3: Daily Quests + Smart Suggestions | My TO-DO List */}
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
          <div className="flex min-w-0 flex-col gap-6">
            {/* Daily Quests */}
            <Card accent className="p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-baseline gap-2.5">
                  <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#2c293e]">Daily Quests</h2>
                  <span className="text-[13px] font-semibold text-[#d97706]">XP by session length</span>
                </div>
                <Btn v="chip" className="!py-1.5 !text-[12.5px]" onClick={pomo.openStandalone}>
                  {pomo.hasActiveSession ? 'Resume Pomodoro' : 'Open Pomodoro'}
                </Btn>
              </div>
              <p className="mt-0.5 text-[13.5px] text-[#6b5c47]">Complete focus sessions to build your streak and level up.</p>

              <div className="mt-4 flex flex-col gap-3">
                {quests.map((q) => {
                  const done = doneToday.includes(q.id)
                  const activeHere = pomo.session.questId === q.id && pomo.phase === 'focus' && pomo.hasActiveSession && !done
                  const selectedSeconds =
                    pomo.phase === 'focus' && pomo.totalSec > 0 ? pomo.totalSec : pomo.durations.focus * 60
                  const displaySeconds = activeHere ? pomo.left : selectedSeconds
                  const xp = expForFocusSeconds(activeHere ? pomo.totalSec : selectedSeconds)
                  const timeLabel = formatQuestTimer(displaySeconds, activeHere)
                  const runningHere = activeHere && pomo.running
                  const pausedHere = activeHere && !pomo.running && !pomo.finished
                  const hovered = hoveredQuestId === q.id
                  const buttonLabel = done
                    ? 'Done ✓'
                    : runningHere
                      ? hovered
                        ? 'Pause'
                        : 'Running'
                      : pausedHere
                        ? hovered
                          ? 'Resume'
                          : 'Paused'
                        : 'Start'
                  return (
                    <div
                      key={q.id}
                      className="flex flex-wrap items-center gap-3 rounded-xl border border-[#ccb384] bg-[#f7eedb] px-4 py-3 sm:flex-nowrap"
                    >
                      <div className="min-w-0 flex-1">
                        <p
                          className={`truncate text-[14px] font-semibold text-[#2c293e] ${
                            done ? 'line-through opacity-55' : ''
                          }`}
                        >
                          {q.title}
                        </p>
                        <p className="mt-0.5 text-[11.5px] font-medium text-[#7c6a50]">+{xp} XP on completion</p>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        <span className={`inline-flex min-w-[58px] items-center justify-end gap-1.5 text-[13px] font-semibold tabular-nums ${activeHere ? 'text-[#b85a14]' : 'text-[#6d593e]'}`}>
                          <img alt="" className="h-4 w-5" src="/assets/64ed36d9f5d6730b.svg" />
                          {timeLabel}
                        </span>
                        <button
                          type="button"
                          disabled={done}
                          onMouseEnter={() => setHoveredQuestId(q.id)}
                          onMouseLeave={() => setHoveredQuestId((id) => (id === q.id ? null : id))}
                          onClick={() => {
                            if (activeHere) {
                              if (pomo.finished) pomo.openStandalone()
                              else pomo.toggleRunning()
                              return
                            }
                            pomo.startQuestSession(q)
                          }}
                          className={`h-8 min-w-[96px] cursor-pointer rounded-lg border px-3.5 text-[13px] font-bold transition-all enabled:hover:-translate-y-0.5 disabled:cursor-default disabled:border-[#cbb794] disabled:bg-[#eadcc2] disabled:text-[#7c6d59] ${
                            runningHere
                              ? 'border-[#2c293e] bg-[#2c293e] text-[#ffd470] enabled:hover:bg-[#383450]'
                              : pausedHere
                                ? 'border-[#c9831e] bg-[#fff0bf] text-[#8a4e0b] enabled:hover:bg-[#ffe89a]'
                                : 'border-[#9d6719] bg-[#ffb545] text-[#3d260b] enabled:hover:bg-[#ffc161]'
                          }`}
                          title={
                            runningHere
                              ? 'Click to pause'
                              : pausedHere
                                ? 'Click to resume'
                                : undefined
                          }
                        >
                          {buttonLabel}
                        </button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </Card>

            {/* Smart Suggestions */}
            <Card accent className="p-6">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#2c293e]">Smart Suggestions</h2>
                <button
                  type="button"
                  aria-label="Refresh suggestions"
                  onClick={() => setSpin((n) => n + 1)}
                  className="flex size-8 cursor-pointer items-center justify-center rounded-lg border border-[#e3cfa9] bg-[#fffdf7] transition-transform duration-500 hover:bg-white"
                  style={{ transform: `rotate(${spin * 360}deg)` }}
                >
                  <img alt="" className="size-4" src="/assets/bf4aa6a2997f3c2d.svg" />
                </button>
              </div>

              <div className="mt-3.5 flex flex-col gap-2.5">
                {!st.smartSuggestions ? (
                  <div className="rounded-xl border border-[#dcc69d] bg-[#f7eedb] px-4 py-3.5 text-[13.5px] text-[#7c6a50]">
                    Study Suggestions are off.{' '}
                    <button
                      type="button"
                      onClick={() => onNavigate('settings')}
                      className="cursor-pointer font-semibold text-[#2c293e] underline"
                    >
                      Enable in Academic Preferences
                    </button>
                  </div>
                ) : shown.length === 0 ? (
                  <div className="rounded-xl border border-[#dcc69d] bg-[#f7eedb] px-4 py-3.5 text-[13.5px] text-[#7c6a50]">
                    You’re on track! Record scores or add upcoming tasks to generate personalized study tips.
                  </div>
                ) : (
                  shown.map((x) => (
                    <div
                      key={x.id}
                      className="anim-card-pop flex items-center gap-3.5 rounded-xl border border-[#ccb384] bg-[#f7eedb] px-4 py-3"
                    >
                      <img
                        alt=""
                        className="size-7 shrink-0"
                        src={x.cue === 'TARGET SCORE' ? '/assets/193ec1a351800536.svg' : '/assets/2d93dfff9d7d548e.svg'}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13.5px] font-bold text-[#2c293e]">{x.subject}</p>
                        <p className="truncate text-[13px] text-[#755f44]">{x.headline}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>

              <button
                type="button"
                onClick={() => setModal('suggest')}
                className="mt-4 h-9 w-full cursor-pointer rounded-xl border border-[#9d6719] bg-[#ffb545] text-[13.5px] font-bold text-[#3d260b] transition-colors hover:bg-[#ffc161]"
              >
                View Detailed Recommendations
              </button>
            </Card>
          </div>

          {/* My TO-DO List */}
          <Card accent className="flex min-h-[480px] flex-col p-6">
            <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#2c293e]">My TO-DO List</h2>

            <div className="mt-4 flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setModal('filter')}
                className="inline-flex h-9 max-w-[175px] flex-1 cursor-pointer items-center justify-between gap-2 rounded-full border-[1.5px] border-[#2c293e] bg-transparent px-3.5 text-[13.5px] font-semibold text-[#2c293e] transition-colors hover:bg-[#2c293e]/5"
              >
                <span className="truncate">{filterLabel}</span>
                <img alt="" className="h-2 w-2.5 shrink-0" src="/assets/096de325c0263238.svg" />
              </button>
              <button
                type="button"
                aria-label="Completion history"
                title="Completion history"
                onClick={() => setModal('history')}
                className="flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#2c293e] transition-transform hover:bg-[#383450] active:scale-95"
              >
                <img alt="" className="size-4" src="/assets/d654dce767fb6026.svg" />
              </button>
              <button
                type="button"
                onClick={() => setModal('add')}
                className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] border-[#2c293e] bg-[#ffb545] px-4 text-[13.5px] font-semibold text-[#2c293e] transition-all hover:-translate-y-0.5 hover:bg-[#ffc161]"
              >
                <span>+</span> Add task
              </button>
            </div>

            <div className="my-4 h-px bg-[#e3cfa9]" />

            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.1em]">
              <span className="text-[#84561b]">Open Tasks ({open.length})</span>
              <span className="text-[#6d5c45]">Due Date</span>
            </div>

            <div className="gradey-scroll mt-2.5 flex max-h-[360px] flex-1 flex-col gap-2 overflow-auto pr-0.5">
              {open.length === 0 && crossed.length === 0 && (
                <div className="flex flex-1 flex-col items-center justify-center rounded-xl border border-dashed border-[#dec89c] bg-[#fffdf7] px-4 py-10 text-center">
                  <p className="text-[14px] font-semibold text-[#2c293e]">No open tasks</p>
                  <p className="mt-1 text-[12.5px] text-[#7a6950]">Tap “+ Add task” to plan your next study item.</p>
                </div>
              )}
              {[...open, ...crossed].map((t) => (
                <div
                  key={t.id}
                  className={`anim-card-pop flex items-center gap-3 rounded-xl border border-[#e3cfa9] bg-[#fffdf7] px-3 py-2.5 ${
                    t.done ? 'opacity-55' : ''
                  }`}
                >
                  <Check
                    on={t.done}
                    label={`${t.done ? 'Reopen' : 'Complete'} ${t.title}`}
                    onChange={(v) => {
                      toggleTodo(t.id, v)
                      if (v && st.completedDisplay === 'history') toast('Task completed — moved to history')
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className={`truncate text-[13.5px] font-semibold text-[#2c293e] ${t.done ? 'line-through' : ''}`}>
                      {t.title}
                    </p>
                    <p className="text-[11px] font-bold text-[#84561b]">{subjectLabel(data.subjects, t.subjectId)}</p>
                  </div>
                  <p
                    className={`whitespace-nowrap text-[11.5px] font-semibold tabular-nums ${
                      !t.done && t.deadline < today() ? 'text-[#b8432e]' : 'text-[#6d5c45]'
                    }`}
                  >
                    {formatDate(t.deadline)}
                  </p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Row 4: Your subjects */}
        <section>
          <div className="flex items-end justify-between gap-3">
            <h2 className="text-[22px] font-bold tracking-[-0.02em] text-[#2c293e]">Your subjects</h2>
            <button
              type="button"
              onClick={() => onNavigate('manage')}
              className="cursor-pointer text-[13.5px] font-semibold text-[#77664f] transition-colors hover:text-[#2c293e]"
            >
              <span className="underline underline-offset-3">Manage subjects</span> →
            </button>
          </div>

          <div className="anim-stagger mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.subjects.length === 0 ? (
              <button
                type="button"
                onClick={() => onNavigate('manage')}
                className="gradey-card-hover flex h-[142px] cursor-pointer flex-col justify-center rounded-2xl border border-dashed border-[#d8be8f] bg-gradient-to-b from-white to-[#ffedc4] px-6 text-left"
              >
                <p className="text-[16.5px] font-bold text-[#2c293e]">No subjects yet</p>
                <p className="mt-1 text-[13px] text-[#77664f]">Add your courses in Manage subjects or via the Study Companion above.</p>
              </button>
            ) : (
              data.subjects.map((s, i) => {
                const tone = SUBJECT_GRADIENTS[i % SUBJECT_GRADIENTS.length]
                const g = subjectGrade(s)
                return (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => onNavigate('grades')}
                    className="gradey-card-hover flex h-[146px] cursor-pointer flex-col justify-between rounded-2xl border border-[#e6d3ad] p-5 text-left shadow-[0_8px_20px_-14px_rgba(44,41,62,0.18)]"
                    style={{ backgroundImage: `linear-gradient(to bottom, #ffffff, ${tone.to})` }}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <span className="block h-1 w-6 rounded-full" style={{ background: tone.accent }} />
                        <p className="mt-2.5 truncate text-[16.5px] font-bold text-[#2c293e]">{s.name}</p>
                        <p className="text-[12.5px] font-medium text-[#77664f]">{s.code || 'No course code'}</p>
                      </div>
                      <span className="shrink-0 text-[24px] font-bold tabular-nums text-[#2c293e]">
                        {g == null ? '—' : formatGrade(g, st.gradeSystem)}
                      </span>
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#efe3c8]">
                      <div
                        className="h-full rounded-full transition-[width] duration-700"
                        style={{ width: `${Math.min(100, g ?? 0)}%`, background: tone.accent }}
                      />
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </section>

        <footer className="pt-4 text-center text-[12px] font-medium text-[#8b775a]">Gradey® 2026</footer>
      </div>

      {modal === 'add' && (
        <AddTaskModal
          subjects={data.subjects}
          onClose={() => setModal(null)}
          onSave={(t) =>
            update((d) => {
              d.todos.push({ ...t, id: uid(), done: false })
              log(d, `Added task “${t.title}”`, 'todo')
            })
          }
        />
      )}
      {modal === 'filter' && <FilterModal subjects={data.subjects} onPick={setFilter} onClose={() => setModal(null)} />}
      {modal === 'history' && (
        <HistoryModal
          todos={data.todos}
          subjects={data.subjects}
          onClose={() => setModal(null)}
          onUndo={(id) => toggleTodo(id, false)}
        />
      )}
      {modal === 'suggest' && (
        <SuggestionsModal
          items={sugg}
          onClose={() => setModal(null)}
          onStart={(x) => {
            setModal(null)
            pomo.startQuestSession({
              id: x.id,
              title: x.cue === 'UPCOMING' || x.cue === 'DUE TODAY' ? x.headline : `${x.subject} — ${x.focus} Review`,
              subject: x.subject,
              minutes: x.minutes,
            })
          }}
        />
      )}
    </>
  )
}
