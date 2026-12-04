import React from 'react';
import AmbientBackdrop from './AmbientBackdrop';

export default function LoadingScreenVar2({
  progress = 40,
  statusText = 'Loading your learning space',
  controls = null,
}) {
  return (
    <div className="min-h-screen w-full flex flex-col overflow-x-hidden bg-[#FFF2D1]">
      {/* Top Cream Header */}
      <header className="relative z-30 h-[84px] sm:h-[96px] w-full bg-[#FFF2D1] flex items-center justify-center px-6 border-b border-[#F2DFB4]/60">
        <a
          href="/"
          className="inline-flex items-center transition-transform duration-200 hover:scale-[1.03]"
          aria-label="Gradey Home"
        >
          <img
            src="/images/brand/gradey-wordmark.png"
            alt="Gradey"
            className="h-11 sm:h-[52px] w-auto object-contain opacity-95"
          />
        </a>
      </header>

      {/* Center Stage */}
      <main className="relative flex-1 min-h-[calc(100vh-96px)] flex flex-col items-center justify-between px-6 py-12 overflow-hidden">
        <AmbientBackdrop />

        <div className="relative z-20 my-auto flex w-full max-w-[560px] flex-col items-center text-center animate-enter">
          {/* Jumping Pixel Character (Loading Screen Var 2) */}
          <div className="h-[214px] flex items-center justify-center">
            <img
              src="/images/loading/character-jump.gif"
              alt="Gradey jumping character"
              className="pixelated h-[210px] w-[156px] object-contain select-none"
            />
          </div>

          <h1 className="mt-2 text-[32px] sm:text-[38px] font-bold leading-tight tracking-[-0.02em] text-[#272537]">
            Getting things ready…
          </h1>

          <p className="mt-2.5 text-[15px] sm:text-base font-normal text-[#5E4E3D]">
            Hang on tight! Almost there!
          </p>

          {/* Animated Progress Bar */}
          <div
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
            className="relative mt-8 h-[8px] w-full max-w-[320px] rounded-full bg-[#FDE7A8] overflow-hidden shadow-inner"
          >
            <div
              className="relative h-full rounded-full bg-[#2A253E] transition-[width] duration-150 ease-out overflow-hidden"
              style={{ width: `${Math.min(100, Math.max(8, progress))}%` }}
            >
              <div className="animate-progress-shimmer absolute inset-y-0 w-1/2 bg-gradient-to-r from-transparent via-white/30 to-transparent" />
            </div>
          </div>

          <p className="mt-5 text-xs font-medium tracking-wide text-[#5E4E3D]">
            {statusText}
          </p>

          {controls}
        </div>

        <footer className="relative z-20 mt-8 text-center">
          <p className="text-sm font-bold text-[#6E5B43]/65">Gradey® 2026</p>
        </footer>
      </main>
    </div>
  );
}
