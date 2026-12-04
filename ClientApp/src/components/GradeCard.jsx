import React from 'react';

const BARS = [
  { height: 26, active: false },
  { height: 36, active: false },
  { height: 34, active: false },
  { height: 50, active: false },
  { height: 52, active: false },
  { height: 70, active: false },
  { height: 72, active: true, strong: false },
  { height: 92, active: true, strong: true },
];

export default function GradeCard({
  grade = '89.2',
  momentum = 'Strong momentum',
  delta = '+2.4%',
  showOrbit = true,
  className = '',
  compact = false,
}) {
  return (
    <div className={`relative select-none ${className}`}>
      {showOrbit && (
        <div
          aria-hidden="true"
          className="animate-orbit-spin pointer-events-none absolute -inset-10 rounded-full border border-[#FFF6D6]/40"
        >
          <img
            src="/images/landing/orbit-dot.svg"
            alt=""
            className="absolute -top-1 left-1/2 h-2.5 w-2.5 -translate-x-1/2"
          />
        </div>
      )}

      <div
        className={`relative rounded-[24px] border border-[#FFF6DA]/70 shadow-[0_24px_50px_rgba(148,96,24,0.18)] backdrop-blur-[2px] ${
          compact ? 'w-[300px] sm:w-[325px] p-5' : 'w-[340px] sm:w-[375px] p-6'
        }`}
        style={{
          background:
            'linear-gradient(155deg, rgba(255, 237, 194, 0.94) 0%, rgba(252, 221, 160, 0.90) 60%, rgba(248, 210, 140, 0.88) 100%)',
        }}
      >
        {/* Top row: label + grade + orange G-star badge */}
        <div className="flex items-start justify-between">
          <div>
            <p className="text-[10px] font-semibold tracking-[0.14em] text-[#6B5A45] uppercase">
              OVERALL GRADE
            </p>
            <p
              className={`mt-1 font-extrabold tracking-tight text-[#272537] tabular-nums ${
                compact ? 'text-[40px] leading-none' : 'text-[46px] leading-none'
              }`}
            >
              {grade}
            </p>
          </div>
          <img
            src="/images/brand/gradey-icon.png"
            alt="Gradey"
            className={`object-contain drop-shadow-[0_6px_12px_rgba(234,98,20,0.28)] ${
              compact ? 'h-16 w-16' : 'h-[76px] w-[76px]'
            }`}
          />
        </div>

        {/* 8 Ascending bars */}
        <div
          className={`mt-6 flex items-end justify-between gap-2.5 ${
            compact ? 'h-[88px]' : 'h-[104px]'
          }`}
        >
          {BARS.map((bar, idx) => (
            <div
              key={idx}
              className="animate-bar-rise flex-1 rounded-t-[8px] rounded-b-[6px]"
              style={{
                height: `${bar.height}%`,
                animationDelay: `${idx * 45}ms`,
                background: bar.active
                  ? bar.strong
                    ? 'linear-gradient(180deg, #F46A1F 0%, #EA5C1B 100%)'
                    : 'linear-gradient(180deg, #F57C2B 0%, #EE6722 100%)'
                  : 'linear-gradient(180deg, rgba(220, 187, 132, 0.92) 0%, rgba(212, 178, 121, 0.88) 100%)',
              }}
            />
          ))}
        </div>

        {/* Bottom stats */}
        <div className="mt-5 flex items-center justify-between text-xs font-medium">
          <span className="text-[#69563D]">{momentum}</span>
          <span className="font-semibold text-[#1B8A6B]">{delta}</span>
        </div>
      </div>
    </div>
  );
}
