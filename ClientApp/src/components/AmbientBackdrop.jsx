import React from 'react';

export default function AmbientBackdrop({ className = '' }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden gradey-golden-bg ${className}`}
    >
      {/* Diagonal warm pale-yellow glow sweep */}
      <div
        className="animate-orb-a absolute -left-[30%] top-[4%] h-[72%] w-[146%] origin-top-left rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(254, 249, 195, 0.92) 0%, rgba(254, 249, 195, 0.66) 45%, rgba(254, 249, 195, 0) 74%)',
        }}
      />
      {/* Bottom-left buttery amber glow */}
      <div
        className="animate-orb-b absolute -left-[31%] top-[55%] h-[88%] w-[128%] origin-top-left rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(253, 230, 138, 0.85) 0%, rgba(253, 230, 138, 0.58) 45%, rgba(253, 230, 138, 0) 72%)',
        }}
      />
      {/* Top-right golden orange depth orb */}
      <div
        className="animate-orb-c absolute left-[24%] -top-[36%] h-[104%] w-[112%] origin-top-left rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(245, 158, 11, 0.62) 0%, rgba(245, 158, 11, 0.36) 45%, rgba(245, 158, 11, 0) 72%)',
        }}
      />
      {/* Right-center soft peach highlight */}
      <div
        className="animate-orb-d absolute left-[56%] top-[18%] h-[90%] w-[60%] rounded-full"
        style={{
          background:
            'radial-gradient(ellipse at center, rgba(254, 215, 170, 0.72) 0%, rgba(254, 215, 170, 0.45) 45%, rgba(254, 215, 170, 0) 72%)',
        }}
      />
    </div>
  );
}
