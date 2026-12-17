export const CLOUD_MS = 750

/** Cloud curtains from the "Cloud transition" frame: closed covers the screen, open parks them off-canvas. */
export default function CloudCurtain({ closed }: { closed: boolean }) {
  const ease = 'cubic-bezier(0.7, 0, 0.25, 1)'
  const base = 'pointer-events-none fixed top-[-100px] h-[calc(100dvh+200px)] w-[65.28vw] will-change-transform'
  return (
    <div className={`fixed inset-0 z-[100] ${closed ? 'pointer-events-auto' : 'pointer-events-none'}`} aria-hidden>
      <div
        className={`${base} left-[-8.33vw]`}
        style={{ transform: closed ? 'translateX(0)' : 'translateX(-68.1vw)', transition: `transform ${CLOUD_MS}ms ${ease}` }}
      >
        <div className="absolute inset-[-5.17%_0_-8.62%_0]">
          <img alt="" className="block size-full max-w-none" src="/assets/b71e4.svg" />
        </div>
      </div>
      <div
        className={`${base} left-[43.06vw]`}
        style={{ transform: closed ? 'translateX(0)' : 'translateX(68.1vw)', transition: `transform ${CLOUD_MS}ms ${ease}` }}
      >
        <div className="absolute inset-[-5.17%_0_-8.62%_0]">
          <img alt="" className="block size-full max-w-none" src="/assets/27bfc.svg" />
        </div>
      </div>
    </div>
  )
}
