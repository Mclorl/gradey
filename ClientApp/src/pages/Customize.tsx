import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { AmberLayers, Stage } from '../components/AmberBackdrop'
import { BODY, CLOTHES, CharacterSprite, HAIR, LayerThumb, pick, type Pose } from '../components/Character'
import { Btn } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { achievements, cosmeticKey, cosmeticUnlockText, isCosmeticUnlocked, type CosmeticKind } from '../lib/game'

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
  const [reward, setReward] = useState<{ kind: CosmeticKind; index: number } | null>(null)
  const [rewardQueue, setRewardQueue] = useState<{ kind: CosmeticKind; index: number }[] | null>(null)

  const unlocked = (kind: Tab, index: number) => kind === 'body' || isCosmeticUnlocked(data, kind, index)

  // If a selected cosmetic is locked (e.g. older save), keep draft usable by falling back to 0.
  useEffect(() => {
    setDraft((d) => ({
      ...d,
      hair: isCosmeticUnlocked(data, 'hair', d.hair) ? d.hair : 0,
      clothes: isCosmeticUnlocked(data, 'clothes', d.clothes) ? d.clothes : 0,
    }))
  }, [data])

  useEffect(() => {
    // Capture unseen unlocks once, then mark them seen so the nav ping disappears when Customize is opened.
    setRewardQueue((prev) => {
      if (prev !== null) return prev
      const seen = new Set(data.seenCosmetics ?? [])
      const fresh = (['hair', 'clothes'] as CosmeticKind[]).flatMap((kind) =>
        LISTS[kind]
          .map((_, index) => ({ kind, index }))
          .filter((c) => isCosmeticUnlocked(data, c.kind, c.index) && !seen.has(cosmeticKey(c.kind, c.index)) && cosmeticUnlockText(data, c.kind, c.index)),
      )
      if (fresh.length) {
        update((d) => {
          for (const c of fresh) {
            const k = cosmeticKey(c.kind, c.index)
            if (!d.seenCosmetics.includes(k)) d.seenCosmetics.push(k)
          }
        })
      }
      return fresh
    })
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!reward && rewardQueue && rewardQueue[0]) setReward(rewardQueue[0])
  }, [rewardQueue, reward])

  const acknowledgeReward = () => {
    if (!reward) return
    setRewardQueue((q) => (q ?? []).filter((c) => !(c.kind === reward.kind && c.index === reward.index)))
    setReward(null)
  }

  const list = LISTS[tab]
  const n = list.length
  const sel = ((draft[tab] % n) + n) % n
  const choose = (i: number) => {
    if (!unlocked(tab, i)) {
      toast(cosmeticUnlockText(data, tab as CosmeticKind, i) || 'This item is locked.')
      return
    }
    setDraft((a) => ({ ...a, [tab]: i }))
  }
  const move = (delta: number) => {
    for (let step = 1; step <= n; step++) {
      const i = (sel + delta * step + n * 1000) % n
      if (unlocked(tab, i)) {
        choose(i)
        return
      }
    }
  }

  const changed =
    draft.body !== data.profile.avatar.body ||
    draft.hair !== data.profile.avatar.hair ||
    draft.clothes !== data.profile.avatar.clothes

  const save = () => {
    if (!isCosmeticUnlocked(data, 'hair', draft.hair) || !isCosmeticUnlocked(data, 'clothes', draft.clothes)) {
      toast('That costume is locked.')
      return
    }
    update((d) => {
      d.profile.avatar = draft
      log(d, 'Restyled their character', 'profile')
    })
    toast('Character appearance saved')
  }

  const rewardLayer = reward ? LISTS[reward.kind][reward.index] : null
  const rewardAvatar = reward ? { ...data.profile.avatar, [reward.kind]: reward.index } : data.profile.avatar
  const rewardUnlockText = reward ? cosmeticUnlockText(data, reward.kind, reward.index) : ''

  return (
    <div className="customize-page">
      <div className="amber-backdrop">
        <Stage w={1440} h={960}>
          <AmberLayers />
        </Stage>
      </div>

      <div className="container-xxl position-relative vstack gap-4 px-3 px-sm-4 py-4 py-sm-5 anim-page-in">
        <div>
          <p className="eyebrow">Wardrobe Studio</p>
          <h1 className="mt-1">Customize character</h1>
        </div>

        <div className="row g-4">
          <div className="col-lg-4">
            <section className="card shadow">
              <div className="card-body vstack gap-3">
                <div className="d-flex align-items-center justify-content-between gap-2">
                  <span className="eyebrow">Preview</span>
                  <div className="nav nav-pills rounded-2 border bg-body-secondary p-1">
                    {(['idle', 'run', 'jump'] as Pose[]).map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPose(p)}
                        className={`nav-link px-2 py-1 small text-capitalize ${pose === p ? 'active' : ''}`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="wardrobe-stage">
                  <CharacterSprite key={`${draft.body}-${draft.hair}-${draft.clothes}-${pose}`} avatar={draft} pose={pose} />
                </div>

                <div className="d-flex align-items-center justify-content-between gap-3">
                  <button type="button" aria-label="Previous option" onClick={() => move(-1)} className="btn btn-light btn-lg btn-icon fs-5">
                    ‹
                  </button>
                  <div className="overflow-hidden text-center">
                    <p className="fw-bold text-truncate">{list[sel].name}</p>
                    <p className="small text-body-tertiary">
                      {tab[0].toUpperCase() + tab.slice(1)} • {sel + 1} of {n}
                    </p>
                  </div>
                  <button type="button" aria-label="Next option" onClick={() => move(1)} className="btn btn-light btn-lg btn-icon fs-5">
                    ›
                  </button>
                </div>

                <div className="row row-cols-3 g-2 border-top pt-2 text-center small">
                  <div className="col">
                    <div className="rounded-2 bg-body-secondary p-2">
                      <p className="fw-semibold text-primary-emphasis">Body</p>
                      <p className="fw-bold text-truncate">{pick(BODY, draft.body).name}</p>
                    </div>
                  </div>
                  <div className="col">
                    <div className="rounded-2 bg-body-secondary p-2">
                      <p className="fw-semibold text-primary-emphasis">Hair</p>
                      <p className="fw-bold text-truncate">{pick(HAIR, draft.hair).name}</p>
                    </div>
                  </div>
                  <div className="col">
                    <div className="rounded-2 bg-body-secondary p-2">
                      <p className="fw-semibold text-primary-emphasis">Clothes</p>
                      <p className="fw-bold text-truncate">{pick(CLOTHES, draft.clothes).name}</p>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <div className="col-lg-8">
            <section className="card shadow">
              <div className="card-body vstack gap-3">
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-3 border-bottom pb-3">
                  <div className="d-flex flex-wrap gap-2">
                    {TABS.map((t) => {
                      const active = tab === t.id
                      return (
                        <button
                          key={t.id}
                          type="button"
                          aria-pressed={active}
                          onClick={() => setTab(t.id)}
                          className={`btn ${active ? 'btn-quest' : 'btn-light'}`}
                        >
                          {t.label}
                        </button>
                      )
                    })}
                  </div>
                  <span className="text-body-tertiary">{n} styles</span>
                </div>

                <div className="row row-cols-2 row-cols-sm-3 row-cols-md-4 g-3">
                  {list.map((item, i) => {
                    const on = i === sel
                    const locked = !unlocked(tab, i)
                    const tip = locked ? cosmeticUnlockText(data, tab as CosmeticKind, i) : item.name
                    return (
                      <div key={item.name} className="col">
                        <button
                          type="button"
                          aria-pressed={on}
                          aria-label={tip}
                          title={tip}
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
                          {locked && <span className="wardrobe-unlock-hint">{cosmeticUnlockText(data, tab as CosmeticKind, i).replace('Unlock by completing: ', 'Unlock: ')}</span>}
                        </button>
                      </div>
                    )
                  })}
                </div>

                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 border-top pt-3">
                  <Btn v="ghost" disabled={!changed} onClick={() => setDraft(data.profile.avatar)}>
                    Reset changes
                  </Btn>
                  <Btn onClick={save}>Save appearance</Btn>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>

      {reward && rewardLayer &&
        createPortal(
          <div className="modal d-block anim-backdrop-in" onMouseDown={(e) => e.target === e.currentTarget && acknowledgeReward()}>
            <div className="modal-dialog modal-dialog-centered modal-narrow">
              <div role="dialog" aria-modal="true" className="modal-content reward-card anim-card-pop">
                <div className="modal-body text-center">
                  <span className="reward-ribbon font-zilla">NEW COSTUME UNLOCKED</span>
                  <div className="cosmetic-reward-stage mt-4 mx-auto">
                    <CharacterSprite avatar={rewardAvatar} pose="idle" className="reward-sprite" />
                  </div>
                  <h3 className="mt-3">{rewardLayer.name}</h3>
                  <p className="mt-1 text-body-secondary">
                    {reward.kind === 'hair' ? 'New hair style' : 'New clothing'} unlocked for your avatar.
                  </p>
                  <p className="small text-body-tertiary mt-2">{rewardUnlockText.replace('Unlock by completing: ', 'Unlocked by completing: ')}</p>
                  <div className="d-flex gap-2 mt-4">
                    <Btn
                      v="ghost"
                      className="flex-fill"
                      onClick={() => {
                        const r = reward
                        acknowledgeReward()
                        if (r) {
                          setTab(r.kind)
                          setDraft((d) => ({ ...d, [r.kind]: r.index }))
                        }
                      }}
                    >
                      Try it on
                    </Btn>
                    <Btn className="flex-fill" onClick={acknowledgeReward}>Awesome!</Btn>
                  </div>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </div>
  )
}
