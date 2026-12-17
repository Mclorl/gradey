/**
 * Layered animated pixel character built from the Figma sprite sheets.
 *
 * Every sprite shares one pixel grid: 32 cells wide. Square sheets (192² / 224² / 32²) are
 * 32×32 cells; tall sheets (224×308) are 32×44 cells — the same character with 12 cells of
 * jump headroom on top. Layers therefore line up when square sheets are bottom-aligned inside
 * a 32×44 box.
 */
import { useSyncExternalStore, type CSSProperties } from 'react'
import { FRAMES } from './spriteFrames'

export type Pose = 'idle' | 'jump' | 'run'
type Avatar = { hair: number; clothes: number; body: number }
type Layer = { name: string; idle: string; jump: string; run: string; square: Pose[]; thumb: string; tb: Thumb }
/** Thumbnail art: visible bbox in normalized canvas coords + canvas aspect (w/h). */
type Thumb = [x0: number, y0: number, x1: number, y1: number, aspect: number]

const a = (h: string) => `/assets/${h}.png`
const SQ = 1
const TALL = 0.7273

export const BODY: Layer[] = [
  { name: 'Light', idle: 'ec0c5be183a52807', jump: '011abf89158681c1', run: '91056f9311ab6d88', square: ['idle', 'run'], thumb: a('544bc2cd54286f2d'), tb: [0.281, 0.188, 0.719, 0.938, SQ] },
  { name: 'Gold', idle: 'c5102d76a2240318', jump: 'b855f10e58e9a9af', run: 'de7cb88531c63d5e', square: ['run'], thumb: a('adb9898bec1874af'), tb: [0.281, 0.409, 0.719, 0.955, TALL] },
  { name: 'Red', idle: '0471224e20705afa', jump: '4ec3681f336fc6f3', run: 'e600d06934920c54', square: ['idle', 'run'], thumb: a('d46b74fb38a6a311'), tb: [0.281, 0.188, 0.719, 0.938, SQ] },
]

export const HAIR: Layer[] = [
  { name: 'Green Locks', idle: '9854fd4e2543b109', jump: 'c67fc5f5c9c29cf8', run: '8201ae5a45c65443', square: ['idle', 'run'], thumb: a('90452f6f646019ce'), tb: [0.156, 0.125, 0.844, 0.656, SQ] },
  { name: 'White Bandana', idle: 'c0734897c59b2111-idle', jump: 'a8e80b9b02cc0a2e', run: '027c900e13d0b921', square: [], thumb: a('37d5f8f662ec817f'), tb: [0.156, 0.273, 0.812, 0.682, TALL] },
  { name: 'Brown Waves', idle: 'b18d4b9c55878241', jump: '034b01ce1814ff6b', run: '1e87fae02bcba285', square: ['idle', 'run'], thumb: a('7616f3e644bdeda1'), tb: [0.188, 0.125, 0.812, 0.844, SQ] },
  { name: 'Blue Spikes', idle: '1a37b7b64586fa72', jump: '66641e12df5f00f0', run: '667cd694870c4202', square: [], thumb: a('2c2a28cd686ca66c'), tb: [0.188, 0.341, 0.812, 0.841, TALL] },
  { name: 'Orange Swoop', idle: '37494d871fc155de', jump: '0b25b0f9dc49fde1', run: 'cf37016774ef6576', square: [], thumb: a('94d7933820bfc96f'), tb: [0.219, 0.341, 0.781, 0.682, TALL] },
  { name: 'Golden Curls', idle: '12d22132e68212a5', jump: '293be318e30b55fa', run: '1dce94bb892c8ac5', square: ['idle', 'run'], thumb: a('b09ba81f10c9dce5'), tb: [0.188, 0.094, 0.812, 0.781, SQ] },
  { name: 'Red Mane', idle: 'cee5d1208e162ee5', jump: '93098f7d2f8ba6ac', run: '5f57d87a7f617bef', square: [], thumb: a('daa98028ecab5647'), tb: [0.156, 0.341, 0.781, 0.795, TALL] },
  { name: 'Dark Ribbon', idle: '7663730a61508a1b', jump: 'da115cb69acdbe92', run: 'b030af1fee2858e1', square: ['idle', 'run'], thumb: a('03779c53aea0f1b9'), tb: [0.094, 0.062, 0.719, 0.531, SQ] },
]

export const CLOTHES: Layer[] = [
  { name: 'White Tunic', idle: 'a954e95453857db6', jump: 'fe2c44075869d1ad', run: 'ec73a755fd7ffe89', square: ['idle', 'run'], thumb: a('aa0af3e2ee9793e0'), tb: [0.281, 0.562, 0.719, 0.938, SQ] },
  { name: 'Green Tee', idle: '5068580a5abe6afd', jump: 'd026183d4cdb562c', run: 'bcd4e792fe62d43c', square: [], thumb: a('40c3d7aed0902447'), tb: [0.312, 0.682, 0.688, 0.932, TALL] },
  { name: 'Violet Robe', idle: '3fd8103f701c7e65', jump: '831feb3d530d56c4', run: 'e113dd14973f80ac', square: ['idle', 'run'], thumb: a('7916cc45cb5f2581'), tb: [0.281, 0.531, 0.719, 0.938, SQ] },
  { name: 'Black Shirt', idle: '4ab95e9acc2c7e3e', jump: '8cdc8ca3d27fbdf7', run: '7265733272f4acc4', square: [], thumb: a('5f2897fbf8773103'), tb: [0.344, 0.659, 0.656, 0.932, TALL] },
  { name: 'White Gi', idle: '7f20aba0b5c220d5', jump: '9c01a014d1669b24', run: '112c6688ebba72f8', square: [], thumb: a('8a2d1ef1570080c5'), tb: [0.312, 0.682, 0.688, 0.909, TALL] },
  { name: 'Blue Vest', idle: '4d52e4cd6fb8469d', jump: 'e89f9765097c430a', run: 'd388bcbada3839b6', square: ['idle', 'run'], thumb: a('273be28c8d93853d'), tb: [0.312, 0.562, 0.719, 0.906, SQ] },
  { name: 'Belted Shirt', idle: '2f716fa0ae9fde45', jump: 'a845b6607fe7672d', run: 'ef171e20ceb8d8c0', square: [], thumb: a('aba587d87e9b5cbc'), tb: [0.312, 0.682, 0.688, 0.932, TALL] },
  { name: 'Pink Frill', idle: '8055f81e746bd1b3', jump: 'b455a5c5c6db1f75', run: '6b07ecc81e807531', square: ['idle', 'run'], thumb: a('164e85bd8e3c9d67'), tb: [0.281, 0.531, 0.719, 0.938, SQ] },
]

