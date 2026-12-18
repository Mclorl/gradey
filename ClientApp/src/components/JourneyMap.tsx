import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { LEVELS, STAGE_LABELS, WORLD_H, WORLD_W, type Level, type LevelStatus, type Stage } from '../data/levels'
import { AmbientOver, AmbientUnder, type AmbientTheme } from './Ambient'
import { tr, type Text } from '../lib/i18n'
import TaskCard from './TaskCard'

const MIN_SCALE = 0.62

const STATUS: Record<LevelStatus, Text> = { completed: 'Completed', available: 'Available', locked: 'Locked' }

export const MAP_VARIANTS: { name: Text; src?: string; theme: AmbientTheme }[] = [
  { name: 'Meadow Kingdom', theme: 'meadow' },
  { name: 'Frost Kingdom', src: '/assets/db12b0d9b87614b5-pixel.png', theme: 'frost' },
  { name: 'Ember Realm', src: '/assets/5931d065a30ed555-pixel.png', theme: 'ember' },
  { name: 'Starfall Isle', src: '/assets/a8f7c18170e2140b-pixel.png', theme: 'cosmic' },
]

export const mapVariant = (i: number) =>
  MAP_VARIANTS[((i % MAP_VARIANTS.length) + MAP_VARIANTS.length) % MAP_VARIANTS.length]

/** The orange plank on the Meadow map joins the 7th and 8th level spots, so it needs a level on both. */
const hasPlank = (levels: Level[]) =>
  [LEVELS[6], LEVELS[7]].every((spot) => levels.some((l) => l.x === spot.x && l.y === spot.y))

export interface FocusRequest {
  id: number | null
  key: number
  smooth: boolean
}

interface Props {
  levels: Level[]
  title: string
  mapIndex: number
  ambient: boolean
  confetti?: boolean
  statusOf: (id: number) => LevelStatus
  selectedId: number | null
  focus: FocusRequest
  claimFx: { id: number; key: number } | null
  onSelectLevel: (id: number) => void
  onSelectStage: (stage: Stage) => void
  onCloseCard: () => void
  onStart: (id: number) => void
  onOpenLeaderboard: () => void
}

