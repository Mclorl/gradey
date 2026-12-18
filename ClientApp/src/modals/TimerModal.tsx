import { useEffect, useState } from 'react'
import { Btn, Check, Dialog, Toggle } from '../components/ui'
import { PHASE_META, usePomodoro, type PomodoroPhase } from '../lib/PomodoroContext'
import { tr } from '../lib/i18n'

const DIAL_TICKS = Array.from({ length: 12 }, (_, i) => i * 30)

export default function TimerModal() {
  const p = usePomodoro()
  const [subDraft, setSubDraft] = useState('')

  useEffect(() => {
    if (!p.isOpen) return
    const onKey = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement
      if (el.closest('input:not([type="checkbox"]), textarea, select')) return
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
  const { targetRounds } = p
  const isInfinite = targetRounds === null
  const nextBreakPhase: 'short' | 'long' =
    (p.targetRounds !== null && p.currentRound >= p.targetRounds) || p.currentRound % 4 === 0 ? 'long' : 'short'

  // Round bars: show targetRounds bars (capped to 8 visually) or 4-round Long Break cycle bars when infinite
  const barCount = isInfinite ? 4 : Math.min(targetRounds, 8)
  const filledBars = isInfinite
    ? ((p.currentRound - 1) % 4) + (p.phase !== 'focus' || p.finished ? 1 : 0)
    : targetRounds <= 8
      ? p.currentRound - 1 + (p.phase !== 'focus' || p.finished ? 1 : 0)
      : Math.round(((p.currentRound - 1 + (p.phase !== 'focus' || p.finished ? 1 : 0)) / targetRounds) * 8)

  const statusText = p.finished
    ? p.phase === 'focus'
      ? p.claimed
        ? tr('+{exp} XP added', { exp: p.focusExpReward })
        : tr('Session complete')
      : tr('Break complete')
    : p.running
      ? p.phase === 'focus'
        ? tr('Focusing')
        : p.phase === 'short'
          ? tr('Short break')
          : tr('Long break')
      : p.left === p.totalSec
        ? tr('Ready')
        : tr('Paused')

  const roundText = isInfinite
    ? tr('Round {n} · ∞', { n: p.currentRound })
    : tr('Round {n} of {total}', { n: p.currentRound, total: targetRounds })

  const submitSubtask = () => {
    if (!subDraft.trim()) return
    p.addSubtask(subDraft)
    setSubDraft('')
  }

  return (
    <Dialog
      eyebrow={p.session.isQuest ? tr('DAILY QUEST · {subject}', { subject: p.session.subject.toUpperCase() }) : tr('POMODORO TIMER')}
      title={p.session.isQuest ? p.session.title : tr('Focus session')}
      onClose={p.closeModal}
      width={740}
      footer={
        <>
          <span className="small text-body-tertiary">
            {p.running
              ? tr('Closing keeps your timer running in the top bar.')
              : tr('{rounds} completed · {minutes}m focused · Shortcuts: Space, R', { rounds: p.roundsDone, minutes: p.focusedMinsTotal })}
          </span>
          <Btn v="ghost" size="sm" onClick={p.closeModal}>
            {p.running ? tr('Run in background') : tr('Close')}
          </Btn>
        </>
      }
    >
      <div className="row g-4">
        {/* LEFT: Quiet, focused timepiece stage */}
        <div className="col-md-7 d-flex flex-column align-items-center">
          <div className="w-100 d-flex align-items-center justify-content-between gap-2 small text-body-tertiary">
            <span>
              <strong className="fw-semibold text-body">{tr(meta.label)}</strong> ·{' '}
              {roundText}
            </span>
            <div
              className="d-flex gap-1"
              title={
                isInfinite ? tr('Infinite mode · Round {n} (Long Break every 4 rounds)', { n: p.currentRound }) : roundText
              }
            >
              {Array.from({ length: barCount }, (_, dot) => (
                <span key={dot} className="timer-round" style={{ background: dot < filledBars ? '#e8831c' : '#e8dac0' }} />
              ))}
            </div>
          </div>

          {!p.session.isQuest && (
            <input
              value={p.session.title}
              onChange={(e) => p.setTaskTitle(e.target.value)}
              placeholder={tr('What are you working on?')}
              aria-label={tr('Session task')}
              className="form-control mt-2"
            />
          )}

          {p.running && (
            <div className="alert alert-warning w-100 small mt-2 mb-0 py-2">
              {tr('Timer is active — refreshing or closing this tab will reset your progress.')}
            </div>
          )}

          {/* Crafted circular clock dial */}
          <div className="timer-dial my-3">
            <svg viewBox="0 0 224 224">
              <g opacity="0.22">
                {DIAL_TICKS.map((deg) => (
                  <line
                    key={deg}
                    x1="112"
                    y1="7"
                    x2="112"
                    y2="13"
                    stroke="#8a7554"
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
            <div className="timer-readout">
              <p className="timer-time">{p.finished ? '00:00' : `${mm}:${ss}`}</p>
              <p className="mt-2 fw-medium text-body-tertiary">{statusText}</p>
            </div>
          </div>

          {/* Primary transport row */}
          <div className="d-flex flex-wrap align-items-center justify-content-center gap-2">
            <Btn v="ghost" onClick={p.resetCurrent} title={tr('Reset timer (R)')}>
              {tr('Reset')}
            </Btn>
            <Btn v={p.running ? 'dark' : 'primary'} className="px-5" onClick={p.toggleRunning} title={tr('Start / Pause (Space)')}>
              {p.finished
                ? p.phase === 'focus'
                  ? tr('Start {phase}', { phase: tr(PHASE_META[nextBreakPhase].shortLabel) })
                  : tr('Next Round')
                : p.running
                  ? tr('Pause')
                  : p.left < p.totalSec
                    ? tr('Resume')
                    : tr('Start')}
            </Btn>
            <Btn v="ghost" onClick={p.skipPhase} title={p.phase === 'focus' ? tr('Skip to break') : tr('Skip break and go to next round')}>
              {tr('Skip →')}
            </Btn>
          </div>

          {/* Quiet inline time nudges + direct break controls */}
          <div className="d-flex flex-wrap align-items-center justify-content-center gap-1 mt-2">
            {[-5, -1, 1, 5].map((d) => (
              <button key={d} type="button" onClick={() => p.adjustMinutes(d)} className="btn btn-sm text-body-tertiary">
                {d > 0 ? `+${d}m` : `${d}m`}
              </button>
            ))}
          </div>

          {/* Direct Break switcher under Pomodoro (always available even mid-timer) */}
          <div className="d-flex flex-wrap align-items-center justify-content-center gap-1">
            {p.phase === 'focus' ? (
              <>
                <button type="button" onClick={() => p.takeBreakNow('short')} className="btn btn-sm text-success">
                  {tr('Short break ({n}m)', { n: p.durations.short })}
                </button>
                <span className="text-body-tertiary">·</span>
                <button type="button" onClick={() => p.takeBreakNow('long')} className="btn btn-sm timer-long-break">
                  {tr('Long break ({n}m)', { n: p.durations.long })}
                </button>
              </>
            ) : (
              <button type="button" onClick={() => p.switchPhase('focus', true)} className="btn btn-sm text-primary-emphasis">
                {tr('← Return to Pomodoro')}
              </button>
            )}
          </div>

          {/* Completion action row */}
          {p.finished && (
            <div className="alert alert-warning d-flex w-100 align-items-center justify-content-between gap-3 mt-3 py-2 anim-card-pop">
              {p.phase === 'focus' && !p.claimed ? (
                <>
                  <span className="fw-semibold">{tr('Focus block complete')}</span>
                  <Btn v="emerald" size="sm" onClick={p.claimReward}>
                    {tr('Claim +{exp} EXP', { exp: p.focusExpReward })}
                  </Btn>
                </>
              ) : p.phase === 'focus' ? (
                <>
                  <span className="fw-medium">{tr('Take a break?')}</span>
                  <Btn v="dark" size="sm" onClick={() => p.takeBreakNow(nextBreakPhase)}>
                    {tr('Start {phase}', { phase: tr(PHASE_META[nextBreakPhase].label) })}
                  </Btn>
                </>
              ) : (
                <>
                  <span className="fw-medium">{tr('Ready for the next round?')}</span>
                  <Btn size="sm" onClick={p.toggleRunning}>
                    {tr('Start Round {n}', { n: isInfinite || p.currentRound < targetRounds ? p.currentRound + 1 : 1 })}
                  </Btn>
                </>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: Clean hairline sidebar */}
        <div className="col-md-5 timer-sidebar d-flex flex-column gap-3 pt-4 pt-md-0 ps-md-4">
          {/* Focus Mode (separated from Breaks) */}
          <div>
            <p className="eyebrow mb-1">{tr('Focus')}</p>
            <Btn
              v={p.phase === 'focus' ? 'dark' : 'chip'}
              onClick={() => p.switchPhase('focus', false)}
              className="w-100 d-flex align-items-center justify-content-between text-start"
            >
              <div>
                <p>{tr(PHASE_META.focus.label)}</p>
                <p className="small fw-normal opacity-75">{tr(PHASE_META.focus.hint)}</p>
              </div>
              <span className={p.phase === 'focus' ? 'text-warning' : ''}>{String(p.durations.focus).padStart(2, '0')}:00</span>
            </Btn>
          </div>

          <div>
            <p className="eyebrow mb-1">{tr('Breaks')}</p>
            <div className="row g-2">
              {(['short', 'long'] as PomodoroPhase[]).map((id) => {
                const m = PHASE_META[id]
                const active = p.phase === id
                return (
                  <div key={id} className="col-6">
                    <Btn v={active ? 'dark' : 'chip'} onClick={() => p.switchPhase(id, false)} className="w-100 px-2 text-start">
                      <p>{tr(m.label)}</p>
                      <div className="d-flex align-items-baseline justify-content-between gap-1">
                        <span className="small fw-normal opacity-75">{id === 'short' ? tr('Quick') : tr('Recharge')}</span>
                        <span className={`small ${active ? 'text-warning' : ''}`}>{String(p.durations[id]).padStart(2, '0')}:00</span>
                      </div>
                    </Btn>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Preset Lengths */}
          <div>
            <div className="d-flex align-items-center justify-content-between">
              <p className="eyebrow">{tr('{phase} duration', { phase: tr(meta.label) })}</p>
              <span className="small fw-semibold text-body-secondary">
                {p.phase === 'focus' && p.totalSec < 60 ? `${p.totalSec}s` : tr('{n} min', { n: p.durations[p.phase] })}
              </span>
            </div>
            <div className="d-flex flex-wrap gap-1 mt-2">
              {meta.presets.map((m) => {
                const active = p.durations[p.phase] === m && (p.phase !== 'focus' || p.totalSec >= 60)
                return (
                  <Btn key={m} v={active ? 'dark' : 'ghost'} size="sm" className="px-2" onClick={() => p.applyPreset(m)}>
                    {m}m
                  </Btn>
                )
              })}
              {p.phase === 'focus' && (
                <Btn
                  v={p.totalSec === 15 ? 'dark' : 'chip'}
                  size="sm"
                  className="px-2"
                  onClick={() => p.applyDemo(15)}
                  title={tr('Quick 15-second demo timer for testing completion, sound, and XP')}
                >
                  {tr('Demo (15s)')}
                </Btn>
              )}
            </div>
            {p.phase === 'focus' && (
              <p className="mt-1 small text-body-tertiary">
                {tr('Reward for this focus length:')} <span className="fw-semibold text-body-secondary">+{p.focusExpReward} XP</span>
              </p>
            )}
          </div>

          {/* Rounds editor + Infinite toggle */}
          <div>
            <div className="d-flex align-items-center justify-content-between gap-2">
              <p className="eyebrow">{tr('Rounds')}</p>
              <span className="small text-body-tertiary">
                {isInfinite ? tr('Long break every 4') : targetRounds <= 4 ? tr('Long break on round {n}', { n: targetRounds }) : tr('Long break every 4 & final')}
              </span>
            </div>
            <div className="d-flex align-items-center gap-2 mt-2">
              <div className={`input-group input-group-sm timer-rounds ${isInfinite ? 'opacity-50' : ''}`}>
                <button
                  type="button"
                  aria-label={tr('Decrease rounds')}
                  onClick={() => p.setTargetRounds(Math.max(1, (p.targetRounds ?? 4) - 1))}
                  className="btn btn-light"
                >
                  −
                </button>
                <input
                  type="text"
                  inputMode="numeric"
                  aria-label={tr('Number of rounds')}
                  value={p.targetRounds ?? 4}
                  onChange={(e) => {
                    const digits = e.target.value.replace(/[^0-9]/g, '')
                    if (!digits) return
                    const v = Number(digits)
                    if (Number.isFinite(v) && v >= 1) p.setTargetRounds(v)
                  }}
                  className="form-control px-1 text-center fw-bold"
                />
                <button
                  type="button"
                  aria-label={tr('Increase rounds')}
                  onClick={() => p.setTargetRounds(Math.min(20, (p.targetRounds ?? 4) + 1))}
                  className="btn btn-light"
                >
                  +
                </button>
              </div>
              <Btn
                v={isInfinite ? 'dark' : 'ghost'}
                size="sm"
                aria-pressed={isInfinite}
                className="flex-grow-1"
                onClick={() => p.setTargetRounds(isInfinite ? 4 : null)}
              >
                {tr('∞ Infinite')}
              </Btn>
            </div>
          </div>

          <hr className="my-0" />

          {/* Clean Options */}
          <div className="vstack gap-2">
            <div className="d-flex align-items-center justify-content-between gap-2">
              <span className="fw-medium">{tr('Auto-start breaks')}</span>
              <Toggle label={tr('Auto-start breaks')} on={p.autoBreaks} onChange={p.setAutoBreaks} />
            </div>
            <div className="d-flex align-items-center justify-content-between gap-2">
              <span className="fw-medium">{tr('Auto-start focus')}</span>
              <Toggle label={tr('Auto-start focus')} on={p.autoFocus} onChange={p.setAutoFocus} />
            </div>
            <div className="d-flex align-items-center justify-content-between gap-2">
              <div className="d-flex align-items-center gap-2">
                <span className="fw-medium">{tr('Sound chime')}</span>
                <button type="button" onClick={p.testChime} className="btn btn-link btn-sm p-0">
                  {tr('Test')}
                </button>
              </div>
              <Toggle label={tr('Sound chime')} on={p.soundOn} onChange={p.setSoundOn} />
            </div>
            {p.running && (
              <p className="small text-primary-emphasis">{tr('Leaving or refreshing now will reset this active timer.')}</p>
            )}
          </div>

          <hr className="my-0" />

          {/* Minimal Session Goals */}
          <div>
            <p className="eyebrow">{tr('Session checklist')}</p>
            <div className="d-flex gap-2 mt-2">
              <input
                value={subDraft}
                onChange={(e) => setSubDraft(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), submitSubtask())}
                placeholder={tr('Add a quick goal…')}
                className="form-control form-control-sm"
              />
              <Btn v="chip" size="sm" onClick={submitSubtask} disabled={!subDraft.trim()}>
                {tr('Add')}
              </Btn>
            </div>
            {p.subtasks.length > 0 && (
              <ul className="list-unstyled vstack gap-2 mt-2 overflow-auto" style={{ maxHeight: 104 }}>
                {p.subtasks.map((st) => (
                  <li key={st.id} className="d-flex align-items-center gap-2 small">
                    <Check on={st.done} label={st.text} onChange={(v) => p.toggleSubtask(st.id, v)} />
                    <span className={`flex-grow-1 text-truncate ${st.done ? 'text-decoration-line-through opacity-50' : ''}`}>
                      {st.text}
                    </span>
                    <button type="button" aria-label={tr('Remove goal')} onClick={() => p.removeSubtask(st.id)} className="btn-close" />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </Dialog>
  )
}
