import { useEffect, useState } from 'react'
import { Btn, Check, Dialog, Toggle } from '../components/ui'
import { PHASE_META, usePomodoro, type PomodoroPhase } from '../lib/PomodoroContext'

const DIAL_TICKS = Array.from({ length: 12 }, (_, i) => i * 30)

export default function TimerModal() {
  const p = usePomodoro()
  const [subDraft, setSubDraft] = useState('')

  useEffect(() => {
    if (!p.isOpen) return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select')) return
      if (e.code === 'Space') {
        e.preventDefault()
        p.toggleRunning()
      } else if (e.key.toLowerCase() === 'r') {
        e.preventDefault()
        p.resetCurrent()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [p])

  if (!p.isOpen) return null

  const meta = PHASE_META[p.phase]
  const mm = String(Math.floor(p.left / 60)).padStart(2, '0')
  const ss = String(p.left % 60).padStart(2, '0')
  const pct = p.totalSec > 0 ? Math.min(1, Math.max(0, 1 - p.left / p.totalSec)) : 0
  const R = 92
  const C = 2 * Math.PI * R
  const isInfinite = p.targetRounds === null
  const nextBreakPhase: 'short' | 'long' =
    (p.targetRounds !== null && p.currentRound >= p.targetRounds) || p.currentRound % 4 === 0 ? 'long' : 'short'

  // Round bars: show targetRounds bars (capped to 8 visually) or 4-round Long Break cycle bars when infinite
  const barCount = isInfinite ? 4 : Math.min(p.targetRounds, 8)
  const filledBars = isInfinite
    ? ((p.currentRound - 1) % 4) + (p.phase !== 'focus' || p.finished ? 1 : 0)
    : p.targetRounds <= 8
      ? p.currentRound - 1 + (p.phase !== 'focus' || p.finished ? 1 : 0)
      : Math.round(((p.currentRound - 1 + (p.phase !== 'focus' || p.finished ? 1 : 0)) / p.targetRounds) * 8)

  const statusText = p.finished
    ? p.phase === 'focus'
      ? p.claimed
        ? `+${p.focusExpReward} XP added`
        : 'Session complete'
      : 'Break complete'
    : p.running
      ? p.phase === 'focus'
        ? 'Focusing'
        : p.phase === 'short'
          ? 'Short break'
          : 'Long break'
      : p.left === p.totalSec
        ? 'Ready'
        : 'Paused'

  const submitSubtask = () => {
    if (!subDraft.trim()) return
    p.addSubtask(subDraft)
    setSubDraft('')
  }

  return (
    <Dialog
      eyebrow={p.session.isQuest ? `DAILY QUEST · ${p.session.subject.toUpperCase()}` : 'POMODORO TIMER'}
      title={p.session.isQuest ? p.session.title : 'Focus session'}
      onClose={p.closeModal}
      width={740}
    >
      <div className="grid items-start gap-7 md:grid-cols-[minmax(0,1.12fr)_minmax(0,0.88fr)]">
        {/* LEFT: Quiet, focused timepiece stage */}
        <div className="flex flex-col items-center">
          <div className="flex w-full items-center justify-between gap-2 text-[12.5px] font-medium text-[#7c6a50]">
            <span>
              <strong className="font-semibold text-[#2c293e]">{meta.label}</strong> ·{' '}
              {isInfinite ? `Round ${p.currentRound} · ∞` : `Round ${p.currentRound} of ${p.targetRounds}`}
            </span>
            <div
              className="flex items-center gap-1"
              title={
                isInfinite
                  ? `Infinite mode · Round ${p.currentRound} (Long Break every 4 rounds)`
                  : `Round ${p.currentRound} of ${p.targetRounds}`
              }
            >
              {Array.from({ length: barCount }, (_, dot) => (
                <span
                  key={dot}
                  className="h-1.5 w-3.5 rounded-full transition-colors duration-300"
                  style={{
                    background: dot < filledBars ? '#e8831c' : '#e8dac0',
                  }}
                />
              ))}
            </div>
          </div>

          {!p.session.isQuest && (
            <input
              value={p.session.title}
              onChange={(e) => p.setTaskTitle(e.target.value)}
              placeholder="What are you working on?"
              aria-label="Session task"
              className="mt-3 w-full rounded-xl border border-[#e3cfa9] bg-white px-3.5 py-2 text-[13.5px] font-medium text-[#2c293e] outline-none transition-all placeholder:text-[#9c8a70] focus:border-[#c88d32] focus:ring-3 focus:ring-[#ffb545]/25"
            />
          )}

          {p.running && (
            <div className="mt-3 w-full rounded-xl border border-[#e7c98f] bg-[#fff8e3] px-3.5 py-2.5 text-[12.5px] font-medium text-[#7a5520]">
              Timer is active — refreshing or closing this tab will reset your progress.
            </div>
          )}

          {/* Crafted circular clock dial */}
          <div className="relative my-5 size-[224px]">
            <svg viewBox="0 0 224 224" className="size-full">
              <g className="text-[#8a7554]" opacity="0.22">
                {DIAL_TICKS.map((deg) => (
                  <line
                    key={deg}
                    x1="112"
                    y1="7"
                    x2="112"
                    y2="13"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    transform={`rotate(${deg} 112 112)`}
                  />
                ))}
              </g>
              <g transform="rotate(-90 112 112)">
                <circle cx="112" cy="112" r={R} fill="none" stroke="#efe3c8" strokeWidth="9" />
                <circle
                  cx="112"
                  cy="112"
                  r={R}
                  fill="none"
                  stroke={p.finished ? '#2c734e' : meta.ring}
                  strokeWidth="9"
                  strokeLinecap="round"
                  strokeDasharray={C}
                  strokeDashoffset={C * (1 - pct)}
                  style={{ transition: 'stroke-dashoffset 0.3s linear, stroke 0.25s ease' }}
                />
              </g>
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <p className="text-[46px] font-bold leading-none tracking-[-0.03em] tabular-nums text-[#2c293e]">
                {p.finished ? '00:00' : `${mm}:${ss}`}
              </p>
              <p className="mt-2 text-[13px] font-medium text-[#7c6a50]">{statusText}</p>
            </div>
          </div>

          {/* Primary transport row */}
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <Btn v="ghost" className="!px-3.5 !text-[13.5px]" onClick={p.resetCurrent} title="Reset timer (R)">
              Reset
            </Btn>
            <Btn
              v={p.running ? 'dark' : 'primary'}
              className="min-w-[124px]"
              onClick={p.toggleRunning}
              title="Start / Pause (Space)"
            >
              {p.finished
                ? p.phase === 'focus'
                  ? `Start ${PHASE_META[nextBreakPhase].shortLabel}`
                  : 'Next Round'
                : p.running
                  ? 'Pause'
                  : p.left < p.totalSec
                    ? 'Resume'
                    : 'Start'}
            </Btn>
            <Btn
              v="ghost"
              className="!px-3.5 !text-[13.5px]"
              onClick={p.skipPhase}
              title={p.phase === 'focus' ? 'Skip to break' : 'Skip break and go to next round'}
            >
              Skip →
            </Btn>
          </div>

          {/* Quiet inline time nudges + direct break controls */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-1">
            {[-5, -1, 1, 5].map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => p.adjustMinutes(d)}
                className="cursor-pointer rounded-lg px-2.5 py-1 text-[12px] font-semibold tabular-nums text-[#7c6a50] transition-colors hover:bg-[#f5ead2] hover:text-[#2c293e]"
              >
                {d > 0 ? `+${d}m` : `${d}m`}
              </button>
            ))}
          </div>

          {/* Direct Break switcher under Pomodoro (always available even mid-timer) */}
          <div className="mt-2.5 flex flex-wrap items-center justify-center gap-2 text-[12.5px]">
            {p.phase === 'focus' ? (
              <>
                <button
                  type="button"
                  onClick={() => p.takeBreakNow('short')}
                  className="cursor-pointer rounded-lg px-2.5 py-1 font-semibold text-[#2c734e] transition-colors hover:bg-[#eaf6e9]"
                >
                  Short break ({p.durations.short}m)
                </button>
                <span className="text-[#d8c49e]">·</span>
                <button
                  type="button"
                  onClick={() => p.takeBreakNow('long')}
                  className="cursor-pointer rounded-lg px-2.5 py-1 font-semibold text-[#4a4382] transition-colors hover:bg-[#efeafd]"
                >
                  Long break ({p.durations.long}m)
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={() => p.switchPhase('focus', true)}
                className="cursor-pointer rounded-lg px-3 py-1 font-semibold text-[#b85a14] transition-colors hover:bg-[#fff2d6]"
              >
                ← Return to Pomodoro
              </button>
            )}
          </div>

          {/* Completion action row */}
          {p.finished && (
            <div className="anim-card-pop mt-4 flex w-full items-center justify-between gap-3 rounded-xl border border-[#e3cfa9] bg-[#fff5d8] px-4 py-2.5">
              {p.phase === 'focus' && !p.claimed ? (
                <>
                  <span className="text-[13px] font-semibold text-[#2c293e]">Focus block complete</span>
                  <Btn v="emerald" className="!py-1.5 !text-[12.5px]" onClick={p.claimReward}>
                    Claim +{p.focusExpReward} XP
                  </Btn>
                </>
              ) : p.phase === 'focus' ? (
                <>
                  <span className="text-[13px] font-medium text-[#5e4d37]">Take a break?</span>
                  <Btn v="dark" className="!py-1.5 !text-[12.5px]" onClick={() => p.takeBreakNow(nextBreakPhase)}>
                    Start {PHASE_META[nextBreakPhase].label}
                  </Btn>
                </>
              ) : (
                <>
                  <span className="text-[13px] font-medium text-[#5e4d37]">Ready for the next round?</span>
                  <Btn v="primary" className="!py-1.5 !text-[12.5px]" onClick={p.toggleRunning}>
                    Start Round {isInfinite || p.currentRound < p.targetRounds ? p.currentRound + 1 : 1}
                  </Btn>
                </>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: Clean hairline sidebar */}
        <div className="flex flex-col gap-4 border-t border-[#e6d3ad] pt-5 md:border-l md:border-t-0 md:pl-6 md:pt-0">
          {/* Focus Mode (separated from Breaks) */}
          <div className="flex flex-col gap-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6a35]">Focus</p>
              <button
                type="button"
                onClick={() => p.switchPhase('focus', false)}
                className={`mt-1.5 flex w-full cursor-pointer items-center justify-between rounded-xl px-3.5 py-2.5 text-left transition-all duration-150 active:scale-[0.98] ${
                  p.phase === 'focus'
                    ? 'bg-[#2c293e] text-[#fffbf2]'
                    : 'bg-[#f7eedb]/75 text-[#2c293e] hover:bg-[#f2e4c6]'
                }`}
              >
                <div>
                  <p className="text-[13.5px] font-semibold leading-tight">{PHASE_META.focus.label}</p>
                  <p className={`text-[11.5px] ${p.phase === 'focus' ? 'text-[#d9cbb0]' : 'text-[#7c6a50]'}`}>
                    {PHASE_META.focus.hint}
                  </p>
                </div>
                <span
                  className={`text-[13px] font-semibold tabular-nums ${
                    p.phase === 'focus' ? 'text-[#ffd470]' : 'text-[#6b563c]'
                  }`}
                >
                  {String(p.durations.focus).padStart(2, '0')}:00
                </span>
              </button>
            </div>

            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6a35]">Breaks</p>
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                {(['short', 'long'] as PomodoroPhase[]).map((id) => {
                  const m = PHASE_META[id]
                  const active = p.phase === id
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => p.switchPhase(id, false)}
                      className={`flex cursor-pointer flex-col justify-between rounded-xl px-3 py-2.5 text-left transition-all duration-150 active:scale-[0.98] ${
                        active
                          ? 'bg-[#2c293e] text-[#fffbf2]'
                          : 'bg-[#f7eedb]/75 text-[#2c293e] hover:bg-[#f2e4c6]'
                      }`}
                    >
                      <p className="text-[13px] font-semibold leading-tight">{m.label}</p>
                      <div className="mt-1 flex items-baseline justify-between gap-1">
                        <span className={`text-[11px] ${active ? 'text-[#d9cbb0]' : 'text-[#7c6a50]'}`}>
                          {id === 'short' ? 'Quick' : 'Recharge'}
                        </span>
                        <span
                          className={`text-[12.5px] font-semibold tabular-nums ${
                            active ? 'text-[#ffd470]' : 'text-[#6b563c]'
                          }`}
                        >
                          {String(p.durations[id]).padStart(2, '0')}:00
                        </span>
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Preset Lengths */}
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6a35]">{meta.label} duration</p>
              <span className="text-[12px] font-semibold tabular-nums text-[#6b563c]">
                {p.phase === 'focus' && p.totalSec < 60 ? `${p.totalSec}s` : `${p.durations[p.phase]} min`}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {meta.presets.map((m) => {
                const active = p.durations[p.phase] === m && (p.phase !== 'focus' || p.totalSec >= 60)
                return (
                  <button
                    key={m}
                    type="button"
                    onClick={() => p.applyPreset(m)}
                    className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[12.5px] font-semibold tabular-nums transition-colors ${
                      active
                        ? 'border-[#2c293e] bg-[#2c293e] text-[#fffbf2]'
                        : 'border-[#e0cca5] bg-white text-[#5e4d37] hover:bg-[#f7eedb]'
                    }`}
                  >
                    {m}m
                  </button>
                )
              })}
              {p.phase === 'focus' && (
                <button
                  type="button"
                  onClick={() => p.applyDemo(15)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[12.5px] font-semibold transition-colors ${
                    p.totalSec === 15
                      ? 'border-[#2c293e] bg-[#2c293e] text-[#fffbf2]'
                      : 'border-[#d8b77a] bg-[#fff8e7] text-[#8a5a10] hover:bg-[#f7eedb]'
                  }`}
                  title="Quick 15-second demo timer for testing completion, sound, and XP"
                >
                  Demo (15s)
                </button>
              )}
            </div>
            {p.phase === 'focus' && (
              <p className="mt-1.5 text-[11px] text-[#7c6a50]">
                Reward for this focus length: <span className="font-semibold text-[#6b563c]">+{p.focusExpReward} XP</span>
              </p>
            )}
          </div>

          {/* Rounds editor + Infinite toggle */}
          <div>
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6a35]">Rounds</p>
              <span className="text-[11.5px] text-[#7c6a50]">
                {isInfinite ? 'Long break every 4' : p.targetRounds <= 4 ? `Long break on round ${p.targetRounds}` : 'Long break every 4 & final'}
              </span>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <div className={`flex items-center rounded-lg border border-[#e0cca5] bg-white ${isInfinite ? 'opacity-50' : ''}`}>
                <button
                  type="button"
                  aria-label="Decrease rounds"
                  onClick={() => p.setTargetRounds(Math.max(1, (p.targetRounds ?? 4) - 1))}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center text-[15px] font-semibold text-[#5e4d37] hover:bg-[#f7eedb]"
                >
                  −
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label="Number of rounds"
                  value={p.targetRounds ?? 4}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^0-9]/g, '')
                    if (!digits) return
                    const v = Number(digits)
                    if (Number.isFinite(v) && v >= 1) p.setTargetRounds(v)
                  }}
                  className="h-8 w-10 bg-transparent text-center text-[13px] font-bold tabular-nums text-[#2c293e] outline-none"
                />
                <button
                  type="button"
                  aria-label="Increase rounds"
                  onClick={() => p.setTargetRounds(Math.min(20, (p.targetRounds ?? 4) + 1))}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center text-[15px] font-semibold text-[#5e4d37] hover:bg-[#f7eedb]"
                >
                  +
                </button>
              </div>
              <button
                type="button"
                aria-pressed={isInfinite}
                onClick={() => p.setTargetRounds(isInfinite ? 4 : null)}
                className={`h-8 flex-1 cursor-pointer rounded-lg border px-3 text-[12.5px] font-semibold transition-colors ${
                  isInfinite
                    ? 'border-[#2c293e] bg-[#2c293e] text-[#ffd470]'
                    : 'border-[#e0cca5] bg-white text-[#5e4d37] hover:bg-[#f7eedb]'
                }`}
              >
                ∞ Infinite
              </button>
            </div>
          </div>

          <div className="h-px bg-[#ead8b4]" />

          {/* Clean Options */}
          <div className="flex flex-col gap-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#2c293e]">Auto-start breaks</span>
              <Toggle label="Auto-start breaks" on={p.autoBreaks} onChange={p.setAutoBreaks} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-medium text-[#2c293e]">Auto-start focus</span>
              <Toggle label="Auto-start focus" on={p.autoFocus} onChange={p.setAutoFocus} />
            </div>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[13px] font-medium text-[#2c293e]">Sound chime</span>
                <button
                  type="button"
                  onClick={p.testChime}
                  className="cursor-pointer text-[11.5px] font-semibold text-[#84561b] underline underline-offset-2 hover:text-[#2c293e]"
                >
                  Test
                </button>
              </div>
              <Toggle label="Sound chime" on={p.soundOn} onChange={p.setSoundOn} />
            </div>
            {p.running && (
              <p className="text-[11px] leading-snug text-[#9a5a12]">
                Leaving or refreshing now will reset this active timer.
              </p>
            )}
          </div>

          <div className="h-px bg-[#ead8b4]" />

          {/* Minimal Session Goals */}
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#8a6a35]">Session checklist</p>
            <div className="mt-2 flex gap-1.5">
              <input
                value={subDraft}
                onChange={(e) => setSubDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), submitSubtask())}
                placeholder="Add a quick goal…"
                className="h-9 flex-1 rounded-lg border border-[#dcc69d] bg-white px-3 text-[12.5px] text-[#2c293e] outline-none placeholder:text-[#9c8a70] focus:border-[#c88d32]"
              />
              <Btn v="chip" className="!h-9 !px-3 !text-[12.5px]" onClick={submitSubtask} disabled={!subDraft.trim()}>
                Add
              </Btn>
            </div>
            {p.subtasks.length > 0 && (
              <ul className="mt-2 flex max-h-[96px] flex-col gap-1.5 overflow-auto">
                {p.subtasks.map((st) => (
                  <li key={st.id} className="flex items-center gap-2 py-0.5 text-[12.5px]">
                    <Check on={st.done} label={st.text} onChange={(v) => p.toggleSubtask(st.id, v)} />
                    <span className={`min-w-0 flex-1 truncate text-[#2c293e] ${st.done ? 'line-through opacity-50' : ''}`}>
                      {st.text}
                    </span>
                    <button
                      type="button"
                      aria-label="Remove goal"
                      onClick={() => p.removeSubtask(st.id)}
                      className="cursor-pointer px-1 text-[#8a7960] hover:text-[#b8432e]"
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>

      {/* Quiet bottom status bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#e6d3ad] pt-3.5 text-[12px] text-[#7c6a50]">
        <span className="tabular-nums">
          {p.running
            ? 'Closing keeps your timer running in the top bar.'
            : `${p.roundsDone} completed · ${p.focusedMinsTotal}m focused · Shortcuts: Space, R`}
        </span>
        <Btn v="ghost" className="!py-1.5 !text-[13px]" onClick={p.closeModal}>
          {p.running ? 'Run in background' : 'Close'}
        </Btn>
      </div>
    </Dialog>
  )
}
