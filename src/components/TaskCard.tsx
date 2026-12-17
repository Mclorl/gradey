import type { Level, LevelStatus } from '../data/levels'

const CARD_W = 467
const CARD_H = 286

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
  const expColor = status === 'available' ? '#286947' : '#454545'

  return (
    <div
      role="dialog"
      aria-label={`${level.heading} ${level.topic}`}
      className="anim-card-pop absolute z-30 h-[286px] w-[467px] overflow-clip rounded-[12px] border-3 border-solid border-[#5e422a] bg-[#fff3d1] shadow-[0_18px_40px_-12px_rgba(46,30,14,0.55)]"
      style={{ left: pos.left, top: pos.top, transformOrigin: `${pos.originX} 60%` }}
      onClick={(e) => e.stopPropagation()}
    >
      <p className="font-zilla absolute left-[19px] top-[16px] whitespace-nowrap text-[23px] leading-[normal] text-[#454545]">
        {level.heading}
      </p>

      <div className="absolute left-[299px] top-[7px] h-[57px] w-[55px] overflow-clip">
        <div className="absolute inset-[6.25%_6.25%_12.5%_6.25%]">
          <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/d70eb.svg" />
        </div>
      </div>
      <p
        className="font-inter-bold absolute left-[401.17px] top-[25.74px] -translate-x-1/2 whitespace-nowrap text-center text-[23px] leading-[normal] transition-colors duration-500"
        style={{ color: expColor }}
      >
        + {level.exp} EXP
      </p>

      <div className="font-zilla absolute left-[223.47px] top-[77.48px] h-[123.674px] w-[399.766px] -translate-x-1/2 text-center text-[23px] leading-[normal] text-black">
        <p>{level.topic}</p>
        <p>{'\u200B'}</p>
        <p>{level.task}</p>
      </div>

      {status === 'completed' ? (
        <button
          type="button"
          onClick={onClose}
          aria-label="Task complete. EXP claimed. Close"
          title="Completed · EXP claimed"
          className="absolute left-[124px] top-[216px] h-[42px] w-[207px] cursor-pointer overflow-clip rounded-[12px] border-3 border-solid border-[#5e422a] bg-[#fff3d1] transition-transform duration-150 hover:-translate-y-0.5 active:scale-95"
        >
          <span className="anim-level-pop absolute left-[80px] top-[-9px] block size-[42px]">
            <img alt="" className="pixelated pointer-events-none absolute inset-0 size-full max-w-none object-cover" src="/assets/2a7c5.png" />
          </span>
        </button>
      ) : (
        <button
          type="button"
          disabled={status === 'locked'}
          onClick={onStart}
          className="group absolute left-[124px] top-[216px] h-[42px] w-[207px] overflow-clip rounded-[12px] border-3 border-solid border-[#5e422a] bg-[#fff3d1] transition-[transform,background-color] duration-150 enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:hover:bg-[#ffe4a0] enabled:active:translate-y-0 enabled:active:scale-95 disabled:cursor-not-allowed"
        >
          <span
            className="font-zilla absolute left-[99px] top-[3.88px] -translate-x-1/2 whitespace-nowrap text-center text-[23px] leading-[normal]"
            style={{ color: status === 'locked' ? '#8a7a68' : '#286947' }}
          >
            {status === 'locked' ? 'LOCKED' : 'START'}
          </span>
        </button>
      )}
    </div>
  )
}
