import { useState } from 'react'
import { AmberLayers, Stage } from '../components/AmberBackdrop'
import { BODY, CLOTHES, CharacterSprite, HAIR, LayerThumb } from '../components/Character'
import { DesignCanvas } from '../components/ui'
import { log, useUser } from '../lib/AppContext'

/** Customize Screen — Figma frame 193:344 (1440×960, y offsets below exclude the 96px nav). */
type Tab = 'body' | 'hair' | 'clothes'
const LISTS = { body: BODY, hair: HAIR, clothes: CLOTHES }
const TABS: { id: Tab; label: string; btn: number; hit: number }[] = [
  { id: 'body', label: 'Body', btn: -8, hit: 26 },
  { id: 'hair', label: 'Hair', btn: 150, hit: 184 },
  { id: 'clothes', label: 'Clothes', btn: 305, hit: 339 },
]
// Selection Box positions inside "Costume options" (two rows of five)
const BOXES: [number, number][] = [
  [36, 100.84], [184.43, 100.84], [332.86, 100.84], [481.29, 99], [630, 99],
  [34, 242.84], [182.43, 242.84], [330.86, 242.84], [479.29, 241], [628, 241],
]
const BOX_W = 126.709
const BOX_H = 128.605
// Body thumbnails as placed in the frame, relative to their box: [left, top, w, h]
const BODY_THUMB: [number, number, number, number][] = [
  [0, -5.09, 122, 122],
  [0.57, -50.84, 122, 167.75],
  [3.64, -5.09, 122, 122],
]

function ArrowBadge({ flip, label, x, onClick }: { flip?: boolean; label: string; x: number; onClick: () => void }) {
  return (
    <button type="button" aria-label={label} onClick={onClick} className="absolute top-[664px] size-[64px] cursor-pointer transition-transform hover:-translate-y-[2px] active:translate-y-[2px]" style={{ left: x }}>
      <span className="absolute inset-0 overflow-clip" style={flip ? { transform: 'scaleX(-1)' } : undefined}>
        <span className="absolute inset-[6.25%]">
          <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/8c9fcb10e6f36cf3.svg" />
        </span>
        <span className="absolute bottom-1/4 left-[18.75%] right-1/4 top-1/4">
          <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/692608fb086050dc.svg" />
        </span>
      </span>
    </button>
  )
}

function OrangeTab({ label, x }: { label: string; x: number }) {
  return (
    <div className="pointer-events-none absolute top-[36px] h-[25px] w-[182px] drop-shadow-[0px_4px_2px_#00000040]" style={{ left: x }}>
      <div className="absolute inset-[0_14.62%_0_18.4%] rounded-[3px] border-2 border-solid border-[#563202] bg-[#f5650c] shadow-[3px_3px_0px_0px_#2c293e40]" />
      <p className="font-inter-bold absolute inset-[8%_0] text-center text-[14px] leading-[21px] text-[#ffe4a0]">{label}</p>
    </div>
  )
}

