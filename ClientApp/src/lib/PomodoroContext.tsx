import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { grantExp, log, useApp } from './AppContext'
import { today } from './db'

export type PomodoroPhase = 'focus' | 'short' | 'long'

export interface PomodoroSubtask {
  id: string
  text: string
  done: boolean
}

export interface PomodoroSessionMeta {
  id: string
  title: string
  subject: string
  isQuest: boolean
  questId?: string
}

export const PHASE_META: Record<
  PomodoroPhase,
  {
    label: string
    shortLabel: string
    hint: string
    ring: string
    presets: number[]
  }
> = {
  focus: {
    label: 'Pomodoro',
    shortLabel: 'Focus',
    hint: 'Deep focus',
    ring: '#e8831c',
    presets: [15, 25, 45, 50],
  },
  short: {
    label: 'Short Break',
    shortLabel: 'Break',
    hint: 'Quick breather',
    ring: '#2c734e',
    presets: [3, 5, 10],
  },
  long: {
    label: 'Long Break',
    shortLabel: 'Long',
    hint: 'Full recharge',
    ring: '#4a4382',
    presets: [15, 20, 30],
  },
}

export function playPomodoroChime(phase: PomodoroPhase) {
  try {
    const ctx = new AudioContext()
    const notes = phase === 'focus' ? [523.25, 659.25, 783.99] : [440, 587.33]
    notes.forEach((freq, i) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = freq
      o.connect(g)
      g.connect(ctx.destination)
      const t0 = ctx.currentTime + i * 0.14
      g.gain.setValueAtTime(0.001, t0)
      g.gain.exponentialRampToValueAtTime(0.12, t0 + 0.03)
      g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.55)
      o.start(t0)
      o.stop(t0 + 0.58)
    })
    window.setTimeout(() => ctx.close().catch(() => undefined), 1300)
  } catch {
    /* Web Audio unavailable */
  }
}

function breakPhaseForRound(round: number, targetRounds: number | null): PomodoroPhase {
  if (targetRounds !== null && round >= targetRounds) return 'long'
  return round % 4 === 0 ? 'long' : 'short'
}

interface PomodoroCtx {
  isOpen: boolean
  hasActiveSession: boolean
  phase: PomodoroPhase
  durations: Record<PomodoroPhase, number>
  totalSec: number
  left: number
  running: boolean
  finished: boolean
  claimed: boolean
  currentRound: number
  targetRounds: number | null // null = infinite
  roundsDone: number
  focusedMinsTotal: number
  soundOn: boolean
  autoBreaks: boolean
  autoFocus: boolean
  session: PomodoroSessionMeta
  subtasks: PomodoroSubtask[]
  openStandalone: () => void
  startQuestSession: (q: { id: string; title: string; subject: string; minutes: number }) => void
  closeModal: () => void
  switchPhase: (next: PomodoroPhase, autoRun: boolean, overrideMinutes?: number) => void
  takeBreakNow: (kind?: 'short' | 'long') => void
  toggleRunning: () => void
  resetCurrent: () => void
  skipPhase: () => void
  adjustMinutes: (deltaMin: number) => void
  applyPreset: (mins: number) => void
  setTargetRounds: (rounds: number | null) => void
  setTaskTitle: (title: string) => void
  setSoundOn: (v: boolean) => void
  setAutoBreaks: (v: boolean) => void
  setAutoFocus: (v: boolean) => void
  addSubtask: (text: string) => void
  toggleSubtask: (id: string, done: boolean) => void
  removeSubtask: (id: string) => void
  claimReward: () => void
  testChime: () => void
}

const DEFAULT_SESSION: PomodoroSessionMeta = {
  id: 'standalone',
  title: 'Focused Study Session',
  subject: 'Pomodoro Timer',
  isQuest: false,
}

const PomodoroContext = createContext<PomodoroCtx | null>(null)

export function usePomodoro() {
  const c = useContext(PomodoroContext)
  if (!c) throw new Error('usePomodoro outside PomodoroProvider')
  return c
}