export default function JourneyMap(props: Props) {
  const {
    levels,
    title,
    mapIndex,
    ambient,
    confetti = true,
    statusOf,
    selectedId,
    focus,
    claimFx,
    onSelectLevel,
    onSelectStage,
    onCloseCard,
    onStart,
    onOpenLeaderboard,
  } = props
  const ref = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(0)
  const [dragging, setDragging] = useState(false)
  const drag = useRef({ down: false, x: 0, y: 0, sl: 0, st: 0, moved: false, pid: 0 })

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => setScale(Math.max(el.clientWidth / WORLD_W, MIN_SCALE))
    update()
    const ro = new ResizeObserver(update)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const ready = scale > 0
  useEffect(() => {
    const el = ref.current
    if (!el || !ready || focus.id == null) return
    const l = levels.find((x) => x.id === focus.id)
    if (!l) return
    el.scrollTo({
      top: (l.y + l.size / 2) * scale - el.clientHeight / 2,
      left: (l.x + l.size / 2) * scale - el.clientWidth / 2,
      behavior: focus.smooth ? 'smooth' : 'auto',
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [focus.key, ready])

  const onPointerDown = (e: React.PointerEvent) => {
    const el = ref.current
    if (!el || e.pointerType !== 'mouse' || e.button !== 0) return
    drag.current = { down: true, x: e.clientX, y: e.clientY, sl: el.scrollLeft, st: el.scrollTop, moved: false, pid: e.pointerId }
  }
  const onPointerMove = (e: React.PointerEvent) => {
    const d = drag.current
    const el = ref.current
    if (!d.down || !el) return
    const dx = e.clientX - d.x
    const dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) > 6) {
      d.moved = true
      el.setPointerCapture(d.pid)
      setDragging(true)
    }
    if (d.moved) {
      el.scrollLeft = d.sl - dx
      el.scrollTop = d.st - dy
    }
  }
  const endDrag = () => {
    const d = drag.current
    d.down = false
    if (d.moved) {
      setDragging(false)
      setTimeout(() => (d.moved = false), 0)
    }
  }

  const selected = levels.find((l) => l.id === selectedId) ?? null
  const variant = mapVariant(mapIndex)

  return (
    <div
      ref={ref}
      className={`map-scroller ${dragging ? 'map-dragging' : ''}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onClickCapture={(e) => {
        if (drag.current.moved) {
          e.stopPropagation()
          e.preventDefault()
        }
      }}
    >
      {ready && (
        <div className="position-relative" style={{ width: WORLD_W * scale, height: WORLD_H * scale }}>
          <div
            className="map-world"
            style={{ width: WORLD_W, height: WORLD_H, transform: `scale(${scale})` }}
            onClick={(e) => {
              if (e.target === e.currentTarget) onCloseCard()
            }}
          >
            <div className="map-layer">
              {variant.src ? (
                <>
                  <img alt="" draggable={false} decoding="async" className="map-image pixelated" src={variant.src} />
                  {ambient && <AmbientUnder theme={variant.theme} />}
                </>
              ) : (
                <>
                  <img alt="" draggable={false} className="map-image pixelated" src="/assets/84d8a.png" />
                  {ambient && <AmbientUnder />}
                  <img alt="" draggable={false} className="map-image pixelated object-fit-cover" src="/assets/2e93e.png" />
                  {hasPlank(levels) && <img alt="" className="map-bridge" src="/assets/66ec1.svg" />}
                </>
              )}
              {ambient && <AmbientOver theme={variant.theme} />}
            </div>

            {!variant.src &&
              STAGE_LABELS.map((s) => (
                <button
                  key={s.stage}
                  type="button"
                  onClick={() => onSelectStage(s.stage)}
                  className="map-sign map-stage-sign"
                  style={{ left: s.x, top: s.y, width: s.w }}
                >
                  <span className="font-zilla" style={{ left: s.textLeft }}>
                    {tr(s.text)}
                  </span>
                </button>
              ))}

            <div className="map-sign map-title-sign">
              <p className="fs-5 fw-bold text-truncate" title={title}>
                {title}
              </p>
            </div>

            {levels.map((l) => (
              <LevelButton
                key={l.id}
                level={l}
                status={statusOf(l.id)}
                selected={l.id === selectedId}
                onClick={() => onSelectLevel(l.id)}
              />
            ))}

            <button type="button" aria-label={tr('Toggle leaderboard')} onClick={onOpenLeaderboard} className="map-board-tab">
              <img alt="" width={60} height={33} src="/assets/ff32c.svg" />
            </button>

            {selected && (
              <TaskCard
                key={selected.id}
                level={selected}
                status={statusOf(selected.id)}
                onStart={() => onStart(selected.id)}
                onClose={onCloseCard}
              />
            )}

            {claimFx && levels.some((l) => l.id === claimFx.id) && (
              <ExpBurst key={claimFx.key} confetti={confetti} level={levels.find((l) => l.id === claimFx.id)!} />
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function LevelButton({ level, status, selected, onClick }: { level: Level; status: LevelStatus; selected: boolean; onClick: () => void }) {
  const [pop, setPop] = useState(0)
  const src = status === 'available' ? level.colorIcon : level.grayIcon
  const isGold = level.kind === 'assessment'
  const filter =
    status === 'locked'
      ? `brightness(0.82) saturate(0.7)${isGold ? ' grayscale(1)' : ''}`
      : status === 'completed' && isGold
        ? 'grayscale(1)'
        : undefined

  return (
    <button
      type="button"
      aria-label={`${level.heading} ${level.topic} ${tr(STATUS[status])}`}
      onClick={() => {
        setPop((p) => p + 1)
        onClick()
      }}
      className="level-btn"
      style={{ left: level.x, top: level.y, width: level.size, height: level.size }}
    >
      {status === 'available' && <span className="level-ring anim-ring" />}
      {selected && <span className="level-glow" />}
      <span key={pop} className={`level-face ${pop ? 'anim-level-pop' : ''}`}>
        <span className={`level-face level-lift ${status === 'available' ? 'anim-level-bob' : ''}`}>
          <img
            alt=""
            draggable={false}
            className="level-art pixelated"
            style={{ filter, opacity: status === 'locked' ? 0.8 : 1 }}
            src={src}
          />
          {status === 'completed' && <img alt="" className="level-check pixelated anim-level-pop" src="/assets/2a7c5.png" />}
          {status === 'locked' && <LockBadge />}
        </span>
      </span>
    </button>
  )
}

function LockBadge() {
  return (
    <svg viewBox="0 0 8 9" shapeRendering="crispEdges" className="level-lock" aria-hidden>
      <rect x={2} y={0} width={4} height={1} fill="#2c293e" />
      <rect x={1} y={1} width={1} height={3} fill="#2c293e" />
      <rect x={6} y={1} width={1} height={3} fill="#2c293e" />
      <rect x={0} y={4} width={8} height={5} fill="#2c293e" />
      <rect x={1} y={5} width={6} height={3} fill="#ffcd52" />
      <rect x={3} y={6} width={2} height={1} fill="#2c293e" />
    </svg>
  )
}

function ExpBurst({ level, confetti }: { level: Level; confetti: boolean }) {
  const cx = level.x + level.size / 2
  const cy = level.y + level.size / 2
  const colors = ['#ffcd52', '#f67d28', '#286947', '#ffffff', '#5e422a']
  return (
    <div className="exp-burst" style={{ left: cx, top: cy }}>
      {Array.from({ length: confetti ? 18 : 0 }, (_, i) => {
        const ang = (i / 18) * Math.PI * 2
        const dist = 120 + (i % 3) * 50
        return (
          <span
            key={i}
            className="exp-confetti anim-confetti"
            style={
              {
                background: colors[i % colors.length],
                '--tx': `${Math.cos(ang) * dist}px`,
                '--ty': `${Math.sin(ang) * dist - 40}px`,
                '--rot': `${(i % 2 ? 1 : -1) * 300}deg`,
              } as CSSProperties
            }
          />
        )
      })}
      <div className="exp-banner anim-exp-rise">
        <img alt="" src="/assets/d70eb.svg" width={36} height={36} />
        <span className="text-success">+{level.exp} EXP</span>
      </div>
    </div>
  )
}
