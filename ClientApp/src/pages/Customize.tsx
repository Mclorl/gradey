import { useState } from 'react'
import { AmberLayers, Stage } from '../components/AmberBackdrop'
import { BODY, CLOTHES, CharacterSprite, HAIR, LayerThumb, pick, type Pose } from '../components/Character'
import { Btn } from '../components/ui'
import { log, useUser } from '../lib/AppContext'

type Tab = 'body' | 'hair' | 'clothes'
const LISTS = { body: BODY, hair: HAIR, clothes: CLOTHES }
const TABS: { id: Tab; label: string }[] = [
  { id: 'body', label: 'Body' },
  { id: 'hair', label: 'Hair' },
  { id: 'clothes', label: 'Clothes' },
]

export default function Customize() {
  const { data, update, toast } = useUser()
  const [draft, setDraft] = useState(data.profile.avatar)
  const [tab, setTab] = useState<Tab>('body')
  const [pose, setPose] = useState<Pose>('idle')

  const list = LISTS[tab]
  const n = list.length
  const sel = ((draft[tab] % n) + n) % n
  const choose = (i: number) => setDraft((a) => ({ ...a, [tab]: i }))
  const cycle = (delta: number) => choose((sel + delta + n) % n)

  const changed =
    draft.body !== data.profile.avatar.body ||
    draft.hair !== data.profile.avatar.hair ||
    draft.clothes !== data.profile.avatar.clothes

  const save = () => {
    update((d) => {
      d.profile.avatar = draft
      log(d, 'Restyled their character', 'profile')
    })
    toast('Character appearance saved')
  }

  return (
    <div className="relative min-h-[calc(100dvh-78px)] w-full overflow-hidden">
      <div className="absolute inset-0 overflow-hidden opacity-90">
        <Stage w={1440} h={960}>
          <AmberLayers />
        </Stage>
      </div>

      <div className="anim-page-in relative z-10 mx-auto flex w-full max-w-[1220px] flex-col gap-6 px-4 py-8 sm:px-8 sm:py-10">
        <div>
          <p className="text-[11.5px] font-bold uppercase tracking-[0.14em] text-[#6d4816]">Wardrobe Studio</p>
          <h1 className="mt-1 text-[28px] font-extrabold tracking-[-0.025em] text-[#2c293e] sm:text-[32px]">
            Customize character
          </h1>
        </div>

        <div className="grid items-start gap-6 lg:grid-cols-[380px_minmax(0,1fr)]">
          {/* Left: Live Animated Character Preview */}
          <section className="flex flex-col items-center rounded-2xl border-2 border-[#e4cfa6] bg-[#fffaf0]/95 p-6 shadow-[0_18px_40px_-18px_rgba(44,41,62,0.28)] backdrop-blur-xs">
            <div className="flex w-full items-center justify-between gap-2">
              <span className="text-[12px] font-bold uppercase tracking-[0.1em] text-[#84561b]">Preview</span>
              <div className="flex rounded-xl border border-[#e3cfa9] bg-[#f7eedb] p-0.5">
                {(['idle', 'run', 'jump'] as Pose[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPose(p)}
                    className={`cursor-pointer rounded-lg px-2.5 py-1 text-[12px] font-semibold capitalize transition-colors ${
                      pose === p ? 'bg-[#2c293e] text-[#fffbf2]' : 'text-[#66563c] hover:text-[#2c293e]'
                    }`}
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <div className="relative mt-4 flex h-[310px] w-full items-end justify-center overflow-hidden rounded-2xl border border-[#ebdab8] bg-gradient-to-b from-[#fffef9] via-[#fff6e0] to-[#f8e4b6]">
              {/* Subtle ground shadow */}
              <span className="absolute bottom-7 h-5 w-32 rounded-[50%] bg-[#7a5824]/15 blur-[2px]" />
              <div className="relative mb-5 h-[264px] w-[192px]">
                <CharacterSprite
                  key={`${draft.body}-${draft.hair}-${draft.clothes}-${pose}`}
                  avatar={draft}
                  pose={pose}
                  className="size-full drop-shadow-[0_8px_12px_rgba(44,41,62,0.2)]"
                />
              </div>
            </div>

            {/* Prev / Next arrows + current selection */}
            <div className="mt-4 flex w-full items-center justify-between gap-3">
              <button
                type="button"
                aria-label="Previous option"
                onClick={() => cycle(-1)}
                className="flex size-11 cursor-pointer items-center justify-center rounded-xl border border-[#d6c29d] bg-white text-lg font-bold text-[#2c293e] transition-all hover:-translate-y-0.5 hover:bg-[#fff3d1] active:scale-95"
              >
                ←
              </button>
              <div className="min-w-0 flex-1 text-center">
                <p className="truncate text-[14.5px] font-bold text-[#2c293e]">{list[sel].name}</p>
                <p className="text-[12px] text-[#7c6a50]">
                  {tab[0].toUpperCase() + tab.slice(1)} · {sel + 1} of {n}
                </p>
              </div>
              <button
                type="button"
                aria-label="Next option"
                onClick={() => cycle(1)}
                className="flex size-11 cursor-pointer items-center justify-center rounded-xl border border-[#d6c29d] bg-white text-lg font-bold text-[#2c293e] transition-all hover:-translate-y-0.5 hover:bg-[#fff3d1] active:scale-95"
              >
                →
              </button>
            </div>

            <div className="mt-4 grid w-full grid-cols-3 gap-2 border-t border-[#ead9b6] pt-4 text-center text-[11.5px]">
              <div className="rounded-xl bg-[#f7eedb] px-2 py-2">
                <p className="font-semibold text-[#84561b]">Body</p>
                <p className="mt-0.5 truncate font-bold text-[#2c293e]">{pick(BODY, draft.body).name}</p>
              </div>
              <div className="rounded-xl bg-[#f7eedb] px-2 py-2">
                <p className="font-semibold text-[#84561b]">Hair</p>
                <p className="mt-0.5 truncate font-bold text-[#2c293e]">{pick(HAIR, draft.hair).name}</p>
              </div>
              <div className="rounded-xl bg-[#f7eedb] px-2 py-2">
                <p className="font-semibold text-[#84561b]">Clothes</p>
                <p className="mt-0.5 truncate font-bold text-[#2c293e]">{pick(CLOTHES, draft.clothes).name}</p>
              </div>
            </div>
          </section>

          {/* Right: Wardrobe Selector Panel */}
          <section className="flex flex-col gap-5 rounded-2xl border-2 border-[#e4cfa6] bg-[#fffaf0]/95 p-6 shadow-[0_18px_40px_-18px_rgba(44,41,62,0.28)] backdrop-blur-xs">
            {/* Category Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e6d3ad] pb-4">
              <div className="flex flex-wrap gap-2">
                {TABS.map((t) => {
                  const active = tab === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setTab(t.id)}
                      className={`h-10 cursor-pointer rounded-xl border-2 px-5 text-[14px] font-bold transition-all ${
                        active
                          ? 'border-[#5c3504] bg-[#f5650c] text-[#fff8e6] shadow-[0_3px_0_#5c3504]'
                          : 'border-[#e0cca5] bg-[#fffdf7] text-[#5e4d37] hover:bg-[#f7eedb] hover:text-[#2c293e]'
                      }`}
                    >
                      {t.label}
                    </button>
                  )
                })}
              </div>
              <span className="text-[12.5px] font-medium text-[#7c6a50]">{n} styles available</span>
            </div>

            {/* Clean Wardrobe Grid */}
            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 md:grid-cols-4">
              {list.map((item, i) => {
                const on = i === sel
                return (
                  <button
                    key={item.name}
                    type="button"
                    aria-pressed={on}
                    onClick={() => choose(i)}
                    className={`group flex cursor-pointer flex-col items-center gap-2 rounded-2xl border-2 p-3 text-center transition-all hover:-translate-y-0.5 active:scale-[0.98] ${
                      on
                        ? 'border-[#f5650c] bg-[#fff2cc] shadow-[0_6px_16px_-6px_rgba(245,101,12,0.35)]'
                        : 'border-[#e5d4b1] bg-[#fffdf7] hover:border-[#cfa864] hover:bg-white'
                    }`}
                  >
                    <div className="relative h-[96px] w-[96px] overflow-hidden rounded-xl bg-[#2c293e]/92">
                      <LayerThumb layer={item} w={96} h={96} fit={tab === 'body' ? 76 : tab === 'hair' ? 74 : 68} />
                    </div>
                    <span className={`text-[12.5px] font-semibold ${on ? 'text-[#2c293e]' : 'text-[#5e4d37]'}`}>
                      {item.name}
                    </span>
                  </button>
                )
              })}
            </div>

            {/* Footer Actions */}
            <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-[#e6d3ad] pt-4">
              <Btn
                v="ghost"
                disabled={!changed}
                onClick={() => setDraft(data.profile.avatar)}
              >
                Reset changes
              </Btn>
              <Btn v="primary" onClick={save}>
                Save appearance
              </Btn>
            </div>
          </section>
        </div>
      </div>
    </div>
  )
}
