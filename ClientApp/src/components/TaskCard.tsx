import { tr } from '../lib/i18n'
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
  const expColor = status === 'available' ? 'text-success' : 'text-body-secondary'

  return (
    <div
      role="dialog"
      aria-label={`${level.heading} ${level.topic}`}
      className="task-card anim-card-pop"
      style={{ left: pos.left, top: pos.top, width: CARD_W, minHeight: CARD_H, transformOrigin: `${pos.originX} 60%` }}
      onClick={(e) => e.stopPropagation()}
    >
      <div className="d-flex align-items-center justify-content-between gap-3">
        <p className="font-zilla fs-5">{level.heading}</p>
        <div className="d-flex align-items-center gap-2">
          <img alt="" width={32} height={32} src="/assets/d70eb.svg" />
          <span className={`fs-5 fw-bold ${expColor}`}>+{level.exp} EXP</span>
        </div>
      </div>

      <div className="my-3 text-center">
        <p className="font-zilla fs-4 lh-sm">{level.topic.replace(/:$/, '')}</p>
        <p className="mt-2 fs-6 fw-medium text-body-secondary">{level.task}</p>
      </div>

      <div className="text-center">
        {status === 'completed' ? (
          <button
            type="button"
            onClick={onClose}
            aria-label={tr('Task complete. EXP claimed. Close')}
            className="btn btn-parchment border-success bg-success-subtle"
          >
            {tr('COMPLETED ✓')}
          </button>
        ) : (
          <button type="button" disabled={status === 'locked'} onClick={onStart} className="btn btn-parchment">
            {status === 'locked' ? tr('LOCKED') : tr('START LEVEL')}
          </button>
        )}
      </div>
    </div>
  )
}
