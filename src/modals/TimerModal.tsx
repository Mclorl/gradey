import { useEffect, useRef, useState } from 'react'
import { Btn, Dialog } from '../components/ui'

function beep() {
  try {
    const ctx = new AudioContext()
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.connect(g)
    g.connect(ctx.destination)
    o.frequency.value = 880
    g.gain.setValueAtTime(0.15, ctx.currentTime)
    g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8)
    o.start()
    o.stop(ctx.currentTime + 0.8)
  } catch {
    /* audio unavailable */
  }
}

/** Pomodoro focus session for a Daily Quest. Calls onComplete when the countdown reaches zero. */
export default function TimerModal({ title, subject, minutes, sound, exp, autoComplete = true, onComplete, onClose }: { title: string; subject: string; minutes: number; sound: boolean; exp: number; autoComplete?: boolean; onComplete: () => void; onClose: () => void }) {
  const total = minutes * 60
  const [left, setLeft] = useState(total)
  const [running, setRunning] = useState(true)
  const [finished, setFinished] = useState(false)
  const [claimed, setClaimed] = useState(false)
  const endAt = useRef(Date.now() + total * 1000)

  useEffect(() => {
    if (!running || finished) return
    endAt.current = Date.now() + left * 1000
    const t = setInterval(() => {
      const l = Math.max(0, Math.round((endAt.current - Date.now()) / 1000))
      setLeft(l)
      if (l === 0) {
        setFinished(true)
        if (sound) beep()
        if (autoComplete) {
          setClaimed(true)
          onComplete()
        }
      }
    }, 250)
    return () => clearInterval(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [running, finished])

  const pct = 1 - left / total
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')
  const R = 86
  const C = 2 * Math.PI * R

  return (
    <Dialog eyebrow="DAILY QUEST · FOCUS SESSION" title={title} onClose={onClose} width={480} description={subject}>
      <div className="flex flex-col items-center gap-4">
        <div className="relative size-[200px]">
          <svg viewBox="0 0 200 200" className="size-full -rotate-90">
            <circle cx="100" cy="100" r={R} fill="none" stroke="#f6edd8" strokeWidth="14" />
            <circle cx="100" cy="100" r={R} fill="none" stroke={finished ? '#286947' : '#ffb545'} strokeWidth="14" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - pct)} style={{ transition: 'stroke-dashoffset 0.3s linear' }} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <p className="font-inter-bold text-[40px] tabular-nums text-[#2c293e]">{finished ? 'Done!' : `${mm}:${ss}`}</p>
            <p className="font-inter-semibold text-[12px] text-[#84561b]">{finished ? (claimed ? `+${exp} EXP earned` : 'Session complete') : running ? 'Focusing…' : 'Paused'}</p>
          </div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Btn v="ghost" onClick={onClose}>
          {finished ? 'Close' : 'End session'}
        </Btn>
        {!finished && <Btn onClick={() => setRunning((r) => !r)}>{running ? 'Pause' : 'Resume'}</Btn>}
        {finished && !claimed && (
          <Btn
            onClick={() => {
              setClaimed(true)
              onComplete()
            }}
          >
            Mark quest done · +{exp} EXP
          </Btn>
        )}
      </div>
    </Dialog>
  )
}
