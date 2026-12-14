export const CLOUD_MS = 620

export default function CloudCurtain({ closed }: { closed: boolean }) {
  const ease = 'cubic-bezier(0.65, 0, 0.25, 1)'
  const base = 'pointer-events-none fixed top-[-100px] h-[calc(100dvh+200px)] w-[65.28vw] will-change-transform'
  return (
    <div className={`fixed inset-0 z-[100] ${closed ? 'pointer-events-auto' : 'pointer-events-none'}`} aria-hidden>
      <div
        className="pointer-events-none fixed inset-0 bg-[#fff3d1]/45 backdrop-blur-[2px] transition-opacity duration-400"
        style={{ opacity: closed ? 1 : 0 }}
      />
      <div
        className={`${base} left-[-8.33vw]`}
        style={{
          transform: closed ? 'translateX(0) scale(1)' : 'translateX(-69vw) scale(1.03)',
          opacity: closed ? 1 : 0.92,
          transition: `transform ${CLOUD_MS}ms ${ease}, opacity ${CLOUD_MS}ms ease`,
        }}
      >
        <div className="absolute inset-[-5.17%_0_-8.62%_0] drop-shadow-[0_12px_30px_rgba(94,66,42,0.18)]">
          <img alt="" className="block size-full max-w-none" src="/assets/b71e4.svg" />
        </div>
      </div>
      <div
        className={`${base} left-[43.06vw]`}
        style={{
          transform: closed ? 'translateX(0) scale(1)' : 'translateX(69vw) scale(1.03)',
          opacity: closed ? 1 : 0.92,
          transition: `transform ${CLOUD_MS}ms ${ease}, opacity ${CLOUD_MS}ms ease`,
        }}
      >
        <div className="absolute inset-[-5.17%_0_-8.62%_0] drop-shadow-[0_12px_30px_rgba(94,66,42,0.18)]">
          <img alt="" className="block size-full max-w-none" src="/assets/27bfc.svg" />
        </div>
      </div>
    </div>
  )
}
