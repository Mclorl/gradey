import { useLayoutEffect, useRef, useState, type ReactNode } from 'react'

/** Fixed-size design stage scaled to cover its parent (decorative layers only). */
export function Stage({ w, h, children, anchor = 'center' }: { w: number; h: number; children: ReactNode; anchor?: 'center' | 'top-left' }) {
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
  const pos = anchor === 'center' ? { left: '50%', top: '50%', transform: `translate(-50%, -50%) scale(${s})` } : { left: 0, top: 0, transform: `scale(${s})`, transformOrigin: '0 0' }
  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute" style={{ width: w, height: h, ...pos }}>
      {children}
    </div>
  )
}

/** "Flowing amber background" — gradient + four drifting light blobs, in 1440×960 design space. */
export function AmberLayers({ offsetX = 0 }: { offsetX?: number }) {
  return (
    <div className="absolute top-0 h-[960px] w-[1440px] overflow-clip" style={{ left: offsetX, backgroundImage: 'linear-gradient(125.21759261327529deg, rgb(255, 198, 76) 8%, rgb(246, 160, 22) 88%)' }}>
      <div className="anim-drift-cream absolute left-[-699.6px] top-[40px] flex h-[1455.684px] w-[2202.665px] items-center justify-center">
        <div className="flex-none" style={{ transform: 'matrix(0.9205048680305481, 0.3907311260700226, -0.3907311260700226, 0.9205048680305481, 0, 0)' }}>
          <div className="relative h-[690px] w-[2100px]">
            <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/a9e9770483d3b617.svg" />
          </div>
        </div>
      </div>
      <div className="anim-drift-golden absolute left-[-450px] top-[165.36px] flex h-[1216.062px] w-[1986.298px] items-center justify-center">
        <div className="flex-none" style={{ transform: 'matrix(0.9781476259231567, -0.2079116851091385, 0.2079116851091385, 0.9781476259231567, 0, 0)' }}>
          <div className="anim-spin-golden relative h-[850px] w-[1850px]">
            <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/52b785f0843ebb62.svg" />
          </div>
        </div>
      </div>
      <div className="anim-drift-amber absolute left-[142.09px] top-[-360px] flex h-[1310.806px] w-[1772.948px] items-center justify-center">
        <div className="flex-none" style={{ transform: 'matrix(0.9781476259231567, 0.2079116851091385, -0.2079116851091385, 0.9781476259231567, 0, 0)' }}>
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

/** Brand wordmark crop used across the design. */
export function Wordmark({ className = '' }: { className?: string }) {
  return (
    <div className={`relative h-[52.749px] w-[178.985px] rounded-[8px] opacity-85 ${className}`}>
      <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[8px]">
        <img alt="Gradey" className="absolute left-[-67.41%] top-[-183.39%] h-[489.86%] w-[256.65%] max-w-none" src="/assets/66b292bc0b29919b.png" />
      </div>
    </div>
  )
}

/** "Progress at a glance" — orbit rings + Overall grade card (470×420, unrotated). */
export function ProgressGlance() {
  const bars: [number, number, number, string][] = [
    [25, 193, 38, '#d6ab5f80'],
    [63, 183, 48, '#d6ab5f80'],
    [101, 186, 45, '#d6ab5f80'],
    [139, 165, 66, '#d6ab5f80'],
    [177, 169, 62, '#d6ab5f80'],
    [215, 147, 84, '#d6ab5f80'],
    [253, 153, 78, '#f77d31'],
    [291, 131, 100, '#f77d31'],
  ]
  return (
    <div className="relative h-[420px] w-[470px]">
      <div className="absolute left-[8px] top-0 size-[430px]">
        <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/3469b326e706a720.svg" />
      </div>
      <div className="absolute left-[53px] top-[45px] size-[340px]">
        <img alt="" className="absolute inset-0 block size-full max-w-none" height="340" width="340" src="/assets/b880b86b086bd9c9.png" />
      </div>
      <div className="absolute left-[361px] top-[58px] size-[8px]">
        <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/b30d99bea1b015ac.svg" />
      </div>
      <div className="absolute left-[57px] top-[61.68px] flex h-[311.915px] w-[364.907px] items-center justify-center">
        <div className="flex-none -rotate-3">
          <div className="relative h-[294px] w-[350px] rounded-[28px] border border-[#fff6dfd9] drop-shadow-[0px_22px_20px_#9560142b]" style={{ backgroundImage: 'linear-gradient(112.79059108092294deg, rgba(255, 240, 203, 0.9) 8.6957%, rgba(255, 209, 123, 0.96) 95.652%)' }}>
            <p className="font-inter-semibold absolute left-[25px] top-[30px] whitespace-nowrap text-[10px] tracking-[1.5px] text-[#846232]">OVERALL GRADE</p>
            <p className="font-inter-semibold absolute left-[23px] top-[51px] whitespace-nowrap text-[54px] tracking-[-2.5px] text-[#2c293e]">89.2</p>
            <div className="absolute left-[273px] top-[25px] size-[49px] rounded-[15px] bg-[#f77d31]" />
            {bars.map(([l, t, hh, c]) => (
              <div key={l} className="absolute w-[26px] rounded-[9px]" style={{ left: l, top: t, height: hh, background: c }} />
            ))}
            <p className="font-inter-medium absolute left-[25px] top-[253px] whitespace-nowrap text-[11px] text-[#7c5c31]">Strong momentum</p>
            <p className="font-inter-semibold absolute left-[215px] top-[253px] whitespace-nowrap text-[12px] text-[#287b66]">+2.4%</p>
            <div className="absolute left-[243.77px] top-[10.59px] flex h-[92.139px] w-[99.337px] items-center justify-center">
              <div className="flex-none rotate-[-1.69deg]">
                <div className="relative h-[89.328px] w-[96.749px] rounded-[8px]">
                  <div className="pointer-events-none absolute inset-0 overflow-hidden rounded-[8px]">
                    <img alt="" className="absolute left-[-211.19%] top-[-183.39%] h-[489.86%] w-[804.07%] max-w-none" src="/assets/66b292bc0b29919b.png" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/** "Experience and level" chip (121×58, unrotated). */
export function XpChip() {
  return (
    <div className="relative h-[58px] w-[121px] rounded-[17px] border border-[#fff9e8f2] bg-[#fff0cbe6] opacity-85 drop-shadow-[0px_9px_12.5px_#94601821]">
      <div className="absolute left-[11px] top-[11px] size-[34px] rounded-[10px] bg-[#2c293e]">
        <div className="absolute left-[8px] top-[8px] size-[18px]">
          <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/872f1ad3fed33944.svg" />
        </div>
      </div>
      <p className="font-inter-semibold absolute left-[57px] top-[13px] whitespace-nowrap text-[12px] text-[#383047]">720 XP</p>
      <p className="font-inter-regular absolute left-[57px] top-[31px] whitespace-nowrap text-[10px] text-[#7f6236]">Level 7</p>
    </div>
  )
}
