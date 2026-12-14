import type { Level, LevelStatus } from '../data/levels'

const CARD_W = 448
const CARD_H = 282

export function cardPosition(level: Level) {
  const cx = level.x + level.size / 2
  const cy = level.y + level.size / 2
  const left = cx > 720 ? level.x - CARD_W + 30 : level.x + level.size - 30
  return {
    left: Math.min(Math.max(left, 16), 1440 - CARD_W - 16),
    top: Math.max(cy - CARD_H / 2 - 40, 16),
    originX: cx > 720 ? '100%' : '0%',
  }
}

interface Props {
  level: Level
  status: LevelStatus
  onStart: () => void
  onClose: () => void
}

export default function TaskCard({ level, status, onStart, onClose }: Props) {
  const pos = cardPosition(level)
  const expColor = status === 'available' ? '#286947' : '#5e5344'

  return (
    <div
      role="dialog"
      aria-label={`${level.heading} ${level.topic}`}
      className="anim-card-pop absolute z-30 flex w-[448px] flex-col justify-between overflow-hidden rounded-2xl border-[3px] border-[#5e422a] bg-[#fff4d6] p-5 shadow-[0_20px_44px_-12px_rgba(46,30,14,0.55)]"
      style={{ left: pos.left, top: pos.top, minHeight: CARD_H, transformOrigin: `${pos.originX} 60%` }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="font-zilla text-[21px] tracking-wide text-[#4e4031]">{level.heading}</p>
        <div className="flex items-center gap-1.5">
          <img alt="" className="h-8 w-8" src="/assets/d70eb.svg" />
          <span className="text-[20px] font-bold tabular-nums" style={{ color: expColor }}>
            +{level.exp} EXP
          </span>
        </div>
      </div>

      <div className="my-4 text-center">
        <p className="font-zilla text-[24px] leading-snug text-[#221d17]">{level.topic.replace(/:$/, '')}</p>
        <p className="mt-2 text-[15.5px] font-medium leading-relaxed text-[#4f4436]">{level.task}</p>
      </div>

      <div className="flex justify-center">
        {status === 'completed' ? (
          <button
            type="button"
            onClick={onClose}
            aria-label="Task complete. EXP claimed. Close"
            className="flex h-11 min-w-[200px] cursor-pointer items-center justify-center gap-2 rounded-xl border-2 border-[#286947] bg-[#e3f3dc] px-5 font-zilla text-[19px] text-[#286947] transition-transform hover:-translate-y-0.5 active:scale-95"
          >
            <span>COMPLETED ✓</span>
          </button>
        ) : (
          <button
            type="button"
            disabled={status === 'locked'}
            onClick={onStart}
            className="h-11 min-w-[200px] rounded-xl border-[2.5px] border-[#5e422a] bg-[#fff8e4] px-6 font-zilla text-[21px] tracking-wide transition-all enabled:cursor-pointer enabled:text-[#286947] enabled:shadow-[0_4px_0_#5e422a] enabled:hover:-translate-y-0.5 enabled:hover:bg-[#ffe4a0] enabled:active:translate-y-0.5 disabled:cursor-not-allowed disabled:text-[#968674]"
          >
            {status === 'locked' ? 'LOCKED' : 'START LEVEL'}
          </button>
        )}
      </div>
    </div>
  )
}
