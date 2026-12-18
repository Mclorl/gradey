import { tr } from '../lib/i18n'
import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

export function Stage({
  w,
  h,
  children,
  anchor = 'center',
}: {
  w: number
  h: number
  children: ReactNode
  anchor?: 'center' | 'top-left'
}) {
  const ref = useRef<HTMLDivElement>(null)
  const [s, setS] = useState(1)
  useLayoutEffect(() => {
    const el = ref.current?.parentElement
    if (!el) return
    const up = () => setS(Math.max(el.clientWidth / w, el.clientHeight / h))
    up()
    const ro = new ResizeObserver(up)
    ro.observe(el)
    return () => ro.disconnect()
  }, [w, h])
  const pos =
    anchor === 'center'
      ? { left: '50%', top: '50%', transform: `translate(-50%, -50%) scale(${s})` }
      : { left: 0, top: 0, transform: `scale(${s})`, transformOrigin: '0 0' }
  return (
    <div ref={ref} aria-hidden className="position-absolute pe-none" style={{ width: w, height: h, ...pos }}>
      {children}
    </div>
  )
}

export function AmberLayers({ offsetX = 0 }: { offsetX?: number }) {
  return (
    <div className="amber-layers" style={{ left: offsetX }}>
      <div className="amber-orb anim-drift-cream" style={{ left: -700, top: 40, width: 2202, height: 1456 }}>
        <div style={{ transform: 'matrix(0.9205, 0.3907, -0.3907, 0.9205, 0, 0)' }}>
          <img alt="" width={2100} height={690} src="/assets/a9e9770483d3b617.svg" />
        </div>
      </div>
      <div className="amber-orb anim-drift-golden" style={{ left: -450, top: 165, width: 1986, height: 1216 }}>
        <div style={{ transform: 'matrix(0.9781, -0.2079, 0.2079, 0.9781, 0, 0)' }}>
          <img alt="" width={1850} height={850} className="anim-spin-golden" src="/assets/52b785f0843ebb62.svg" />
        </div>
      </div>
      <div className="amber-orb anim-drift-amber" style={{ left: 142, top: -360, width: 1773, height: 1310 }}>
        <div style={{ transform: 'matrix(0.9781, 0.2079, -0.2079, 0.9781, 0, 0)' }}>
          <img alt="" width={1600} height={1000} src="/assets/8c29badbd8b244f6.svg" />
        </div>
      </div>
      <div className="amber-orb anim-drift-halo" style={{ left: 820, top: 180, width: 850, height: 880 }}>
        <img alt="" width={850} height={880} src="/assets/8b157c376d2540b1.svg" />
      </div>
    </div>
  )
}

export function Wordmark() {
  return <img src="/images/brand/gradey-wordmark.png" alt="Gradey" className="wordmark" />
}

export function ProgressGlance({ compact = false }: { compact?: boolean }) {
  const bars: [number, string][] = [
    [34, '#d6ab5f85'],
    [44, '#d6ab5f85'],
    [40, '#d6ab5f85'],
    [60, '#d6ab5f85'],
    [56, '#d6ab5f85'],
    [76, '#d6ab5f85'],
    [70, '#f77d31'],
    [92, '#f77d31'],
  ]
  return (
    <div className={`glance-card ${compact ? 'p-3' : 'p-4'}`} style={{ width: compact ? 300 : 340 }}>
      <div className="d-flex align-items-start justify-content-between">
        <div>
          <p className="eyebrow">{tr('Overall Grade')}</p>
          <p className="glance-grade">89.2</p>
        </div>
        <span className="icon-tile glance-logo">
          <img src="/images/brand/gradey-icon.png" alt="" width={32} height={32} className="object-fit-contain" />
        </span>
      </div>
      <div className="glance-bars">
        {bars.map(([h, bg], idx) => (
          <div key={idx} style={{ height: `${h}%`, background: bg }} />
        ))}
      </div>
      <div className="d-flex align-items-center justify-content-between small">
        <span className="fw-medium text-primary-emphasis">{tr('Strong momentum')}</span>
        <span className="fw-semibold text-success">+2.4%</span>
      </div>
    </div>
  )
}

export function XpChip() {
  return (
    <div className="xp-chip d-flex align-items-center gap-2 px-3 py-2">
      <span className="icon-tile icon-tile-sm bg-dark">
        <img alt="" width={16} height={16} src="/assets/872f1ad3fed33944.svg" />
      </span>
      <div className="small lh-sm">
        <p className="fw-bold">{tr('720 XP')}</p>
        <p className="text-primary-emphasis">{tr('Level 7')}</p>
      </div>
    </div>
  )
}
