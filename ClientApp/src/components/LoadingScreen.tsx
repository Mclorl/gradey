import { useState } from 'react'
import { AmberLayers, Stage, Wordmark } from './AmberBackdrop'

export default function LoadingScreen({
  duration,
  leaving,
  forcedVariant,
}: {
  duration: number
  leaving: boolean
  forcedVariant?: number | null
}) {
  const [variant] = useState(() => (forcedVariant === 1 || forcedVariant === 2 ? forcedVariant : Math.random() < 0.5 ? 1 : 2))

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed inset-0 z-[110] flex flex-col overflow-hidden bg-[#fffbf2] transition-opacity duration-400 ${
        leaving ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
    >
      <div className="absolute inset-0 overflow-hidden">
        <Stage w={1440} h={960}>
          <AmberLayers />
        </Stage>
      </div>
      <header className="relative z-10 flex h-20 shrink-0 items-center justify-center border-b border-[#e8d2a6]/70 bg-[#fff3d1]/95">
        <Wordmark />
      </header>
      <main className="anim-stagger relative z-10 flex flex-1 flex-col items-center justify-center px-5 pb-10 text-center">
        <div className="relative flex h-44 w-44 items-center justify-center">
          <span
            aria-hidden
            className="pointer-events-none absolute size-36 rounded-full bg-[#ffd470]/45 blur-2xl"
            style={{ animation: 'glow-pulse 2.6s ease-in-out infinite' }}
          />
          <img
            alt=""
            className="pixelated relative max-h-40 w-auto object-contain drop-shadow-[0_14px_22px_rgba(94,66,42,0.22)]"
            src={variant === 1 ? '/images/loading/gradey-bounce.gif' : '/images/loading/character-jump.gif'}
          />
        </div>
        <h2 className="mt-2 text-[28px] font-bold tracking-[-0.025em] text-[#2c293e] sm:text-[34px]">
          Getting things ready…
        </h2>
        <p className="mt-1.5 text-[15px] text-[#5e4d37]">Hang on tight, your learning space is loading.</p>
        <div className="relative mt-7 h-2.5 w-[min(320px,80vw)] overflow-hidden rounded-full border border-[#e3c783] bg-[#ffe9ad] shadow-inner">
          <div
            className="gradey-bar-sheen absolute inset-y-0 left-0 rounded-full bg-[#2c293e]"
            style={{ animation: `loading-fill ${duration}ms cubic-bezier(0.22, 0.1, 0.25, 1) forwards` }}
          />
        </div>
        <p className="mt-4 text-[12.5px] font-medium text-[#64543f]">Preparing tracks, grades &amp; daily quests</p>
      </main>
      <p className="relative z-10 pb-8 text-center text-[12px] font-semibold text-[#64543f]/65">Gradey® 2026</p>
    </div>
  )
}
