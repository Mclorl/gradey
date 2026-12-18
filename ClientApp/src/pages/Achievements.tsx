import { useState } from 'react'
import { createPortal } from 'react-dom'
import CostumeReward from '../components/CostumeReward'
import { Btn, Card, CountPill, PageWrap, Progress } from '../components/ui'
import { grantExp, log, useUser } from '../lib/AppContext'
import { achievements, cosmeticKey, cosmeticOf, type Achievement } from '../lib/game'
import { tr, type Text } from '../lib/i18n'

const FILTERS = { all: 'All', completed: 'Completed', progress: 'In Progress', locked: 'Locked' } satisfies Record<string, Text>
type Filter = keyof typeof FILTERS

/** Reusable Figma-aligned Achievements Grid (used on both /Achievements and Profile -> Achievements tab). */
export function AchievementsBoard() {
  const { allData, update, toast } = useUser()
  const [filter, setFilter] = useState<Filter>('all')
  const [reward, setReward] = useState<Achievement | null>(null)
  const closeReward = () => setReward(null)

  const all = achievements(allData)
  const completedCount = all.filter((a) => a.earned).length
  const costume = reward && cosmeticOf(reward.id)

  const filtered = all.filter((a) => {
    if (filter === 'completed') return a.earned
    if (filter === 'progress') return !a.earned && a.current > 0
    if (filter === 'locked') return !a.earned && a.current === 0
    return true
  })

  const toggleShowcase = (a: Achievement) => {
    const pins = allData.profile.showcase
    const pinned = pins.includes(a.id)
    if (!pinned && pins.length >= 3) return toast(tr('You can pin up to 3 badges on your Profile showcase.'))
    update((d) => void (d.profile.showcase = pinned ? pins.filter((x) => x !== a.id) : [...pins, a.id]))
  }

  const claimReward = (a: Achievement) => {
    if (!a.earned || a.claimed) return
    update((d) => {
      if (d.claimedAchievements.includes(a.id)) return
      d.claimedAchievements.push(a.id)
      if (!d.seenAchievementUnlocks.includes(a.id)) d.seenAchievementUnlocks.push(a.id)
      const unlocked = cosmeticOf(a.id)
      if (unlocked && !d.seenCosmetics.includes(cosmeticKey(unlocked))) d.seenCosmetics.push(cosmeticKey(unlocked))
      grantExp(d, a.expReward, tr('Achievement: {name}', { name: a.name }))
      log(d, tr('Claimed achievement reward “{name}” (+{exp} EXP)', { name: a.name, exp: a.expReward }), 'profile')
    })
    setReward(a)
  }

  return (
    <>
      <Card>
        {/* Heading + Completion summary (Figma #507:217) */}
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h2>{tr('Achievements')}</h2>
            <p className="text-body-secondary">{tr('Track your milestones, claim bonus EXP, and pin badges to your profile.')}</p>
          </div>
          <CountPill>{tr('{done} of {total} completed', { done: completedCount, total: all.length })}</CountPill>
        </div>

        {/* Filter bar (Figma #507:224) */}
        <div className="d-flex flex-wrap gap-2 mt-3">
          {(Object.keys(FILTERS) as Filter[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => setFilter(id)}
              className={`btn btn-sm rounded-pill ${filter === id ? 'btn-dark' : 'btn-light'}`}
            >
              {tr(FILTERS[id])}
            </button>
          ))}
        </div>

        {/* 2-Column Achievement Grid (Figma #507:233) */}
        <div className="row row-cols-1 row-cols-md-2 g-3 mt-2 anim-stagger">
          {filtered.length === 0 && (
            <div className="col-md-12">
              <div className="empty-state py-5 text-body-tertiary">{tr('No achievements in this category yet.')}</div>
            </div>
          )}

          {filtered.map((a) => {
            const pct = Math.min(100, Math.round((a.current / Math.max(1, a.target)) * 100))
            const pinned = allData.profile.showcase.includes(a.id)
            const ready = a.earned && !a.claimed
            return (
              <div key={a.id} className="col">
                <div
                  className={`achievement d-flex flex-column gap-3 h-100 p-3 gradey-card-hover ${a.earned ? 'achievement-earned' : ''} ${
                    ready ? 'achievement-claimable' : ''
                  }`}
                >
                  <div className="d-flex align-items-start gap-3">
                    <span className="icon-tile border position-relative">
                      <img
                        alt=""
                        src={a.icon}
                        width={40}
                        height={40}
                        className="pixelated object-fit-contain"
                        style={{ filter: a.earned ? undefined : 'grayscale(1) opacity(0.55)' }}
                      />
                      {ready && <span className="achievement-ready-dot" role="img" aria-label={tr('Ready to claim')} />}
                    </span>
                    <div className="flex-grow-1">
                      <div className="d-flex align-items-start justify-content-between gap-2">
                        <p className="h5">{a.name}</p>
                        <span className="badge rounded-pill bg-success-subtle text-success">+{a.expReward} EXP</span>
                      </div>
                      <p className="mt-1 text-body-secondary">{a.desc}</p>
                    </div>
                  </div>

                  {/* Progress bar */}
                  <div>
                    <div className="d-flex align-items-center justify-content-between small fw-semibold">
                      <span className={a.earned ? 'text-success' : 'text-primary-emphasis'}>
                        {a.earned ? tr('Completed') : a.current > 0 ? tr('In Progress') : tr('Locked')}
                      </span>
                      <span>
                        {a.current}/{a.target}
                      </span>
                    </div>
                    <Progress
                      sheen
                      value={pct}
                      label={tr('{name} progress', { name: a.name })}
                      color={a.earned ? '#286947' : undefined}
                      className="mt-1"
                    />
                  </div>

                  {/* Actions */}
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-auto">
                    {a.earned ? (
                      <>
                        <Btn v={pinned ? 'dark' : 'ghost'} size="sm" onClick={() => toggleShowcase(a)}>
                          {pinned ? tr('★ Pinned to Profile') : tr('Pin to Profile')}
                        </Btn>
                        {a.claimed ? (
                          <span className="badge badge-lg bg-body-secondary text-body-secondary">{tr('Reward Claimed ✓')}</span>
                        ) : (
                          <Btn size="sm" className="achievement-claim-btn" onClick={() => claimReward(a)}>
                            {tr('Claim +{exp} EXP', { exp: a.expReward })}
                          </Btn>
                        )}
                      </>
                    ) : (
                      <span className="small text-body-tertiary">{tr('Keep studying to unlock this milestone.')}</span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {reward && costume && (
        <CostumeReward cosmetic={costume} onClose={closeReward}>
          <span className="badge badge-lg rounded-pill reward-exp mt-3">{tr('★ +{exp} EXP Added', { exp: reward.expReward })}</span>
          <Btn className="w-100 mt-4" onClick={closeReward}>
            {tr('Awesome!')}
          </Btn>
        </CostumeReward>
      )}

      {/* Reward Unlocked modal (inspired by Figma Slide 16:9 - 1 #481:224) */}
      {reward &&
        !costume &&
        createPortal(
          <div className="modal d-block anim-backdrop-in" onMouseDown={(e) => e.target === e.currentTarget && closeReward()}>
            <div className="modal-dialog modal-dialog-centered modal-narrow">
              <div role="dialog" aria-modal="true" aria-label={reward.name} className="modal-content reward-card anim-card-pop">
                <div className="modal-body text-center">
                  <span className="reward-ribbon font-zilla">{tr('REWARD UNLOCKED')}</span>
                  <div className="mt-4">
                    <span className="icon-tile icon-tile-lg border bg-primary-subtle">
                      <img alt="" src={reward.icon} width={64} height={64} className="pixelated object-fit-contain" />
                    </span>
                  </div>
                  <h3 className="mt-3">{reward.name}</h3>
                  <p className="mt-1 text-body-secondary">{reward.desc}</p>
                  <span className="badge badge-lg rounded-pill reward-exp mt-3">{tr('★ +{exp} EXP Added', { exp: reward.expReward })}</span>
                  <Btn className="w-100 mt-4" onClick={closeReward}>
                    {tr('Awesome!')}
                  </Btn>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}

export default function Achievements() {
  return (
    <PageWrap>
      <AchievementsBoard />
    </PageWrap>
  )
}
