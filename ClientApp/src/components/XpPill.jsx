import React from 'react';

export default function XpPill({ xp = '720 XP', level = 'Level 7', className = '' }) {
  return (
    <div
      className={`inline-flex items-center gap-3 rounded-[18px] border border-[#FFF8E3]/80 bg-[#FCEBC1]/95 px-4 py-3 shadow-[0_14px_30px_rgba(148,96,24,0.16)] backdrop-blur-sm ${className}`}
    >
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#28263B] shadow-inner">
        <img
          src="/images/landing/xp-sparkle.svg"
          alt=""
          className="h-5 w-5"
        />
      </div>
      <div className="leading-tight">
        <div className="text-[13px] font-bold text-[#272537]">{xp}</div>
        <div className="text-[11px] font-medium text-[#7C694D]">{level}</div>
      </div>
    </div>
  );
}
