import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { grantExp, log, useApp } from './AppContext'
import { today } from './dates'
import { tr, trn, type Text } from './i18n'
import { canNotify } from './reminders'
import { calcRemainingSeconds, timerStorageKey } from './usePersistentTimer'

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
    label: Text
    shortLabel: Text
    hint: Text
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

export const DEMO_SECONDS = 15

export function expForFocusSeconds(totalSeconds: number) {
  const mins = totalSeconds / 60
  if (mins <= 1) return 1 // demo / very short test session
  if (mins < 20) return 2 // 15m
  if (mins < 35) return 5 // 25m
  if (mins < 48) return 7 // 45m
  return 10 // 50m+
}

export function playPomodoroChime(phase: PomodoroPhase) {
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return
    const ctx = new AudioCtx()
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
  focusExpReward: number
  openStandalone: () => void
  startQuestSession: (q: { id: string; title: string; subject: string; minutes: number }) => void
  closeModal: () => void
  switchPhase: (next: PomodoroPhase, autoRun: boolean, overrideSeconds?: number) => void
  takeBreakNow: (kind?: 'short' | 'long') => void
  toggleRunning: () => void
  resetCurrent: () => void
  skipPhase: () => void
  adjustMinutes: (deltaMin: number) => void
  applyPreset: (mins: number) => void
  applyDemo: (seconds?: number) => void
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

const defaultSession = (): PomodoroSessionMeta => ({
  id: 'standalone',
  title: tr('Focused Study Session'),
  subject: tr('Pomodoro Timer'),
  isQuest: false,
})

function clearStoredTimer(accountId: string | null | undefined) {
  try {
    localStorage.removeItem(timerStorageKey(accountId))
  } catch {
    /* ignore storage errors */
  }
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
  const accountId = account?.id ?? null

  // Clear any persisted timer state from a previous session. Current spec requires reset on refresh/close.
  const clearedLegacyPersistRef = useRef(false)
  if (!clearedLegacyPersistRef.current) {
    clearedLegacyPersistRef.current = true
    clearStoredTimer(accountId)
  }

  const initialFocus = Math.max(1, st?.focusMinutes ?? 25)
  const initialShort = Math.max(1, st?.shortBreak ?? 5)
  const initialLong = Math.max(1, st?.longBreak ?? 15)

  const [isOpen, setIsOpen] = useState(false)
  const [phase, setPhase] = useState<PomodoroPhase>('focus')
  const [durations, setDurations] = useState<Record<PomodoroPhase, number>>({
    focus: initialFocus,
    short: initialShort,
    long: initialLong,
  })
  const [totalSec, setTotalSec] = useState(() => initialFocus * 60)
  const [left, setLeft] = useState(() => initialFocus * 60)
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
  const [session, setSession] = useState(defaultSession)
  const [subtasks, setSubtasks] = useState<PomodoroSubtask[]>([])

  const endAt = useRef(Date.now() + initialFocus * 60 * 1000)
  const doneRef = useRef(false)
  const sessionInstanceRef = useRef(0)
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
  const leftRef = useRef(left)
  leftRef.current = left
  const runningRef = useRef(running)
  runningRef.current = running
  const finishedRef = useRef(finished)
  finishedRef.current = finished
  const accountIdRef = useRef(accountId)
  accountIdRef.current = accountId
  const lastAwardedKeyRef = useRef<string | null>(null)
  const focusedMinsTotalRef = useRef(focusedMinsTotal)
  focusedMinsTotalRef.current = focusedMinsTotal
  const subtasksRef = useRef(subtasks)
  subtasksRef.current = subtasks

  const beginNewSessionInstance = useCallback(() => {
    sessionInstanceRef.current += 1
  }, [])

  const makeAwardKey = useCallback(
    (curSession: PomodoroSessionMeta, phaseName: PomodoroPhase, totalSeconds: number, round: number) =>
      [
        accountIdRef.current ?? 'anon',
        sessionInstanceRef.current,
        curSession.id,
        phaseName,
        totalSeconds,
        round,
      ].join(':'),
    [],
  )

  const awardSessionExp = useCallback(
    (focusedSeconds: number, awardKey: string) => {
      if (lastAwardedKeyRef.current === awardKey) return false
      const curSession = sessionRef.current
      const expGain = expForFocusSeconds(focusedSeconds) + (curSession.isQuest ? settingsRef.current?.questExp ?? 0 : 0)
      const focusedMinutes = Math.max(1, Math.round(focusedSeconds / 60))
      update((d) => {
        if (curSession.isQuest && curSession.questId) {
          if (d.questsDone.date !== today()) d.questsDone = { date: today(), ids: [] }
          if (!d.questsDone.ids.includes(curSession.questId)) d.questsDone.ids.push(curSession.questId)
          grantExp(d, expGain, tr('Daily Quest: {title}', { title: curSession.title }))
          log(
            d,
            tr('Finished Daily Quest “{title}” ({n}m, +{exp} EXP)', { title: curSession.title, n: focusedMinutes, exp: expGain }),
            'quest',
          )
        } else {
          const title = curSession.title.trim() || tr('Focused Study Session')
          grantExp(d, expGain, `Pomodoro: ${title}`)
          log(d, tr('Completed Pomodoro “{title}” ({n}m, +{exp} EXP)', { title, n: focusedMinutes, exp: expGain }), 'quest')
        }
      })
      lastAwardedKeyRef.current = awardKey
      toast(
        curSession.isQuest
          ? tr('Daily Quest complete! +{exp} EXP earned', { exp: expGain })
          : tr('Pomodoro complete! +{exp} EXP earned', { exp: expGain }),
      )
      const curSettings = settingsRef.current
      if (curSettings?.desktopNotifications && curSettings.notifyQuests && canNotify()) {
        new Notification(curSession.isQuest ? tr('Daily Quest complete') : tr('Pomodoro complete'), {
          body: `${curSession.title} · +${expGain} EXP`,
        })
      }
      return true
    },
    [toast, update],
  )

  const isIdle = !running && !finished && left === totalSec && phase === 'focus' && !session.isQuest && currentRound === 1
  // Apply the lengths from Settings only when they change, so returning to idle keeps a chosen preset or demo.
  const appliedLengthsRef = useRef<string | null>(null)
  useEffect(() => {
    if (!st) {
      appliedLengthsRef.current = null
      return
    }
    if (!isIdle) return
    const nextFocus = Math.max(1, st.focusMinutes)
    const nextShort = Math.max(1, st.shortBreak)
    const nextLong = Math.max(1, st.longBreak)
    const lengths = `${nextFocus}:${nextShort}:${nextLong}`
    if (appliedLengthsRef.current === lengths) return
    appliedLengthsRef.current = lengths
    setDurations({ focus: nextFocus, short: nextShort, long: nextLong })
    setTotalSec(nextFocus * 60)
    setLeft(nextFocus * 60)
  }, [st?.focusMinutes, st?.shortBreak, st?.longBreak, isIdle, st])

  useEffect(() => {
    if (!st) return
    setSoundOn(st.timerSound)
    setAutoBreaks(st.autoStartBreaks)
  }, [st?.timerSound, st?.autoStartBreaks, st])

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
    setSession(defaultSession())
    setSubtasks([])
    setTotalSec(25 * 60)
    setLeft(25 * 60)
    doneRef.current = false
    lastAwardedKeyRef.current = null
    clearStoredTimer(null)
  }, [account])

  const switchPhase = useCallback(
    (next: PomodoroPhase, autoRun: boolean, overrideSeconds?: number) => {
      const secs = Math.max(1, Math.round(overrideSeconds ?? durationsRef.current[next] * 60))
      beginNewSessionInstance()
      doneRef.current = false
      setPhase(next)
      setTotalSec(secs)
      setLeft(secs)
      setFinished(false)
      if (!sessionRef.current.isQuest && next === 'focus') setClaimed(false)
      setRunning(autoRun)
      endAt.current = Date.now() + secs * 1000
    },
    [beginNewSessionInstance],
  )

  const advanceAfterBreak = useCallback(
    (autoRun: boolean) => {
      const target = targetRoundsRef.current
      const cur = currentRoundRef.current
      if (target !== null && cur >= target) {
        setCurrentRound(1)
        switchPhase('focus', autoRun)
        toast(trn(target, 'Completed {n} round! Ready for Round 1.', 'Completed all {n} rounds! Ready for Round 1.'))
      } else {
        setCurrentRound(cur + 1)
        switchPhase('focus', autoRun)
      }
    },
    [switchPhase, toast],
  )

  // No restore-on-refresh behavior by design (active running refresh/close warns and resets).

  // Background countdown tick (end-time based so refresh/time drift doesn't break it)
  useEffect(() => {
    if (!running || finished) return
    endAt.current = Date.now() + left * 1000
    const t = window.setInterval(() => {
      const l = calcRemainingSeconds(endAt.current)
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
          const awardKey = makeAwardKey(sessionRef.current, curPhase, totalSecRef.current, currentRoundRef.current)
          if (autoCheck && !claimedRef.current && lastAwardedKeyRef.current !== awardKey) {
            setClaimed(true)
            awardSessionExp(totalSecRef.current, awardKey)
          }

          if (autoBreaks) {
            const nextBreak = breakPhaseForRound(currentRoundRef.current, targetRoundsRef.current)
            window.setTimeout(() => switchPhase(nextBreak, true), 900)
          }
        } else {
          toast(tr('{phase} finished — ready for next round!', { phase: tr(PHASE_META[curPhase].label) }))
          if (autoFocus) {
            window.setTimeout(() => advanceAfterBreak(true), 900)
          }
        }
      }
    }, 250)
    return () => window.clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, finished, soundOn, autoBreaks, autoFocus, awardSessionExp, switchPhase, advanceAfterBreak, toast, makeAwardKey])

  // Warn before unload only while actively running.
  // Refreshing/closing resets the timer (no resume persistence), per product requirement.
  useEffect(() => {
    if (!running) return
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      clearStoredTimer(accountIdRef.current)
      e.preventDefault()
      e.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => {
      window.removeEventListener('beforeunload', onBeforeUnload)
      clearStoredTimer(accountIdRef.current)
    }
  }, [running])

  // Keep browser tab title updated whenever timer is active or modal is open
  const hasActiveSession = running || finished || left < totalSec || phase !== 'focus' || currentRound > 1 || session.isQuest
  useEffect(() => {
    if (typeof document === 'undefined') return
    if (hasActiveSession || isOpen) {
      if (baseTitleRef.current === null) baseTitleRef.current = document.title
      const mm = String(Math.floor(left / 60)).padStart(2, '0')
      const ss = String(left % 60).padStart(2, '0')
      const lbl = tr(PHASE_META[phase].shortLabel)
      document.title = finished ? `${tr('Done')} · ${lbl} — Gradey` : `${mm}:${ss} · ${lbl} — Gradey`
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
    if (running || finished || left < totalSec || phase !== 'focus' || currentRound > 1 || session.isQuest) {
      setIsOpen(true)
      return
    }
    const mins = Math.max(1, settingsRef.current?.focusMinutes ?? 25)
    const shortM = Math.max(1, settingsRef.current?.shortBreak ?? 5)
    const longM = Math.max(1, settingsRef.current?.longBreak ?? 15)
    beginNewSessionInstance()
    setDurations({ focus: mins, short: shortM, long: longM })
    setSession(defaultSession())
    setPhase('focus')
    setCurrentRound(1)
    setTotalSec(mins * 60)
    setLeft(mins * 60)
    setFinished(false)
    setClaimed(false)
    doneRef.current = false
    setIsOpen(true)
  }, [running, finished, left, totalSec, phase, currentRound, session.isQuest, beginNewSessionInstance])

  const startQuestSession = useCallback(
    (q: { id: string; title: string; subject: string; minutes: number }) => {
      if (sessionRef.current.questId === q.id && (running || left < totalSec)) {
        setIsOpen(true)
        return
      }
      const mins = Math.max(1, q.minutes)
      const shortM = Math.max(1, settingsRef.current?.shortBreak ?? 5)
      const longM = Math.max(1, settingsRef.current?.longBreak ?? 15)
      beginNewSessionInstance()
      setDurations((d) => ({ ...d, short: shortM, long: longM }))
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
    [running, left, totalSec, beginNewSessionInstance],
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
      setRunning((r) => {
        const next = !r
        if (next) endAt.current = Date.now() + leftRef.current * 1000
        return next
      })
    }
  }, [finished, switchPhase, advanceAfterBreak])

  const resetCurrent = useCallback(() => {
    const secs = Math.max(1, phaseRef.current === 'focus' ? totalSecRef.current : durationsRef.current[phaseRef.current] * 60)
    beginNewSessionInstance()
    doneRef.current = false
    setTotalSec(secs)
    setLeft(secs)
    setFinished(false)
    setRunning(false)
    endAt.current = Date.now() + secs * 1000
  }, [beginNewSessionInstance])

  // Skip cleanly advances: Focus -> Short/Long Break; Short/Long Break -> Next Round Focus
  const skipPhase = useCallback(() => {
    if (phaseRef.current === 'focus') {
      const nextBreak = breakPhaseForRound(currentRoundRef.current, targetRoundsRef.current)
      switchPhase(nextBreak, autoBreaks)
    } else {
      advanceAfterBreak(autoFocus)
    }
  }, [autoBreaks, autoFocus, switchPhase, advanceAfterBreak])

  const adjustMinutes = useCallback(
    (deltaMin: number) => {
      const deltaSec = deltaMin * 60
      beginNewSessionInstance()
      setLeft((cur) => {
        const next = Math.max(60, Math.min(180 * 60, cur + deltaSec))
        setTotalSec((tot) => Math.max(tot, next))
        endAt.current = Date.now() + next * 1000
        return next
      })
      setFinished(false)
      doneRef.current = false
    },
    [beginNewSessionInstance],
  )

  const applyPreset = useCallback(
    (mins: number) => {
      const clean = Math.max(1, Math.min(180, mins))
      const p = phaseRef.current
      beginNewSessionInstance()
      setDurations((prev) => ({ ...prev, [p]: clean }))
      const secs = clean * 60
      doneRef.current = false
      setTotalSec(secs)
      setLeft(secs)
      setFinished(false)
      setRunning(false)
      endAt.current = Date.now() + secs * 1000
    },
    [beginNewSessionInstance],
  )

  const applyDemo = useCallback(
    (seconds = DEMO_SECONDS) => {
      const secs = Math.max(5, Math.min(60, Math.round(seconds)))
      beginNewSessionInstance()
      doneRef.current = false
      // Demo is a standalone focus session: it does not change the saved focus preset
      // and does not accidentally complete a daily quest.
      setSession(defaultSession())
      setPhase('focus')
      setCurrentRound(1)
      setTotalSec(secs)
      setLeft(secs)
      setFinished(false)
      setClaimed(false)
      setRunning(false)
      endAt.current = Date.now() + secs * 1000
    },
    [beginNewSessionInstance],
  )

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
    const awardKey = makeAwardKey(sessionRef.current, phaseRef.current, totalSecRef.current, currentRoundRef.current)
    if (lastAwardedKeyRef.current === awardKey) {
      setClaimed(true)
      return
    }
    setClaimed(true)
    awardSessionExp(totalSecRef.current, awardKey)
  }, [awardSessionExp, makeAwardKey])

  const testChime = useCallback(() => playPomodoroChime(phaseRef.current), [])

  const focusExpReward =
    expForFocusSeconds(phase === 'focus' ? totalSec : durations.focus * 60) + (session.isQuest ? st?.questExp ?? 0 : 0)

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
      focusExpReward,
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
      applyDemo,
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
      focusExpReward,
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
      applyDemo,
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
