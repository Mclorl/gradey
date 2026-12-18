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
          {/* Left: Live Animated Character Preview */}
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

                {/* Prev / Next arrows + current selection */}
                <div className="d-flex align-items-center justify-content-between gap-3">
                  <button type="button" aria-label="Previous option" onClick={() => cycle(-1)} className="btn btn-light btn-lg btn-icon fs-5">
                    ←
                  </button>
                  <div className="overflow-hidden text-center">
                    <p className="fw-bold text-truncate">{list[sel].name}</p>
                    <p className="small text-body-tertiary">
                      {tab[0].toUpperCase() + tab.slice(1)} · {sel + 1} of {n}
                    </p>
                  </div>
                  <button type="button" aria-label="Next option" onClick={() => cycle(1)} className="btn btn-light btn-lg btn-icon fs-5">
                    →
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

          {/* Right: Wardrobe Selector Panel */}
          <div className="col-lg-8">
            <section className="card shadow">
              <div className="card-body vstack gap-3">
                {/* Category Tabs */}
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
                  <span className="text-body-tertiary">{n} styles available</span>
                </div>

                {/* Clean Wardrobe Grid */}
                <div className="row row-cols-2 row-cols-sm-3 row-cols-md-4 g-3">
                  {list.map((item, i) => {
                    const on = i === sel
                    return (
                      <div key={item.name} className="col">
                        <button type="button" aria-pressed={on} onClick={() => choose(i)} className="wardrobe-option w-100">
                          <span className="wardrobe-thumb">
                            <LayerThumb layer={item} w={96} h={96} fit={tab === 'body' ? 76 : tab === 'hair' ? 74 : 68} />
                          </span>
                          <span className="small fw-semibold">{item.name}</span>
                        </button>
                      </div>
                    )
                  })}
                </div>

                {/* Footer Actions */}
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
    </div>
  )
}