export function PomodoroProvider({ children }: { children: ReactNode }) {
  const { account, data, update, toast } = useApp()
  const st = data?.settings

  const [isOpen, setIsOpen] = useState(false)
  const [phase, setPhase] = useState<PomodoroPhase>('focus')
  const [durations, setDurations] = useState<Record<PomodoroPhase, number>>({
    focus: st?.focusMinutes ?? 25,
    short: st?.shortBreak ?? 5,
    long: st?.longBreak ?? 15,
  })
  const [totalSec, setTotalSec] = useState(() => (st?.focusMinutes ?? 25) * 60)
  const [left, setLeft] = useState(() => (st?.focusMinutes ?? 25) * 60)
  const [running, setRunning] = useState(false)
  const [finished, setFinished] = useState(false)
  const [claimed, setClaimed] = useState(false)
  const [currentRound, setCurrentRound] = useState(1)
  const [targetRounds, setTargetRoundsState] = useState<number | null>(4)
  const [roundsDone, setRoundsDone] = useState(0)
  const [focusedMinsTotal, setFocusedMinsTotal] = useState(0)
  const [soundOn, setSoundOn] = useState(st?.timerSound ?? true)
  const [autoBreaks, setAutoBreaks] = useState(st?.autoStartBreaks ?? false)
  const [autoFocus, setAutoFocus] = useState(false)
  const [session, setSession] = useState<PomodoroSessionMeta>(DEFAULT_SESSION)
  const [subtasks, setSubtasks] = useState<PomodoroSubtask[]>([])

  const endAt = useRef(Date.now() + 25 * 60 * 1000)
  const doneRef = useRef(false)
  const baseTitleRef = useRef<string | null>(null)
  const phaseRef = useRef(phase)
  phaseRef.current = phase
  const durationsRef = useRef(durations)
  durationsRef.current = durations
  const currentRoundRef = useRef(currentRound)
  currentRoundRef.current = currentRound
  const targetRoundsRef = useRef(targetRounds)
  targetRoundsRef.current = targetRounds
  const roundsDoneRef = useRef(roundsDone)
  roundsDoneRef.current = roundsDone
  const sessionRef = useRef(session)
  sessionRef.current = session
  const claimedRef = useRef(claimed)
  claimedRef.current = claimed
  const totalSecRef = useRef(totalSec)
  totalSecRef.current = totalSec
  const settingsRef = useRef(st)
  settingsRef.current = st

  // Keep default durations synced from Settings when timer is completely idle
  const isIdle = !running && !finished && left === totalSec && phase === 'focus' && !session.isQuest && currentRound === 1
  useEffect(() => {
    if (!st || !isIdle) return
    const nextFocus = Math.max(1, st.focusMinutes)
    const nextShort = Math.max(1, st.shortBreak)
    const nextLong = Math.max(1, st.longBreak)
    setDurations({ focus: nextFocus, short: nextShort, long: nextLong })
    setTotalSec(nextFocus * 60)
    setLeft(nextFocus * 60)
    setSoundOn(st.timerSound)
    setAutoBreaks(st.autoStartBreaks)
  }, [st?.focusMinutes, st?.shortBreak, st?.longBreak, st?.timerSound, st?.autoStartBreaks, isIdle, st])

  // Stop and reset timer cleanly on sign out
  useEffect(() => {
    if (account) return
    setIsOpen(false)
    setRunning(false)
    setFinished(false)
    setClaimed(false)
    setPhase('focus')
    setCurrentRound(1)
    setRoundsDone(0)
    setFocusedMinsTotal(0)
    setSession(DEFAULT_SESSION)
    setSubtasks([])
    setTotalSec(25 * 60)
    setLeft(25 * 60)
    doneRef.current = false
  }, [account])

  const awardSessionExp = useCallback(
    (focusedMinutes: number) => {
      const curSession = sessionRef.current
      const curSettings = settingsRef.current
      if (!curSettings) return
      const expGain = curSettings.questExp
      update((d) => {
        if (curSession.isQuest && curSession.questId) {
          if (d.questsDone.date !== today()) d.questsDone = { date: today(), ids: [] }
          if (!d.questsDone.ids.includes(curSession.questId)) d.questsDone.ids.push(curSession.questId)
          grantExp(d, d.settings.questExp, `Daily Quest: ${curSession.title}`)
          log(d, `Finished Daily Quest “${curSession.title}” (${focusedMinutes}m, +${d.settings.questExp} EXP)`, 'quest')
        } else {
          const cleanTitle = curSession.title.trim() || 'Focused Study Session'
          grantExp(d, d.settings.questExp, `Pomodoro: ${cleanTitle}`)
          log(d, `Completed Pomodoro “${cleanTitle}” (${focusedMinutes}m, +${d.settings.questExp} EXP)`, 'quest')
        }
      })
      toast(
        curSession.isQuest
          ? `Daily Quest complete! +${expGain} EXP earned`
          : `Pomodoro complete! +${expGain} EXP earned`,
      )
      if (
        curSettings.desktopNotifications &&
        curSettings.notifyQuests &&
        typeof window !== 'undefined' &&
        'Notification' in window &&
        Notification.permission === 'granted'
      ) {
        new Notification(curSession.isQuest ? 'Daily Quest complete' : 'Pomodoro complete', {
          body: `${curSession.title} · +${expGain} EXP`,
        })
      }
    },
    [toast, update],
  )

  const switchPhase = useCallback((next: PomodoroPhase, autoRun: boolean, overrideMinutes?: number) => {
    const mins = Math.max(1, overrideMinutes ?? durationsRef.current[next])
    const secs = mins * 60
    doneRef.current = false
    setPhase(next)
    setTotalSec(secs)
    setLeft(secs)
    setFinished(false)
    if (!sessionRef.current.isQuest && next === 'focus') setClaimed(false)
    setRunning(autoRun)
    endAt.current = Date.now() + secs * 1000
  }, [])

  // Advance cleanly from a Break (short or long) to the next Pomodoro round
  const advanceAfterBreak = useCallback(
    (autoRun: boolean) => {
      const target = targetRoundsRef.current
      const cur = currentRoundRef.current
      if (target !== null && cur >= target) {
        setCurrentRound(1)
        switchPhase('focus', autoRun)
        toast(`Completed all ${target} round${target === 1 ? '' : 's'}! Ready for Round 1.`)
      } else {
        setCurrentRound(cur + 1)
        switchPhase('focus', autoRun)
      }
    },
    [switchPhase, toast],
  )

  // Background countdown tick — runs seamlessly across ALL pages even when modal is closed
  useEffect(() => {
    if (!running || finished) return
    endAt.current = Date.now() + left * 1000
    const t = window.setInterval(() => {
      const l = Math.max(0, Math.round((endAt.current - Date.now()) / 1000))
      setLeft(l)
      if (l === 0 && !doneRef.current) {
        doneRef.current = true
        window.clearInterval(t)
        setRunning(false)
        setFinished(true)
        const curPhase = phaseRef.current
        if (soundOn) playPomodoroChime(curPhase)

        if (curPhase === 'focus') {
          setRoundsDone(roundsDoneRef.current + 1)
          const completedMins = Math.max(1, Math.round(totalSecRef.current / 60))
          setFocusedMinsTotal((m) => m + completedMins)

          const autoCheck = settingsRef.current?.autoCheckQuests ?? true
          if (autoCheck && !claimedRef.current) {
            setClaimed(true)
            awardSessionExp(completedMins)
          }

          if (autoBreaks) {
            const nextBreak = breakPhaseForRound(currentRoundRef.current, targetRoundsRef.current)
            window.setTimeout(() => switchPhase(nextBreak, true), 900)
          }
        } else {
          toast(`${PHASE_META[curPhase].label} finished — ready for next round!`)
          if (autoFocus) {
            window.setTimeout(() => advanceAfterBreak(true), 900)
          }
        }
      }
    }, 250)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, finished, soundOn, autoBreaks, autoFocus, awardSessionExp, switchPhase, advanceAfterBreak, toast])

  // Keep browser tab title updated whenever Pomodoro is running or modal is open
  const hasActiveSession = running || finished || left < totalSec || phase !== 'focus' || currentRound > 1
  useEffect(() => {
    if (typeof document === 'undefined') return
    if (hasActiveSession || isOpen) {
      if (baseTitleRef.current === null) baseTitleRef.current = document.title
      const mm = String(Math.floor(left / 60)).padStart(2, '0')
      const ss = String(left % 60).padStart(2, '0')
      const lbl = PHASE_META[phase].shortLabel
      document.title = finished ? `Done · ${lbl} — Gradey` : `${mm}:${ss} · ${lbl} — Gradey`
    } else if (baseTitleRef.current !== null) {
      document.title = baseTitleRef.current
      baseTitleRef.current = null
    }
  }, [hasActiveSession, isOpen, left, phase, finished])

  useEffect(
    () => () => {
      if (typeof document !== 'undefined' && baseTitleRef.current !== null) {
        document.title = baseTitleRef.current
      }
    },
    [],
  )

  const openStandalone = useCallback(() => {
    if (running || finished || left < totalSec || phase !== 'focus' || currentRound > 1) {
      setIsOpen(true)
      return
    }
    const mins = Math.max(1, settingsRef.current?.focusMinutes ?? 25)
    const shortM = Math.max(1, settingsRef.current?.shortBreak ?? 5)
    const longM = Math.max(1, settingsRef.current?.longBreak ?? 15)
    setDurations({ focus: mins, short: shortM, long: longM })
    setSession(DEFAULT_SESSION)
    setPhase('focus')
    setCurrentRound(1)
    setTotalSec(mins * 60)
    setLeft(mins * 60)
    setFinished(false)
    setClaimed(false)
    doneRef.current = false
    setIsOpen(true)
  }, [running, finished, left, totalSec, phase, currentRound])

  const startQuestSession = useCallback(
    (q: { id: string; title: string; subject: string; minutes: number }) => {
      if (sessionRef.current.questId === q.id && (running || left < totalSec)) {
        setIsOpen(true)
        return
      }
      const mins = Math.max(1, q.minutes)
      const shortM = Math.max(1, settingsRef.current?.shortBreak ?? 5)
      const longM = Math.max(1, settingsRef.current?.longBreak ?? 15)
      setDurations({ focus: mins, short: shortM, long: longM })
      setSession({
        id: q.id,
        questId: q.id,
        title: q.title,
        subject: q.subject,
        isQuest: true,
      })
      doneRef.current = false
      setPhase('focus')
      setCurrentRound(1)
      setTotalSec(mins * 60)
      setLeft(mins * 60)
      setFinished(false)
      setClaimed(false)
      setRunning(true)
      endAt.current = Date.now() + mins * 60 * 1000
      setIsOpen(true)
    },
    [running, left, totalSec],
  )

  const closeModal = useCallback(() => setIsOpen(false), [])

  const takeBreakNow = useCallback(
    (kind?: 'short' | 'long') => {
      const target = kind ?? breakPhaseForRound(currentRoundRef.current, targetRoundsRef.current)
      switchPhase(target, true)
    },
    [switchPhase],
  )

  const toggleRunning = useCallback(() => {
    if (finished) {
      if (phaseRef.current === 'focus') {
        const nextBreak = breakPhaseForRound(currentRoundRef.current, targetRoundsRef.current)
        switchPhase(nextBreak, true)
      } else {
        advanceAfterBreak(true)
      }
    } else {
      setRunning((r) => !r)
    }
  }, [finished, switchPhase, advanceAfterBreak])

  const resetCurrent = useCallback(() => {
    const secs = Math.max(60, durationsRef.current[phaseRef.current] * 60)
    doneRef.current = false
    setTotalSec(secs)
    setLeft(secs)
    setFinished(false)
    setRunning(false)
    endAt.current = Date.now() + secs * 1000
  }, [])

  // Skip cleanly advances: Focus -> Short/Long Break; Short/Long Break -> Next Round Focus
  const skipPhase = useCallback(() => {
    if (phaseRef.current === 'focus') {
      const nextBreak = breakPhaseForRound(currentRoundRef.current, targetRoundsRef.current)
      switchPhase(nextBreak, autoBreaks)
    } else {
      advanceAfterBreak(autoFocus)
    }
  }, [autoBreaks, autoFocus, switchPhase, advanceAfterBreak])

  const adjustMinutes = useCallback((deltaMin: number) => {
    const deltaSec = deltaMin * 60
    setLeft((cur) => {
      const next = Math.max(60, Math.min(180 * 60, cur + deltaSec))
      setTotalSec((tot) => Math.max(tot, next))
      endAt.current = Date.now() + next * 1000
      return next
    })
    setFinished(false)
    doneRef.current = false
  }, [])

  const applyPreset = useCallback((mins: number) => {
    const clean = Math.max(1, Math.min(180, mins))
    const p = phaseRef.current
    setDurations((prev) => ({ ...prev, [p]: clean }))
    const secs = clean * 60
    doneRef.current = false
    setTotalSec(secs)
    setLeft(secs)
    setFinished(false)
    endAt.current = Date.now() + secs * 1000
  }, [])

  const setTargetRounds = useCallback((rounds: number | null) => {
    if (rounds === null) {
      setTargetRoundsState(null)
      return
    }
    const clamped = Math.max(1, Math.min(20, Math.round(rounds)))
    setTargetRoundsState(clamped)
    setCurrentRound((cur) => Math.min(cur, clamped))
  }, [])

  const setTaskTitle = useCallback((title: string) => {
    setSession((s) => ({ ...s, title }))
  }, [])

  const addSubtask = useCallback((text: string) => {
    const clean = text.trim()
    if (!clean) return
    setSubtasks((prev) => [...prev, { id: String(Date.now() + Math.random()), text: clean, done: false }])
  }, [])

  const toggleSubtask = useCallback((id: string, done: boolean) => {
    setSubtasks((prev) => prev.map((x) => (x.id === id ? { ...x, done } : x)))
  }, [])

  const removeSubtask = useCallback((id: string) => {
    setSubtasks((prev) => prev.filter((x) => x.id !== id))
  }, [])

  const claimReward = useCallback(() => {
    if (claimedRef.current) return
    setClaimed(true)
    awardSessionExp(Math.max(1, Math.round(totalSecRef.current / 60)))
  }, [awardSessionExp])

  const testChime = useCallback(() => playPomodoroChime(phaseRef.current), [])

  const value = useMemo<PomodoroCtx>(
    () => ({
      isOpen,
      hasActiveSession,
      phase,
      durations,
      totalSec,
      left,
      running,
      finished,
      claimed,
      currentRound,
      targetRounds,
      roundsDone,
      focusedMinsTotal,
      soundOn,
      autoBreaks,
      autoFocus,
      session,
      subtasks,
      openStandalone,
      startQuestSession,
      closeModal,
      switchPhase,
      takeBreakNow,
      toggleRunning,
      resetCurrent,
      skipPhase,
      adjustMinutes,
      applyPreset,
      setTargetRounds,
      setTaskTitle,
      setSoundOn,
      setAutoBreaks,
      setAutoFocus,
      addSubtask,
      toggleSubtask,
      removeSubtask,
      claimReward,
      testChime,
    }),
    [
      isOpen,
      hasActiveSession,
      phase,
      durations,
      totalSec,
      left,
      running,
      finished,
      claimed,
      currentRound,
      targetRounds,
      roundsDone,
      focusedMinsTotal,
      soundOn,
      autoBreaks,
      autoFocus,
      session,
      subtasks,
      openStandalone,
      startQuestSession,
      closeModal,
      switchPhase,
      takeBreakNow,
      toggleRunning,
      resetCurrent,
      skipPhase,
      adjustMinutes,
      applyPreset,
      setTargetRounds,
      setTaskTitle,
      setSoundOn,
      setAutoBreaks,
      setAutoFocus,
      addSubtask,
      toggleSubtask,
      removeSubtask,
      claimReward,
      testChime,
    ],
  )

  return <PomodoroContext.Provider value={value}>{children}</PomodoroContext.Provider>
}
