import type { ClassId } from '../lib/types'

const MED_LIGHT = '/assets/ae521d05dc5d529d.svg'
const MED_DARK = '/assets/880edc1ff25243eb.svg'
const VEC_LIGHT = '/assets/b8d3ae50c7b03f1d.svg'
const VEC_DARK = '/assets/4c6d22869eaa19be.svg'

/** Emblem art in class-button coordinates (left portion of a 379×129 button). */
export function ClassEmblemLayers({ id, on, bare = false }: { id: ClassId; on: boolean; bare?: boolean }) {
  const med = on ? MED_LIGHT : MED_DARK
  const vec = on ? VEC_LIGHT : VEC_DARK
  const frame = (children: React.ReactNode, inset = '3.13%') => (
    <div className="absolute left-[24.26px] top-[24.26px] size-[75.469px]">
      <div className="absolute left-[-31.45px] top-[-10.78px] h-[140.156px] w-[150.938px] overflow-clip">
        <div className="absolute" style={{ inset }}>
          {children}
        </div>
      </div>
    </div>
  )
  // `bare` drops the medallion so callers can draw their own backdrop.
  const img = (src: string) => (bare ? null : <img alt="" className="absolute inset-0 block size-full max-w-none" src={src} />)
  const sprite = (src: string, style: React.CSSProperties) => (
    <div className="absolute aspect-square" style={style}>
      <img alt="" className="pixelated pointer-events-none absolute inset-0 size-full max-w-none object-cover" src={src} />
    </div>
  )
  switch (id) {
    case 'fighter':
      return (
        <>
          {frame(img(med))}
          {sprite('/assets/5a89ead091e5a46a.png', { left: 'calc(5.01% - 2.42px)', right: 'calc(67.49% + 0.94px)', top: 28.3 })}
        </>
      )
    case 'mage':
      return (
        <>
          {frame(img(med))}
          {sprite('/assets/df26641bd35e7257.png', { left: 'calc(3.96% - 2.48px)', right: 'calc(66.76% + 0.9px)', top: 24.3 })}
        </>
      )
    case 'necromancer':
      return frame(
        <>
          <div className="absolute inset-[3.13%]">{img(vec)}</div>
          {sprite('/assets/b455a0678ff78490.png', { left: '16.23%', right: '19.87%', top: 14.83 })}
        </>,
        '0',
      )
    case 'archer':
      return frame(
        <>
          <div className="absolute inset-[3.13%]">{img(vec)}</div>
          {sprite('/assets/85be1914a1819b3b.png', { left: '13.58%', right: '13.99%', top: -0.17 })}
        </>,
        '0',
      )
    case 'rogue':
      return frame(
        <>
          <div className="absolute inset-[3.13%]">{img(vec)}</div>
          {sprite('/assets/86a357bb020357a9.png', { left: '6.29%', right: '15.04%', top: -7.17 })}
        </>,
        '0',
      )
    case 'paladin':
      return (
        <div className="absolute left-[24.26px] top-[24.26px] size-[75.469px]">
          <div className="absolute left-[-31.45px] top-[-10.78px] h-[140.156px] w-[150.938px] overflow-clip">
            <div className="absolute inset-[3.13%]">{img(med)}</div>
          </div>
          <div className="absolute left-[-13.95px] top-[-10.95px] size-[124.998px]">
            <img alt="" className="pixelated pointer-events-none absolute inset-0 size-full max-w-none object-cover" src="/assets/969c5d29af99957b.png" />
          </div>
        </div>
      )
  }
}

/**
 * Round class badge (Home profile card). Draws its own circle and frames the emblem with a
 * square window centred on the full emblem art, so flames, hoods and weapons are never clipped.
 */
export function ClassIcon({ id, size = 80 }: { id: ClassId | null; size?: number; on?: boolean }) {
  // Emblem bounds in class-button coordinates: x ≈ -7…144, y ≈ 13…154 → 150px window centred on it.
  const WIN = 150
  const s = size / WIN
  return (
    <span aria-hidden className="relative block shrink-0" style={{ width: size, height: size }}>
      <span className="absolute inset-[4%] rounded-full border-2 border-[#ffe4a0]/35 bg-[#3d3858] shadow-[inset_0_-4px_0_#00000033]" />
      <span className="absolute inset-0 overflow-hidden">
        <span className="absolute block h-[129.375px] w-[379.141px] origin-top-left" style={{ left: 6.7 * s, top: -8.6 * s, transform: `scale(${s})` }}>
          <ClassEmblemLayers id={id ?? 'mage'} on bare />
        </span>
      </span>
    </span>
  )
}