// Bump when strips in /assets/sprites are regenerated so browsers drop cached frames.
const STRIP_VERSION = 3

export const pick = <T,>(list: T[], i: number) => list[((i % list.length) + list.length) % list.length]

// One shared clock for every sprite on the page, so body / clothes / hair layers always
// show the same frame (each strip shares the same timeline per pose).
let now = 0
const subs = new Set<() => void>()
let timer: ReturnType<typeof setInterval> | undefined
const subscribe = (fn: () => void) => {
  subs.add(fn)
  if (!timer) timer = setInterval(() => {
    now = Math.floor(performance.now() / 50) * 50
    subs.forEach((f) => f())
  }, 50)
  return () => {
    subs.delete(fn)
    if (!subs.size) {
      clearInterval(timer)
      timer = undefined
    }
  }
}
const useClock = () => useSyncExternalStore(subscribe, () => now, () => 0)

function frameAt(key: string, t: number) {
  const d = FRAMES[key] ?? [100]
  const total = d.reduce((x, y) => x + y, 0)
  let r = t % total
  for (let i = 0; i < d.length; i++) {
    if (r < d[i]) return [i, d.length]
    r -= d[i]
  }
  return [0, d.length]
}

/** Bodies are 32×44-cell frames; caller sizes the box at 224:308. */
export function CharacterSprite({ avatar, pose = 'idle', className = '', style }: { avatar: Avatar; pose?: Pose; className?: string; style?: CSSProperties }) {
  const t = useClock()
  const layers = [pick(BODY, avatar.body), pick(CLOTHES, avatar.clothes), pick(HAIR, avatar.hair)]
  return (
    <div aria-hidden className={`pointer-events-none ${className}`} style={style}>
      {layers.map((l, i) => {
        const key = l[pose]
        const [f, n] = frameAt(key, t)
        return (
          <div
            key={i}
            className={`pixelated absolute left-0 w-full ${l.square.includes(pose) ? 'bottom-0 h-[72.727%]' : 'inset-0 h-full'}`}
            style={{ backgroundImage: `url(/assets/sprites/${key}.png?v=${STRIP_VERSION})`, backgroundSize: `${n * 100}% 100%`, backgroundPosition: `${n > 1 ? (f / (n - 1)) * 100 : 0}% 0`, backgroundRepeat: 'no-repeat' }}
          />
        )
      })}
    </div>
  )
}

/** Cropped character: `size` is rendered width. headOnly shows a square bust crop. */
export default function Character({ avatar, size = 160, headOnly = false, pose = 'idle' }: { avatar: Avatar; size?: number; headOnly?: boolean; pose?: Pose }) {
  // crop window in cells: [x, y, w, h] inside the 32×44 grid
  const [cx, cy, cw, ch] = headOnly ? [6, 13, 20, 20] : [3, 11, 26, 32]
  const cell = size / cw
  return (
    <span className="relative block shrink-0 overflow-hidden" style={{ width: size, height: ch * cell }}>
      <CharacterSprite avatar={avatar} pose={pose} className="absolute" style={{ left: -cx * cell, top: -cy * cell, width: 32 * cell, height: 44 * cell }} />
    </span>
  )
}

export function AvatarBubble({ avatar, size = 40, className = '' }: { avatar: Avatar; size?: number; className?: string }) {
  return (
    <span className={`relative flex shrink-0 items-end justify-center overflow-clip rounded-[1000px] bg-[#f7f7f7] ${className}`} style={{ width: size, height: size }}>
      <Character avatar={avatar} size={size} headOnly />
    </span>
  )
}

/** Static thumbnail centered within a w×h slot, visible art scaled to fit `fit` px. */
export function LayerThumb({ layer, w, h, fit }: { layer: Layer; w: number; h: number; fit: number }) {
  const [x0, y0, x1, y1, asp] = layer.tb
  const bw = x1 - x0
  const bh = (y1 - y0) / asp // bbox height in units of canvas width
  const W = fit / Math.max(bw, bh)
  const H = W / asp
  return (
    <img
      alt=""
      draggable={false}
      src={layer.thumb}
      className="pixelated pointer-events-none absolute max-w-none drop-shadow-[4px_4px_0px_#0000004d]"
      style={{ width: W, height: H, left: w / 2 - ((x0 + x1) / 2) * W, top: h / 2 - ((y0 + y1) / 2) * H }}
    />
  )
}
