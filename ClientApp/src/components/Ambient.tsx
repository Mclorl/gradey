import { useMemo, type CSSProperties } from 'react'

/** One background pixel = 7.5 world px (192px art stretched to 1440). */
const U = 7.5

function rng(seed: number) {
  return () => {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const css = (v: Record<string, string | number>) => v as CSSProperties

/* ------------------------------------------------------------------ */
/* Map themes: same motion everywhere, recoloured per map              */
/* ------------------------------------------------------------------ */

export type AmbientTheme = 'meadow' | 'frost' | 'ember' | 'cosmic'
interface ThemeSpec {
  window: string
  throne: string
  mote: string
  streak: string
  shimmer: string
  wave: [string, string]
  sparkle: string
  leaves: string[]
  fly: [string, string]
  /** outline, base, light, shade base, shade light, trunk, trunk light */
  tree: [string, string, string, string, string, string, string]
  tumble: boolean
  fish: boolean
  ring: string
  birds: [string, string]
  cloud: [string, string]
  cloudOpacity: number
  extra: null | 'snow' | 'embers' | 'stars'
}
const THEMES: Record<AmbientTheme, ThemeSpec> = {
  meadow: {
    window: 'rgba(255,246,214,0.55)', throne: 'rgba(255,205,82,0.45)', mote: '#ffe9b0', streak: '#fff1d2', shimmer: 'rgba(255,255,255,0.09)',
    wave: ['#e8f6ff', '#ffffff'], sparkle: '#ffffff', leaves: ['#8cc75a', '#e0b84a', '#5fae4f', '#c98a3a'], fly: ['#fff6a8', 'rgba(255,240,140,0.7)'],
    tree: ['#173823', '#2f6e3b', '#46934d', '#2a6136', '#3b8143', '#5a3a22', '#7a5130'], tumble: true, fish: true, ring: '#ffffff',
    birds: ['#ffffff', '#1f2b33'], cloud: ['#ffffff', '#dbe4ef'], cloudOpacity: 0.9, extra: null,
  },
  frost: {
    window: 'rgba(220,240,255,0.6)', throne: 'rgba(150,215,255,0.5)', mote: '#e6f6ff', streak: '#ffffff', shimmer: 'rgba(255,255,255,0.14)',
    wave: ['#d6f1ff', '#ffffff'], sparkle: '#ffffff', leaves: ['#ffffff', '#e3f4ff'], fly: ['#e9fbff', 'rgba(170,225,255,0.75)'],
    tree: ['#16323a', '#2d5a5e', '#e9f6fb', '#28504f', '#d3ebf3', '#4a3a30', '#6a5242'], tumble: false, fish: true, ring: '#ffffff',
    birds: ['#ffffff', '#2b3d4f'], cloud: ['#ffffff', '#d6e6f2'], cloudOpacity: 0.85, extra: 'snow',
  },
  ember: {
    window: 'rgba(255,150,70,0.6)', throne: 'rgba(255,90,40,0.55)', mote: '#ffb347', streak: '#ffcf8a', shimmer: 'rgba(255,220,120,0.16)',
    wave: ['#ffcf6a', '#fff0a8'], sparkle: '#ffe08a', leaves: ['#ff7a2f', '#ffb347', '#5a4038'], fly: ['#ffcf6a', 'rgba(255,120,40,0.8)'],
    tree: ['#1a0f10', '#4a1d1a', '#8a2f22', '#3a1715', '#6e2a1e', '#2a1a14', '#3d261c'], tumble: false, fish: false, ring: '#ffd27a',
    birds: ['#2a1a1a', '#3b2020'], cloud: ['#5c4a48', '#3e302f'], cloudOpacity: 0.55, extra: 'embers',
  },
  cosmic: {
    window: 'rgba(200,170,255,0.6)', throne: 'rgba(170,120,255,0.55)', mote: '#d9c7ff', streak: '#f3e6ff', shimmer: 'rgba(220,200,255,0.14)',
    wave: ['#cdb8ff', '#ffffff'], sparkle: '#ffffff', leaves: ['#7fe0d0', '#f39ad8', '#b49bff'], fly: ['#9ff5e6', 'rgba(120,240,220,0.75)'],
    tree: ['#0f1f2c', '#1f5a63', '#3fa39a', '#1a4c58', '#33877f', '#3a2a44', '#523a5e'], tumble: false, fish: true, ring: '#e8deff',
    birds: ['#e8e0ff', '#2a2350'], cloud: ['#efe6ff', '#c9b8ef'], cloudOpacity: 0.75, extra: 'stars',
  },
}

/* ------------------------------------------------------------------ */
/* Pixel sprites                                                       */
/* ------------------------------------------------------------------ */

const TREE_ROWS = [2, 4, 6, 4, 6, 8, 10, 6, 8, 10, 12, 14, 8, 10, 12, 14, 16]

function PixelTree({ shade = 0, c }: { shade?: number; c: ThemeSpec['tree'] }) {
  const base = shade ? c[3] : c[1]
  const light = shade ? c[4] : c[2]
  return (
    <svg width={16 * U} height={21 * U} viewBox="0 0 16 21" shapeRendering="crispEdges" className="d-block">
      <rect x={7} y={17} width={2} height={4} fill={c[5]} />
      <rect x={7} y={17} width={1} height={4} fill={c[6]} />
      {TREE_ROWS.map((w, y) => {
        const x = (16 - w) / 2
        return (
          <g key={y}>
            <rect x={x} y={y} width={w} height={1} fill={c[0]} />
            {w > 2 && <rect x={x + 1} y={y} width={w - 2} height={1} fill={base} />}
            {w > 4 && <rect x={x + 1} y={y} width={Math.max(1, Math.floor(w / 3))} height={1} fill={light} />}
          </g>
        )
      })}
    </svg>
  )
}

const WEED = [
  '....####....',
  '..##.#..##..',
  '.#..#.##..#.',
  '.#.#..#.#.#.',
  '#.#.##..#..#',
  '#..#..#.#.##',
  '##.#.#.#..#.',
  '#..##..##.##',
  '.#.#..#.#.#.',
  '.#..##.#..#.',
  '..##..#.##..',
  '....####....',
]

function TumbleweedSprite({ px }: { px: number }) {
  return (
    <svg width={12 * px} height={12 * px} viewBox="0 0 12 12" shapeRendering="crispEdges" className="d-block">
      {WEED.flatMap((row, y) =>
        row.split('').map((c, x) =>
          c === '#' ? <rect key={`${x}-${y}`} x={x} y={y} width={1} height={1} fill={(x + y) % 3 ? '#8a5a2b' : '#b07a3c'} /> : null,
        ),
      )}
    </svg>
  )
}

function PixelCloud({ px, c }: { px: number; c: [string, string] }) {
  return (
    <svg width={32 * px} height={12 * px} viewBox="0 0 32 12" shapeRendering="crispEdges" className="d-block">
      <rect x={8} y={1} width={10} height={5} fill={c[0]} />
      <rect x={18} y={3} width={8} height={4} fill={c[0]} />
      <rect x={4} y={4} width={23} height={4} fill={c[0]} />
      <rect x={1} y={7} width={30} height={3} fill={c[0]} />
      <rect x={2} y={10} width={28} height={1} fill={c[1]} />
      <rect x={9} y={2} width={3} height={1} fill={c[0]} />
    </svg>
  )
}

function PixelBird({ color }: { color: string }) {
  return (
    <svg width={40} height={16} viewBox="0 0 10 4" shapeRendering="crispEdges" className="d-block">
      <g style={{ transformOrigin: '50% 75%', animation: 'flap 0.5s steps(2) infinite' }}>
        <rect x={0} y={0} width={1} height={1} fill={color} />
        <rect x={9} y={0} width={1} height={1} fill={color} />
        <rect x={1} y={1} width={2} height={1} fill={color} />
        <rect x={7} y={1} width={2} height={1} fill={color} />
      </g>
      <rect x={3} y={2} width={4} height={1} fill={color} />
    </svg>
  )
}

function PixelFish() {
  return (
    <svg width={8 * 5} height={4 * 5} viewBox="0 0 8 4" shapeRendering="crispEdges" className="d-block">
      <rect x={1} y={1} width={5} height={2} fill="#f28a3a" />
      <rect x={2} y={0} width={3} height={1} fill="#f6a85c" />
      <rect x={6} y={0} width={2} height={1} fill="#d86a24" />
      <rect x={6} y={3} width={2} height={1} fill="#d86a24" />
      <rect x={2} y={1} width={1} height={1} fill="#1d1a2a" />
    </svg>
  )
}

/* ------------------------------------------------------------------ */
/* Layer beneath the pathway: water, sand, castle light                */
/* ------------------------------------------------------------------ */

export function AmbientUnder({ theme = 'meadow' }: { theme?: AmbientTheme }) {
  const t = THEMES[theme]
  const data = useMemo(() => {
    const r = rng(7)
    const sparkles = Array.from({ length: 54 }, () => ({
      x: r() * 1400,
      y: 2980 + r() * 1260,
      d: 2.4 + r() * 3,
      delay: -r() * 5,
    }))
    const waves = Array.from({ length: 26 }, () => ({
      x: 40 + r() * 1340,
      y: 3280 + r() * 940,
      d: 3.5 + r() * 3,
      delay: -r() * 6,
    }))
    const streaks = Array.from({ length: 16 }, () => ({
      x: r() * 1100,
      y: 1480 + r() * 1350,
      d: 3 + r() * 3,
      delay: -r() * 6,
    }))
    const motes = Array.from({ length: 18 }, () => ({
      x: 240 + r() * 960,
      y: 500 + r() * 800,
      d: 7 + r() * 6,
      delay: -r() * 12,
      dx: `${(r() - 0.5) * 80}px`,
    }))
    return { sparkles, waves, streaks, motes }
  }, [])

  const windows = [
    { x: 520, y: 80, w: 90, h: 170 },
    { x: 855, y: 80, w: 90, h: 170 },
    { x: 70, y: 300, w: 70, h: 210 },
    { x: 1310, y: 300, w: 70, h: 210 },
    { x: 70, y: 620, w: 70, h: 200 },
    { x: 1310, y: 620, w: 70, h: 200 },
  ]

  return (
    <div className="map-layer" aria-hidden>
      {/* Castle: breathing window light, throne glow and drifting dust */}
      {windows.map((w, i) => (
        <div
          key={i}
          className="position-absolute rounded-circle"
          style={{
            left: w.x - w.w * 0.4,
            top: w.y - w.h * 0.2,
            width: w.w * 1.8,
            height: w.h * 1.4,
            background: `radial-gradient(closest-side, ${t.window}, transparent 100%)`,
            animation: `glow-pulse ${3.4 + i * 0.4}s ease-in-out ${-i * 0.7}s infinite`,
          }}
        />
      ))}
      <div
        className="position-absolute rounded-circle"
        style={{
          left: 732 - 260,
          top: 360 - 220,
          width: 520,
          height: 440,
          background: `radial-gradient(closest-side, ${t.throne}, transparent)`,
          animation: 'glow-pulse 3s ease-in-out infinite',
        }}
      />
      {data.motes.map((m, i) => (
        <span
          key={i}
          className="position-absolute"
          style={css({ background: t.mote, left: m.x, top: m.y, width: 6, height: 6, '--dx': m.dx, animation: `float-up ${m.d}s linear ${m.delay}s infinite` })}
        />
      ))}

      {/* Desert: wind-blown sand streaks */}
      {data.streaks.map((s, i) => (
        <span
          key={i}
          className="position-absolute"
          style={{ background: t.streak, left: s.x, top: s.y, width: 64, height: 4, animation: `streak ${s.d}s ease-out ${s.delay}s infinite` }}
        />
      ))}

      {/* Ocean: rolling shimmer, wave crests and glints */}
      <div
        className="position-absolute start-0 end-0"
        style={{
          top: 3260,
          height: 1000,
          backgroundImage:
            `repeating-linear-gradient(100deg, transparent 0 70px, ${t.shimmer} 70px 100px, transparent 100px 160px)`,
          backgroundSize: '480px 100%',
          animation: 'shimmer 7s linear infinite',
          maskImage: 'linear-gradient(to bottom, transparent, black 12%, black 85%, transparent)',
        }}
      />
      {data.waves.map((w, i) => (
        <svg
          key={i}
          width={6 * U}
          height={2 * U}
          viewBox="0 0 6 2"
          shapeRendering="crispEdges"
          className="position-absolute"
          style={{ left: w.x, top: w.y, animation: `wave-drift ${w.d}s ease-in-out ${w.delay}s infinite` }}
        >
          <rect x={0} y={1} width={1} height={1} fill={t.wave[0]} />
          <rect x={1} y={0} width={2} height={1} fill={t.wave[1]} />
          <rect x={3} y={1} width={1} height={1} fill={t.wave[0]} />
          <rect x={4} y={0} width={2} height={1} fill={t.wave[1]} />
        </svg>
      ))}
      {data.sparkles.map((s, i) => (
        <span
          key={i}
          className="position-absolute"
          style={{ background: t.sparkle, left: s.x, top: s.y, width: 15, height: 4, animation: `twinkle ${s.d}s ease-in-out ${s.delay}s infinite` }}
        />
      ))}
    </div>
  )
}

/* ------------------------------------------------------------------ */
/* Layer above the pathway: trees, tumbleweeds, fish, birds, clouds    */
/* ------------------------------------------------------------------ */

const TREES = [
  { x: 6, y: 4700 }, { x: 96, y: 4820 }, { x: -24, y: 5000 }, { x: 52, y: 5420 }, { x: -12, y: 5560 },
  { x: 1336, y: 4640 }, { x: 1262, y: 4780 }, { x: 1356, y: 4980 }, { x: 1300, y: 5480 }, { x: 1374, y: 5600 },
  { x: 150, y: 5760 }, { x: 290, y: 5770 }, { x: 1120, y: 5770 }, { x: 1230, y: 5760 },
]

const TUMBLEWEEDS = [
  { y: 1720, d: 15, delay: -3, px: 6 },
  { y: 2080, d: 12, delay: -9, px: 5 },
  { y: 2470, d: 17, delay: -1, px: 7 },
  { y: 2720, d: 13, delay: -6, px: 5 },
]

const CLOUDS = [
  { y: 1560, d: 120, delay: -20, px: 7.5, rev: false },
  { y: 2240, d: 95, delay: -70, px: 6, rev: true },
  { y: 2900, d: 140, delay: -40, px: 9, rev: false },
  { y: 3520, d: 110, delay: -85, px: 7, rev: true },
  { y: 4120, d: 130, delay: -10, px: 8, rev: false },
  { y: 4560, d: 100, delay: -60, px: 6, rev: true },
  { y: 5180, d: 150, delay: -100, px: 8.5, rev: false },
]

const FLOCKS = [
  { y: 3150, d: 34, delay: -8, color: '#ffffff', rev: false },
  { y: 3980, d: 42, delay: -25, color: '#ffffff', rev: true },
  { y: 4340, d: 30, delay: -14, color: '#1f2b33', rev: false },
  { y: 5020, d: 38, delay: -2, color: '#1f2b33', rev: true },
]

const FISH = [
  { x: 470, y: 3640, d: 8, delay: -1 },
  { x: 940, y: 4010, d: 10, delay: -5 },
  { x: 1180, y: 3880, d: 9, delay: -3 },
]

export function AmbientOver({ theme = 'meadow' }: { theme?: AmbientTheme }) {
  const t = THEMES[theme]
  const data = useMemo(() => {
    const r = rng(42)
    const leaves = Array.from({ length: 16 }, () => ({
      x: 60 + r() * 1320,
      y: 4440 + r() * 900,
      d: 6 + r() * 5,
      delay: -r() * 10,
      dx: `${(r() - 0.5) * 260}px`,
      pick: r(),
    }))
    const flies = Array.from({ length: 20 }, () => ({
      x: 40 + r() * 1360,
      y: 4520 + r() * 1150,
      d: 3 + r() * 4,
      delay: -r() * 6,
    }))
    // Theme extras: snowfall (frost), rising embers (ember), twinkling stars (cosmic)
    const snow = Array.from({ length: 90 }, () => ({ x: r() * 1440, y: r() * 5400, s: 4 + Math.round(r() * 4), d: 7 + r() * 7, delay: -r() * 14, dx: `${(r() - 0.5) * 160}px` }))
    const embers = Array.from({ length: 70 }, () => ({ x: r() * 1440, y: 1500 + r() * 2900, s: 4 + Math.round(r() * 3), d: 4 + r() * 5, delay: -r() * 9, dx: `${(r() - 0.5) * 120}px`, hot: r() > 0.5 }))
    const stars = Array.from({ length: 80 }, () => ({ x: r() * 1440, y: 2950 + r() * 1350, s: 3 + Math.round(r() * 4), d: 1.8 + r() * 3, delay: -r() * 5 }))
    return { leaves, flies, snow, embers, stars }
  }, [])

  return (
    <div className="map-layer overflow-hidden" aria-hidden>
      {/* Forest: swaying pines */}
      {TREES.map((tr, i) => (
        <div
          key={i}
          className="position-absolute"
          style={{
            left: tr.x,
            top: tr.y - 21 * U,
            transformOrigin: '50% 100%',
            animation: `sway ${3.2 + (i % 4) * 0.6}s ease-in-out ${-i * 0.45}s infinite`,
          }}
        >
          <PixelTree shade={i % 2} c={t.tree} />
        </div>
      ))}
      {data.leaves.map((l, i) => (
        <span
          key={i}
          className="position-absolute"
          style={css({ left: l.x, top: l.y, width: 12, height: 8, background: t.leaves[Math.floor(l.pick * t.leaves.length)], '--dx': l.dx, animation: `leaf-fall ${l.d}s linear ${l.delay}s infinite` })}
        />
      ))}
      {data.flies.map((f, i) => (
        <span
          key={i}
          className="position-absolute rounded-circle"
          style={{
            left: f.x,
            top: f.y,
            width: 7,
            height: 7,
            background: t.fly[0],
              boxShadow: `0 0 12px 4px ${t.fly[1]}`,
            animation: `firefly ${f.d}s ease-in-out ${f.delay}s infinite`,
          }}
        />
      ))}

      {/* Desert: rolling tumbleweeds */}
      {t.tumble && TUMBLEWEEDS.map((w, i) => (
        <div key={i} className="position-absolute start-0" style={{ top: w.y - 12 * w.px, animation: `drift-x ${w.d}s linear ${w.delay}s infinite` }}>
          <span
            className="position-absolute rounded-circle"
            style={{ left: '50%', background: '#5e3d1c', top: 12 * w.px - 4, width: 10 * w.px, height: 2.4 * w.px, animation: 'shadow-squash 1.1s infinite' }}
          />
          <div style={{ animation: 'bounce-y 1.1s infinite' }}>
            <div style={{ animation: 'spin 0.9s linear infinite' }}>
              <TumbleweedSprite px={w.px} />
            </div>
          </div>
        </div>
      ))}

      {/* Ocean: jumping fish */}
      {FISH.map((f, i) => (
        <div key={i} className="position-absolute" style={{ left: f.x, top: f.y }}>
          {t.fish && (
            <div style={{ animation: `fish-jump ${f.d}s ease-in-out ${f.delay}s infinite` }}>
              <PixelFish />
            </div>
          )}
          <span
            className="position-absolute rounded-circle"
            style={{ left: 140, top: 14, width: 46, height: 14, border: `3px solid ${t.ring}`, animation: `splash ${f.d}s ease-out ${f.delay}s infinite` }}
          />
        </div>
      ))}

      {/* Birds and gulls */}
      {FLOCKS.map((f, i) => (
        <div
          key={i}
          className="position-absolute start-0"
          style={{ top: f.y, animation: `${f.rev ? 'drift-x-rev' : 'drift-x'} ${f.d}s linear ${f.delay}s infinite` }}
        >
          <div style={{ transform: f.rev ? 'scaleX(-1)' : undefined }}>
            <div className="position-relative" style={{ width: 130, height: 70 }}>
              <div className="position-absolute" style={{ left: 0, top: 20 }}><PixelBird color={t.birds[f.color === '#ffffff' ? 0 : 1]} /></div>
              <div className="position-absolute" style={{ left: 52, top: 0 }}><PixelBird color={t.birds[f.color === '#ffffff' ? 0 : 1]} /></div>
              <div className="position-absolute" style={{ left: 86, top: 38 }}><PixelBird color={t.birds[f.color === '#ffffff' ? 0 : 1]} /></div>
            </div>
          </div>
        </div>
      ))}

      {/* Drifting clouds with ground shadows */}
      {CLOUDS.map((c, i) => (
        <div
          key={i}
          className="position-absolute start-0"
          style={{ top: c.y, animation: `${c.rev ? 'drift-x-rev' : 'drift-x'} ${c.d}s linear ${c.delay}s infinite` }}
        >
          <span
            className="position-absolute rounded-circle"
            style={{ background: '#0b1d2a', left: 40, top: 160, width: 28 * c.px, height: 6 * c.px, opacity: 0.1 }}
          />
          <div style={{ opacity: t.cloudOpacity }}>
            <PixelCloud px={c.px} c={t.cloud} />
          </div>
        </div>
      ))}

      {t.extra === 'snow' &&
        data.snow.map((f, i) => (
          <span
            key={`s${i}`}
            className="position-absolute bg-white"
            style={css({ left: f.x, top: f.y, width: f.s, height: f.s, opacity: 0.9, '--dx': f.dx, animation: `leaf-fall ${f.d}s linear ${f.delay}s infinite` })}
          />
        ))}
      {t.extra === 'embers' &&
        data.embers.map((e, i) => (
          <span
            key={`e${i}`}
            className="position-absolute"
            style={css({
              left: e.x,
              top: e.y,
              width: e.s,
              height: e.s,
              background: e.hot ? '#ffd36a' : '#ff7a2f',
              boxShadow: `0 0 10px 3px ${e.hot ? 'rgba(255,200,90,0.7)' : 'rgba(255,100,40,0.7)'}`,
              '--dx': e.dx,
              animation: `float-up ${e.d}s linear ${e.delay}s infinite`,
            })}
          />
        ))}
      {t.extra === 'stars' &&
        data.stars.map((st, i) => (
          <span
            key={`t${i}`}
            className="position-absolute bg-white"
            style={{ left: st.x, top: st.y, width: st.s, height: st.s, boxShadow: '0 0 8px 2px rgba(220,200,255,0.8)', animation: `twinkle ${st.d}s ease-in-out ${st.delay}s infinite` }}
          />
        ))}
    </div>
  )
}
