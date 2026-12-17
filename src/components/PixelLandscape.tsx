/** "Gradey pixel landscape · motion background": layered scenery with gentle parallax. */
export interface LandscapeAssets {
  frame: string
  distantHills: string
  nearHills: string
  trail: string
  clouds: string
  castle: string
  trees: string
  flags: [string, string, string]
  coins: [string, string, string]
  treesInset?: string
}

export const HOME_LANDSCAPE: LandscapeAssets = {
  frame: '/assets/67786b1f4a8501be.svg',
  distantHills: '/assets/feac139096a2d7c9.svg',
  nearHills: '/assets/9553ab018b7bf406.svg',
  trail: '/assets/abd4bee3712c5e01.svg',
  clouds: '/assets/80b4a640a5cc70dc.svg',
  castle: '/assets/062315124f1538db.svg',
  trees: '/assets/712128f95dbfb065.svg',
  flags: ['/assets/fd7dbb175e278f13.svg', '/assets/eefe1fb1026096ee.svg', '/assets/cf20b2568bba0b13.svg'],
  coins: ['/assets/a2886ce02cf39ac7.svg', '/assets/288d6b5edb5fb013.svg', '/assets/37d4e13d67598d1c.svg'],
}

export const ABOUT_LANDSCAPE: LandscapeAssets = {
  frame: '/assets/6f763bb02a859338.svg',
  distantHills: '/assets/d1b41aea8bd5e84b.svg',
  nearHills: '/assets/c3ad3e5e1c6b69e0.svg',
  trail: '/assets/8ac58ea3d041806d.svg',
  clouds: '/assets/58fb6ea245885352.svg',
  castle: '/assets/56ea5d625e73c2b9.svg',
  trees: '/assets/fa9e5f68a320a646.svg',
  flags: ['/assets/c27026c0e36dc445.svg', '/assets/a2413582bc944c68.svg', '/assets/18721a74b9d08579.svg'],
  coins: ['/assets/376b2e04bd30914e.svg', '/assets/2584d9b9f8f91491.svg', '/assets/3cb495c53869e9e3.svg'],
  treesInset: '60.5% -14.25% 0 57.51%',
}

const Img = ({ src }: { src: string }) => <img alt="" className="absolute inset-0 block size-full max-w-none" src={src} />

/** Fills its (relatively positioned) parent; `coinBox` is the coin group's size in px. */
export default function PixelLandscape({ a, coinBox }: { a: LandscapeAssets; coinBox: { w: number; h: number } }) {
  const { w, h } = coinBox
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-clip">
      <Img src={a.frame} />
      <div className="anim-sway-4 absolute inset-[52.98%_0_0_0]">
        <Img src={a.distantHills} />
      </div>
      <div className="anim-sway-8 absolute inset-[77.43%_0_0_0]">
        <Img src={a.nearHills} />
      </div>
      <div className="absolute inset-[74.92%_7.3%_0_40.34%]">
        <Img src={a.trail} />
      </div>
      <div className="anim-sway-14 absolute inset-[12.54%_0.64%_56.11%_54.29%]">
        <Img src={a.clouds} />
      </div>
      <div className="absolute inset-[44.83%_4.29%_20.38%_87.98%]">
        <Img src={a.castle} />
      </div>
      <div className="absolute" style={{ inset: a.treesInset ?? '60.5% 0.21% 0 57.51%' }}>
        <Img src={a.trees} />
      </div>
      <div className="absolute inset-[79.94%_29.72%_11.6%_67.81%]">
        <Img src={a.flags[0]} />
      </div>
      <div className="absolute inset-[73.04%_18.35%_18.5%_79.18%]">
        <Img src={a.flags[1]} />
      </div>
      <div className="absolute inset-[67.71%_11.91%_23.82%_85.62%]">
        <Img src={a.flags[2]} />
      </div>
      <div className="absolute inset-[75.86%_7.94%_4.7%_63.3%] overflow-visible" style={{ width: w, height: h }}>
        <div className="anim-coin-bob relative size-full">
          <div className="absolute" style={{ inset: `calc(84.64% - ${0.395 * h}px) calc(34.98% + ${0.5905 * w}px) calc(9.09% + ${0.1349 * h}px) calc(63.3% - ${0.633 * w}px)` }}>
            <Img src={a.coins[0]} />
          </div>
          <div className="absolute" style={{ inset: `calc(75.86% - ${0.7587 * h}px) calc(21.24% + ${0.2502 * w}px) calc(17.87% + ${0.4987 * h}px) calc(77.04% - ${0.2928 * w}px)` }}>
            <Img src={a.coins[1]} />
          </div>
          <div className="absolute" style={{ inset: `calc(89.03% - ${0.2129 * h}px) calc(7.94% - ${0.0794 * w}px) calc(4.7% - ${0.047 * h}px) calc(90.34% + ${0.0369 * w}px)` }}>
            <Img src={a.coins[2]} />
          </div>
        </div>
      </div>
    </div>
  )
}
