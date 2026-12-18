export const CLOUD_MS = 620

export default function CloudCurtain({ closed }: { closed: boolean }) {
  const ease = 'cubic-bezier(0.65, 0, 0.25, 1)'
  const slide = (dx: string) => ({
    transform: closed ? 'translateX(0) scale(1)' : `translateX(${dx}) scale(1.03)`,
    opacity: closed ? 1 : 0.92,
    transition: `transform ${CLOUD_MS}ms ${ease}, opacity ${CLOUD_MS}ms ease`,
  })
  return (
    <div className={`cloud-curtain ${closed ? 'pe-auto' : 'pe-none'}`} aria-hidden>
      <div className="cloud-veil" style={{ opacity: closed ? 1 : 0 }} />
      <div className="cloud-bank" style={{ left: '-8.33vw', ...slide('-69vw') }}>
        <img alt="" src="/assets/b71e4.svg" />
      </div>
      <div className="cloud-bank" style={{ left: '43.06vw', ...slide('69vw') }}>
        <img alt="" src="/assets/27bfc.svg" />
      </div>
    </div>
  )
}
