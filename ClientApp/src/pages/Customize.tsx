import { useEffect, useState } from 'react'
import { AmberLayers, Stage } from '../components/AmberBackdrop'
import { BODY, CLOTHES, CharacterSprite, HAIR, LayerThumb, pick, type Pose } from '../components/Character'
import CostumeReward from '../components/CostumeReward'
import { Btn } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { cosmeticKey, cosmeticSource, isCosmeticUnlocked, newCosmetics } from '../lib/game'
import { tr, type Text } from '../lib/i18n'

const LISTS = { body: BODY, hair: HAIR, clothes: CLOTHES }
type Tab = keyof typeof LISTS

const TABS: Record<Tab, Text> = { body: 'Body', hair: 'Hair', clothes: 'Clothes' }
const POSES: Record<Pose, Text> = { idle: 'Idle', run: 'Run', jump: 'Jump' }

export default function Customize() {
  const { data, allData, update, toast } = useUser()
  const worn = data.profile.avatar
  const unlocked = (kind: Tab, index: number) => kind === 'body' || isCosmeticUnlocked(allData, kind, index)

  const [draft, setDraft] = useState(() => ({
    ...worn,
    hair: unlocked('hair', worn.hair) ? worn.hair : 0,
    clothes: unlocked('clothes', worn.clothes) ? worn.clothes : 0,
  }))
  const [tab, setTab] = useState<Tab>('body')
  const [pose, setPose] = useState<Pose>('idle')

  // Costumes unlocked since the last visit, shown one after the other.
  const [rewards, setRewards] = useState(() => newCosmetics(allData))
  useEffect(() => {
    if (!rewards.length) return
    const keys = rewards.map(cosmeticKey)
    update((d) => void d.seenCosmetics.push(...keys.filter((k) => !d.seenCosmetics.includes(k))))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const reward = rewards[0]
  const nextReward = () => setRewards((list) => list.slice(1))

  const list = LISTS[tab]
  const n = list.length
  const sel = ((draft[tab] % n) + n) % n
  const sourceOf = (i: number) => (tab === 'body' ? null : cosmeticSource(allData, tab, i))
  const choose = (i: number) => {
    const source = sourceOf(i)
    if (source && !source.earned) return toast(tr('Unlock by completing: {achievement}', { achievement: source.name }))
    setDraft((a) => ({ ...a, [tab]: i }))
  }
  /** Steps to the next costume that is not locked. */
  const cycle = (delta: number) => {
    let i = sel
    do i = (i + delta + n) % n
    while (!unlocked(tab, i))
    choose(i)
  }

  const changed = draft.body !== worn.body || draft.hair !== worn.hair || draft.clothes !== worn.clothes

  const save = () => {
    update((d) => {
      d.profile.avatar = draft
      log(d, tr('Restyled their character'), 'profile')
    })
    toast(tr('Character appearance saved'))
  }

  return (
    <div className="customize-page">
      <div className="amber-backdrop">
        <Stage w={1440} h={960}>
          <AmberLayers />
        </Stage>
      </div>

      <div className="container-xxl position-relative vstack gap-4 px-3 px-sm-4 py-4 py-sm-5 anim-page-in">
        <div>
          <p className="eyebrow">{tr('Wardrobe Studio')}</p>
          <h1 className="mt-1">{tr('Customize character')}</h1>
        </div>

        <div className="row g-4">
          {/* Left: Live Animated Character Preview */}
          <div className="col-lg-4">
            <section className="card shadow">
              <div className="card-body vstack gap-3">
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span className="eyebrow">{tr('Preview')}</span>
                  <div className="nav nav-pills rounded-2 border bg-body-secondary p-1">
                    {(Object.keys(POSES) as Pose[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        aria-pressed={pose === p}
                        onClick={() => setPose(p)}
                        className={`nav-link px-2 py-1 small ${pose === p ? 'active' : ''}`}
                      >
                        {tr(POSES[p])}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="wardrobe-stage">
                  <CharacterSprite key={`${draft.body}-${draft.hair}-${draft.clothes}-${pose}`} avatar={draft} pose={pose} />
                </div>

                {/* Prev / Next arrows + current selection */}
                <div className="d-flex align-items-center justify-content-between gap-3">
                  <button type="button" aria-label={tr('Previous option')} onClick={() => cycle(-1)} className="btn btn-light btn-lg btn-icon fs-5">
                    ←
                  </button>
                  <div className="overflow-hidden text-center">
                    <p className="fw-bold text-truncate">{list[sel].name}</p>
                    <p className="small text-body-tertiary">
                      {tr('{part} · {n} of {total}', { part: tr(TABS[tab]), n: sel + 1, total: n })}
                    </p>
                  </div>
                  <button type="button" aria-label={tr('Next option')} onClick={() => cycle(1)} className="btn btn-light btn-lg btn-icon fs-5">
                    →
                  </button>
                </div>

                <div className="row row-cols-3 g-2 border-top pt-2 text-center small">
                  {(Object.keys(TABS) as Tab[]).map((t) => (
                    <div key={t} className="col">
                      <div className="rounded-2 bg-body-secondary p-2">
                        <p className="fw-semibold text-primary-emphasis">{tr(TABS[t])}</p>
                        <p className="fw-bold text-truncate">{pick(LISTS[t], draft[t]).name}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          {/* Right: Wardrobe Selector Panel */}
          <div className="col-lg-8">
            <section className="card shadow">
              <div className="card-body vstack gap-3">
                {/* Category Tabs */}
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 border-bottom pb-3">
                  <div className="d-flex flex-wrap gap-2">
                    {(Object.keys(TABS) as Tab[]).map((t) => (
                      <button
                        key={t}
                        type="button"
                        aria-pressed={tab === t}
                        onClick={() => setTab(t)}
                        className={`btn ${tab === t ? 'btn-quest' : 'btn-light'}`}
                      >
                        {tr(TABS[t])}
                      </button>
                    ))}
                  </div>
                  <span className="text-body-tertiary">
                    {tr('{n} of {total} styles unlocked', { n: list.filter((_, i) => unlocked(tab, i)).length, total: n })}
                  </span>
                </div>

                {/* Clean Wardrobe Grid */}
                <div className="row row-cols-2 row-cols-sm-3 row-cols-md-4 g-3">
                  {list.map((item, i) => {
                    const on = i === sel
                    const source = sourceOf(i)
                    const locked = source != null && !source.earned
                    return (
                      <div key={item.name} className="col">
                        <button
                          type="button"
                          aria-pressed={on}
                          title={locked ? tr('Unlock by completing: {achievement}', { achievement: source.name }) : item.name}
                          onClick={() => choose(i)}
                          className={`wardrobe-option w-100 ${locked ? 'is-locked' : ''}`}
                        >
                          <span className="wardrobe-thumb">
                            <LayerThumb layer={item} w={96} h={96} fit={tab === 'body' ? 76 : tab === 'hair' ? 74 : 68} />
                            {locked && (
                              <span className="wardrobe-lock" aria-hidden>
                                <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
                                  <path d="M7 10V8a5 5 0 0 1 10 0v2" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                                  <rect x="5" y="10" width="14" height="10" rx="2.5" fill="currentColor" />
                                  <circle cx="12" cy="15" r="1.2" fill="#fff4d4" />
                                </svg>
                              </span>
                            )}
                          </span>
                          <span className="small fw-semibold">{item.name}</span>
                          {locked && <span className="wardrobe-unlock-hint">{tr('Unlock: {achievement}', { achievement: source.name })}</span>}
                        </button>
                      </div>
                    )
                  })}
                </div>

                {/* Footer Actions */}
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-top pt-3">
                  <Btn v="ghost" disabled={!changed} onClick={() => setDraft(worn)}>
                    {tr('Reset changes')}
                  </Btn>
                  <Btn disabled={!changed} onClick={save}>
                    {tr('Save appearance')}
                  </Btn>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      {reward && (
        <CostumeReward key={cosmeticKey(reward)} cosmetic={reward} onClose={nextReward}>
          <div className="d-flex gap-2 mt-4">
            <Btn
              v="ghost"
              className="flex-fill"
              onClick={() => {
                setTab(reward.kind)
                setDraft((d) => ({ ...d, [reward.kind]: reward.index }))
                nextReward()
              }}
            >
              {tr('Try it on')}
            </Btn>
            <Btn className="flex-fill" onClick={nextReward}>
              {tr('Awesome!')}
            </Btn>
          </div>
        </CostumeReward>
      )}
    </div>
  )
}