export default function Customize() {
  const { data, update, toast } = useUser()
  const [draft, setDraft] = useState(data.profile.avatar)
  const [tab, setTab] = useState<Tab>('body')
  const list = LISTS[tab]
  const n = list.length
  const sel = ((draft[tab] % n) + n) % n
  const choose = (i: number) => setDraft((a) => ({ ...a, [tab]: i }))
  const cycle = (d: number) => choose((sel + d + n) % n)
  const active = TABS.find((t) => t.id === tab)!

  const save = () => {
    update((d) => {
      d.profile.avatar = draft
      log(d, 'Restyled their character', 'profile')
    })
    toast('Appearance saved')
  }

  return (
    <div className="relative min-h-[calc(100dvh-96px)] w-full overflow-hidden">
      <Stage w={1440} h={864} anchor="top-left">
        <div className="absolute left-0 top-[-96px] h-[960px] w-[1440px]">
          <AmberLayers />
        </div>
      </Stage>
      <div className="relative">
        <DesignCanvas minViewport={0}>
          <div className="relative h-[864px] w-[1440px]">
            {/* Character Animation */}
            <div className="absolute left-[83px] top-[199px] size-[460px] overflow-clip rounded-[16px] border border-solid border-[#ebddc3] bg-white">
              <div className="absolute left-[12px] top-[15px] h-[427px] w-[434px] overflow-clip rounded-[16px] border-2 border-solid border-[#ebddc3] bg-white shadow-[0px_4px_4px_0px_#00000040]">
                <div className="absolute left-[33px] top-[61px] size-[364px]">
                  <CharacterSprite
                    key={`${draft.body}-${draft.hair}-${draft.clothes}`}
                    avatar={draft}
                    className="absolute left-[-30.33px] top-[-219.92px] h-[584px] w-[424.667px] drop-shadow-[4px_4px_0px_#0000004d]"
                  />
                </div>
              </div>
            </div>

            <ArrowBadge flip label="Previous option" x={231} onClick={() => cycle(-1)} />
            <ArrowBadge label="Next option" x={332} onClick={() => cycle(1)} />

            {/* Costume options */}
            <div className="absolute left-[590px] top-[84px] h-[720px] w-[793px] overflow-clip rounded-[16px] border border-solid border-[#ebddc3] bg-white shadow-[0px_4px_4px_0px_#00000040]">
              <div className="absolute left-[13px] top-[15px] h-[689px] w-[761px] rounded-[16px] border-2 border-solid border-[#ebddc3] bg-white" />
              <div className="absolute left-[-8px] top-[-6px] h-[84.5px] w-[806px]">
                <div className="absolute inset-[0_-0.5%_-9.47%_-0.5%]">
                  <img alt="" className="block size-full max-w-none" src="/assets/31f5f98ca5e1ad7c.svg" />
                </div>
              </div>

              {BOXES.map(([x, y], i) => {
                const item = list[i]
                const on = !!item && i === sel
                const Tag = item ? 'button' : 'div'
                return (
                  <Tag
                    key={i}
                    {...(item ? { type: 'button' as const, onClick: () => choose(i), 'aria-pressed': on, 'aria-label': `${item.name} ${tab}` } : {})}
                    className={`absolute overflow-clip rounded-[16px] border border-solid border-black bg-[#454545] ${item ? 'cursor-pointer' : ''}`}
                    style={{ left: x, top: y, width: BOX_W, height: BOX_H }}
                  >
                    <span className="absolute inset-[3px_3.71px_6.6px_4px] rounded-[16px] border-2 border-solid border-[#302f2e] bg-[#464646] shadow-[0px_4px_4px_0px_#00000040]" />
                    {item &&
                      (tab === 'body' ? (
                        <img
                          alt=""
                          src={item.thumb}
                          className="pixelated pointer-events-none absolute max-w-none drop-shadow-[4px_4px_0px_#0000004d]"
                          style={{ left: BODY_THUMB[i][0], top: BODY_THUMB[i][1], width: BODY_THUMB[i][2], height: BODY_THUMB[i][3] }}
                        />
                      ) : (
                        <LayerThumb layer={item} w={BOX_W} h={BOX_H - 4} fit={tab === 'hair' ? 92 : 78} />
                      ))}
                    {on && <span className="absolute left-[3px] top-[3px] h-[122.605px] w-[120.709px] rounded-[15px] border-5 border-solid border-[#f5650c]" />}
                  </Tag>
                )
              })}

              {TABS.map((t) => (
                <OrangeTab key={t.id} label={t.label} x={t.btn} />
              ))}
              <div className="absolute top-[65px] h-[4px] w-[104px] rounded-[2px] bg-[#302f2e] transition-[left] duration-200" style={{ left: active.hit + 5 }} />
              {TABS.map((t) => (
                <button key={t.id} type="button" aria-pressed={tab === t.id} onClick={() => setTab(t.id)} className="absolute top-[36px] h-[25px] w-[122px] cursor-pointer" style={{ left: t.hit - 1 }}>
                  <span className="sr-only">{t.label} tab</span>
                </button>
              ))}

              <button type="button" onClick={save} className="absolute left-[594px] top-[647px] h-[36px] w-[146px] cursor-pointer transition-transform active:translate-y-[2px]">
                <span className="absolute inset-0 rounded-[3px] border-2 border-solid border-[#563202] bg-[#f5650c] shadow-[3px_3px_0px_0px_#2c293e40]" />
                <span className="font-inter-bold absolute inset-0 flex items-center justify-center text-[15px] text-black">Save appearance</span>
              </button>
            </div>
          </div>
        </DesignCanvas>
      </div>
    </div>
  )
}
