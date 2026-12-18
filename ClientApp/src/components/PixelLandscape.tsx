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

function Layer({ src, inset, className = '' }: { src: string; inset: string; className?: string }) {
  return (
    <div className={`position-absolute ${className}`} style={{ inset }}>
      <img alt="" className="d-block w-100 h-100" src={src} />
    </div>
  )
}

export default function PixelLandscape({ a, opacity = 1 }: { a: LandscapeAssets; opacity?: number }) {
  return (
    <div aria-hidden className="pixel-landscape" style={{ opacity }}>
      <Layer src={a.frame} inset="0" />
      <Layer src={a.distantHills} inset="52.98% 0 0 0" className="anim-sway-4" />
      <Layer src={a.nearHills} inset="77.43% 0 0 0" className="anim-sway-8" />
      <Layer src={a.trail} inset="74.92% 7.3% 0 40.34%" />
      <Layer src={a.clouds} inset="12.54% 0.64% 56.11% 54.29%" className="anim-sway-14" />
      <Layer src={a.castle} inset="44.83% 4.29% 20.38% 87.98%" />
      <Layer src={a.trees} inset={a.treesInset ?? '60.5% 0.21% 0 57.51%'} />
      <Layer src={a.flags[0]} inset="79.94% 29.72% 11.6% 67.81%" />
      <Layer src={a.flags[1]} inset="73.04% 18.35% 18.5% 79.18%" />
      <Layer src={a.flags[2]} inset="67.71% 11.91% 23.82% 85.62%" />
    </div>
  )
}
