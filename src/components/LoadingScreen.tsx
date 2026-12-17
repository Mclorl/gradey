import { useState } from 'react'
import { AmberLayers, Stage, Wordmark } from './AmberBackdrop'

/** "Loading screen var 1/2": amber backdrop, mascot, progress bar. */
export default function LoadingScreen({ duration, leaving }: { duration: number; leaving: boolean }) {
  // Alternate between the G-block mascot (var 1) and the jumping sprite (var 2).
  const [variant] = useState(() => (Math.random() < 0.5 ? 1 : 2))
  return (
    <div role="status" aria-live="polite" className={`fixed inset-0 z-[110] flex flex-col overflow-hidden bg-white transition-opacity duration-500 ${leaving ? 'pointer-events-none opacity-0' : 'opacity-100'}`}>
      <div className="absolute inset-0 overflow-hidden">
        <Stage w={1440} h={960}>
          <AmberLayers />
        </Stage>
      </div>
      <header className="relative z-10 flex h-[96px] shrink-0 items-center justify-center bg-[#fff3d1]">
        <Wordmark />
      </header>
      <main className="relative flex flex-1 flex-col items-center justify-center px-5 pb-10">
        <div className="relative h-[224px] w-[160px]">
          {variant === 1 ? (
            <div className="absolute left-[4px] top-[34.78px] h-[196.5px] w-[152px]">
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <img alt="" className="pixelated absolute left-0 top-[-8.19%] h-full w-[90.2%] max-w-none" src="/assets/923484e6d8bfe31d.png" />
              </div>
            </div>
          ) : (
            <div className="absolute left-0 top-[-8px] h-[220px] w-[160px]">
              <img alt="" className="pixelated pointer-events-none absolute inset-0 size-full max-w-none object-cover" src="/assets/011abf89158681c1.png" />
            </div>
          )}
        </div>
        <p className="font-inter-bold w-full max-w-[560px] text-center text-[30px] leading-[57px] text-[#2c293e] sm:text-[38px]">Getting things ready…</p>
        <p className="font-inter-regular mt-[9px] w-full max-w-[560px] text-center text-[16px] leading-[24px] text-[#64543f]">Hang on tight! Almost there!</p>
        <div className="relative mt-[34px] h-[8px] w-[min(320px,80vw)] overflow-clip rounded-[4px] bg-[#ffe9ad]">
          <div className="absolute left-0 top-0 h-[8px] rounded-[4px] bg-[#2c293e]" style={{ animation: `loading-fill ${duration}ms cubic-bezier(0.3, 0.1, 0.3, 1) forwards` }} />
        </div>
        <p className="font-inter-medium mt-[24px] w-full max-w-[560px] text-center text-[13px] leading-[19.5px] text-[#64543f]">Loading your learning space</p>
      </main>
      <p className="font-inter-bold relative pb-[62px] text-center text-[14px] leading-[21px] text-[#64543f] opacity-55">Gradey® 2026</p>
    </div>
  )
}
