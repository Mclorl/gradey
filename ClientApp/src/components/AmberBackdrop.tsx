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
    <div ref={ref} aria-hidden className="pointer-events-none absolute" style={{ width: w, height: h, ...pos }}>
      {children}
    </div>
  )
}

export function AmberLayers({ offsetX = 0 }: { offsetX?: number }) {
  return (
    <div
      className="absolute top-0 h-[960px] w-[1440px] overflow-clip"
      style={{
        left: offsetX,
        backgroundImage: 'linear-gradient(125deg, rgb(255, 198, 76) 8%, rgb(246, 160, 22) 88%)',
      }}
    >
      <div className="anim-drift-cream absolute left-[-700px] top-[40px] flex h-[1456px] w-[2202px] items-center justify-center">
        <div className="flex-none" style={{ transform: 'matrix(0.9205, 0.3907, -0.3907, 0.9205, 0, 0)' }}>
          <div className="relative h-[690px] w-[2100px]">
            <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/a9e9770483d3b617.svg" />
          </div>
        </div>
      </div>
      <div className="anim-drift-golden absolute left-[-450px] top-[165px] flex h-[1216px] w-[1986px] items-center justify-center">
        <div className="flex-none" style={{ transform: 'matrix(0.9781, -0.2079, 0.2079, 0.9781, 0, 0)' }}>
          <div className="anim-spin-golden relative h-[850px] w-[1850px]">
            <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/52b785f0843ebb62.svg" />
          </div>
        </div>
      </div>
      <div className="anim-drift-amber absolute left-[142px] top-[-360px] flex h-[1310px] w-[1773px] items-center justify-center">
        <div className="flex-none" style={{ transform: 'matrix(0.9781, 0.2079, -0.2079, 0.9781, 0, 0)' }}>
          <div className="relative h-[1000px] w-[1600px]">
            <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/8c29badbd8b244f6.svg" />
          </div>
        </div>
      </div>
      <div className="anim-drift-halo absolute left-[820px] top-[180px] h-[880px] w-[850px]">
        <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/8b157c376d2540b1.svg" />
      </div>
    </div>
  )
}

export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <img
      src="/images/brand/gradey-wordmark.png"
      alt="Gradey"
      className={`h-10 w-auto select-none object-contain sm:h-11 ${className}`}
    />
  )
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
    <div
      className={`relative rounded-[26px] border border-[#fff6df]/90 shadow-[0_22px_36px_-10px_rgba(149,96,20,0.28)] ${
        compact ? 'w-[300px] p-5' : 'w-[340px] p-6'
      }`}
      style={{
        backgroundImage: 'linear-gradient(120deg, rgba(255, 243, 212, 0.94) 8%, rgba(255, 213, 134, 0.96) 95%)',
      }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#846232]">Overall Grade</p>
          <p className="mt-1 text-[48px] font-bold leading-none tracking-[-0.04em] tabular-nums text-[#2c293e]">89.2</p>
        </div>
        <div className="flex size-12 items-center justify-center rounded-2xl bg-[#f77d31] shadow-sm">
          <img src="/images/brand/gradey-icon.png" alt="" className="size-8 object-contain" />
        </div>
      </div>
      <div className="mt-6 flex h-[96px] items-end gap-2">
        {bars.map(([h, bg], idx) => (
          <div key={idx} className="flex-1 rounded-lg" style={{ height: `${h}%`, background: bg }} />
        ))}
      </div>
      <div className="mt-4 flex items-center justify-between text-[12px]">
        <span className="font-medium text-[#7c5c31]">Strong momentum</span>
        <span className="font-semibold text-[#286947]">+2.4%</span>
      </div>
    </div>
  )
}

export function XpChip() {
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-[#fff9e8]/90 bg-[#fff2d2]/95 px-3.5 py-2.5 shadow-[0_12px_22px_rgba(148,96,24,0.2)]">
      <div className="flex size-9 items-center justify-center rounded-xl bg-[#2c293e]">
        <img alt="" className="size-4" src="/assets/872f1ad3fed33944.svg" />
      </div>
      <div className="leading-tight">
        <p className="text-[12.5px] font-bold tabular-nums text-[#2c293e]">720 XP</p>
        <p className="text-[10.5px] font-medium text-[#7f6236]">Level 7</p>
      </div>
    </div>
  )
}
