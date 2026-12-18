import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Btn, Card, CountPill, PageWrap, Progress } from '../components/ui'
import { grantExp, log, useUser } from '../lib/AppContext'
import { achievements, type Achievement } from '../lib/game'

type Filter = 'all' | 'completed' | 'progress' | 'locked'

/** Reusable Figma-aligned Achievements Grid (used on both /Achievements and Profile -> Achievements tab). */
export function AchievementsBoard() {
  const { allData, update, toast } = useUser()
  const [filter, setFilter] = useState<Filter>('all')
  const [rewardModal, setRewardModal] = useState<Achievement | null>(null)

  const all = achievements(allData)
  const completedCount = all.filter((a) => a.earned).length

  const filtered = all.filter((a) => {
    if (filter === 'completed') return a.earned
    if (filter === 'progress') return !a.earned && a.current > 0
    if (filter === 'locked') return !a.earned && a.current === 0
    return true
  })

  const toggleShowcase = (a: Achievement) => {
    if (!a.earned) return
    update((d) => {
      const sc = d.profile.showcase
      if (sc.includes(a.id)) {
        d.profile.showcase = sc.filter((x) => x !== a.id)
      } else if (sc.length < 3) {
        sc.push(a.id)
      } else {
        toast('You can pin up to 3 badges on your Profile showcase.')
      }
    })
  }

  const claimReward = (a: Achievement) => {
    if (!a.earned || a.claimed) return
    update((d) => {
      if (!d.claimedAchievements.includes(a.id)) {
        d.claimedAchievements.push(a.id)
        grantExp(d, a.expReward, `Achievement: ${a.name}`)
        log(d, `Claimed achievement reward “${a.name}” (+${a.expReward} EXP)`, 'profile')
      }
    })
    setRewardModal(a)
  }

  return (
    <>
      <Card>
        {/* Heading + Completion summary (Figma #507:217) */}
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h2>Achievements</h2>
            <p className="text-body-secondary">Track your milestones, claim bonus EXP, and pin badges to your profile.</p>
          </div>
          <CountPill>
            {completedCount} of {all.length} completed
          </CountPill>
        </div>

        {/* Filter bar (Figma #507:224) */}
        <div className="d-flex flex-wrap gap-2 mt-3">
          {(
            [
              ['all', 'All'],
              ['completed', 'Completed'],
              ['progress', 'In Progress'],
              ['locked', 'Locked'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`btn btn-sm rounded-pill ${filter === id ? 'btn-dark' : 'btn-light'}`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 2-Column Achievement Grid (Figma #507:233) */}
        <div className="row row-cols-1 row-cols-md-2 g-3 mt-2 anim-stagger">
          {filtered.length === 0 && (
            <div className="col-md-12">
              <div className="empty-state py-5 text-body-tertiary">No achievements in this category yet.</div>
            </div>
          )}

          {filtered.map((a) => {
            const pct = Math.min(100, Math.round((a.current / Math.max(1, a.target)) * 100))
            const pinned = allData.profile.showcase.includes(a.id)
            return (
              <div key={a.id} className="col">
                <div className={`achievement d-flex flex-column gap-3 h-100 p-3 gradey-card-hover ${a.earned ? 'achievement-earned' : ''}`}>
                  <div className="d-flex align-items-start gap-3">
                    <span className="icon-tile border">
                      <img
                        alt=""
                        src={a.icon}
                        width={40}
                        height={40}
                        className="pixelated object-fit-contain"
                        style={{ filter: a.earned ? undefined : 'grayscale(1) opacity(0.55)' }}
                      />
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
                        {a.earned ? 'Completed' : a.current > 0 ? 'In progress' : 'Locked'}
                      </span>
                      <span>
                        {a.current}/{a.target}
                      </span>
                    </div>
                    <Progress sheen value={pct} label={`${a.name} progress`} color={a.earned ? '#286947' : undefined} className="mt-1" />
                  </div>

                  {/* Actions */}
                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-auto">
                    {a.earned ? (
                      <>
                        <Btn v={pinned ? 'dark' : 'ghost'} size="sm" onClick={() => toggleShowcase(a)}>
                          {pinned ? '★ Pinned to Profile' : 'Pin to Profile'}
                        </Btn>
                        {a.claimed ? (
                          <span className="badge badge-lg bg-body-secondary text-body-secondary">Reward Claimed ✓</span>
                        ) : (
                          <Btn size="sm" onClick={() => claimReward(a)}>
                            Claim +{a.expReward} EXP
                          </Btn>
                        )}
                      </>
                    ) : (
                      <span className="small text-body-tertiary">Keep studying to unlock this milestone.</span>
                    )}
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* Reward Unlocked modal (inspired by Figma Slide 16:9 - 1 #481:224) */}
      {rewardModal &&
        createPortal(
          <div className="modal d-block anim-backdrop-in" onMouseDown={(e) => e.target === e.currentTarget && setRewardModal(null)}>
            <div className="modal-dialog modal-dialog-centered modal-narrow">
              <div role="dialog" aria-modal="true" className="modal-content reward-card anim-card-pop">
                <div className="modal-body text-center">
                  <span className="reward-ribbon font-zilla">REWARD UNLOCKED</span>
                  <div className="mt-4">
                    <span className="icon-tile icon-tile-lg border bg-primary-subtle">
                      <img alt="" src={rewardModal.icon} width={64} height={64} className="pixelated object-fit-contain" />
                    </span>
                  </div>
                  <h3 className="mt-3">{rewardModal.name}</h3>
                  <p className="mt-1 text-body-secondary">{rewardModal.desc}</p>
                  <span className="badge badge-lg rounded-pill reward-exp mt-3">★ +{rewardModal.expReward} EXP Added</span>
                  <Btn className="w-100 mt-4" onClick={() => setRewardModal(null)}>
                    Awesome!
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
