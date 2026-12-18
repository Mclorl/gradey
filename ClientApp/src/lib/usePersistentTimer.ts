import { useCallback, useEffect, useState } from 'react'

export const POMODORO_TIMER_STORAGE_PREFIX = 'gradey:pomodoro:'

export function timerStorageKey(accountId?: string | null) {
  return `${POMODORO_TIMER_STORAGE_PREFIX}${accountId ?? 'anon'}`
}

export function calcRemainingSeconds(endTimeMs: number, now = Date.now()) {
  return Math.max(0, Math.ceil((endTimeMs - now) / 1000))
}

export function readStoredEndTime(storageKey: string) {
  if (typeof window === 'undefined') return null
  const raw = window.localStorage.getItem(storageKey)
  if (!raw) return null
  const n = Number(raw)
  return Number.isFinite(n) && n > 0 ? n : null
}

/**
 * Simple persistent countdown timer (survives refresh via end timestamp in localStorage).
 * Useful pattern/reference; PomodoroContext uses the same end-time approach with richer state.
 */
export function usePersistentTimer(storageKey = 'timer_end_time') {
  const calculateRemaining = useCallback(() => {
    const savedEndTime = readStoredEndTime(storageKey)
    if (!savedEndTime) return 0
    return calcRemainingSeconds(savedEndTime)
  }, [storageKey])

  const [secondsLeft, setSecondsLeft] = useState<number>(() => calculateRemaining())
  const [isRunning, setIsRunning] = useState<boolean>(() => calculateRemaining() > 0)

  const startTimer = useCallback(
    (durationInSeconds: number) => {
      const endTime = Date.now() + Math.max(0, durationInSeconds) * 1000
      if (typeof window !== 'undefined') window.localStorage.setItem(storageKey, String(endTime))
      setSecondsLeft(Math.max(0, Math.ceil(durationInSeconds)))
      setIsRunning(durationInSeconds > 0)
    },
    [storageKey],
  )

  const resetTimer = useCallback(() => {
    if (typeof window !== 'undefined') window.localStorage.removeItem(storageKey)
    setSecondsLeft(0)
    setIsRunning(false)
  }, [storageKey])

  useEffect(() => {
    if (!isRunning) return
    const interval = window.setInterval(() => {
      const remaining = calculateRemaining()
      setSecondsLeft(remaining)
      if (remaining <= 0) {
        window.clearInterval(interval)
        if (typeof window !== 'undefined') window.localStorage.removeItem(storageKey)
        setIsRunning(false)
      }
    }, 1000)
    return () => window.clearInterval(interval)
  }, [isRunning, calculateRemaining, storageKey])

  return { secondsLeft, isRunning, startTimer, resetTimer }
}
