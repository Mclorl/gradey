import { useState } from 'react'
import { createPortal } from 'react-dom'
import { CharacterSprite, CLOTHES, HAIR } from '../components/Character'
import { Btn, Card, CountPill, PageWrap, Progress } from '../components/ui'
import { grantExp, log, useUser } from '../lib/AppContext'
import { achievements, cosmeticUnlockFor, cosmeticUnlockText, isCosmeticUnlocked, type Achievement, type CosmeticKind } from '../lib/game'

type Filter = 'all' | 'completed' | 'progress' | 'locked'

export function AchievementsBoard() {
  const { allData, update, toast } = useUser()
  const [filter, setFilter] = useState<Filter>('all')
  const [rewardModal, setRewardModal] = useState<Achievement | null>(null)
  const [cosmeticReward, setCosmeticReward] = useState<{ kind: CosmeticKind; index: number; achievementName: string } | null>(null)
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
      if (sc.includes(a.id)) d.profile.showcase = sc.filter((x) => x !== a.id)
      else if (sc.length < 3) sc.push(a.id)
      else toast('You can pin up to 3 badges on your Profile showcase.')
    })
  }

  const claimReward = (a: Achievement) => {
    if (!a.earned || a.claimed) return
    const cosmeticForAchievement = (['hair', 'clothes'] as CosmeticKind[]).flatMap((kind) =>
      (kind === 'hair' ? HAIR : CLOTHES).map((_, index) => ({ kind, index, rule: cosmeticUnlockFor(kind, index) })),
    ).find((c) => c.rule?.achievementIds.includes(a.id) && isCosmeticUnlocked(allData, c.kind, c.index))
    update((d) => {
      if (!d.claimedAchievements.includes(a.id)) {
        d.claimedAchievements.push(a.id)
        grantExp(d, a.expReward, `Achievement: ${a.name}`)
        log(d, `Claimed achievement reward: ${a.name} (+${a.expReward} EXP)`, 'profile')
      }
      const seenA = d.seenAchievementUnlocks ?? (d.seenAchievementUnlocks = [])
      if (!seenA.includes(a.id)) seenA.push(a.id)
    })
    setRewardModal(a)
    if (cosmeticForAchievement) setCosmeticReward({ kind: cosmeticForAchievement.kind, index: cosmeticForAchievement.index, achievementName: a.name })
  }

  const cosmeticLayer = cosmeticReward ? (cosmeticReward.kind === 'hair' ? HAIR[cosmeticReward.index] : CLOTHES[cosmeticReward.index]) : null
  const cosmeticAvatar = cosmeticReward ? { ...allData.profile.avatar, [cosmeticReward.kind]: cosmeticReward.index } : allData.profile.avatar
  const cosmeticText = cosmeticReward ? cosmeticUnlockText(allData, cosmeticReward.kind, cosmeticReward.index) : ''

  return (
    <>
      <Card>
        <div className="d-flex flex-wrap align-items-center justify-content-between gap-3">
          <div>
            <h2>Achievements</h2>
            <p className="text-body-secondary">Track your milestones, claim bonus EXP, and pin badges to your profile.</p>
          </div>
          <CountPill>{completedCount} of {all.length} completed</CountPill>
        </div>

        <div className="d-flex flex-wrap gap-2 mt-3">
          {([['all','All'],['completed','Completed'],['progress','In Progress'],['locked','Locked']] as const).map(([id,label]) => (
            <button key={id} type="button" onClick={() => setFilter(id)} className={`btn btn-sm rounded-pill ${filter === id ? 'btn-dark' : 'btn-light'}`}>
              {label}
            </button>
          ))}
        </div>

        <div className="row row-cols-1 row-cols-md-2 g-3 mt-2 anim-stagger">
          {filtered.length === 0 && (
            <div className="col-md-12"><div className="empty-state py-5 text-body-tertiary">No achievements in this category yet.</div></div>
          )}
          {filtered.map((a) => {
            const pct = Math.min(100, Math.round((a.current / Math.max(1, a.target)) * 100))
            const pinned = allData.profile.showcase.includes(a.id)
            const ready = a.earned && !a.claimed
            return (
              <div key={a.id} className="col">
                <div className={`achievement d-flex flex-column gap-3 h-100 p-3 gradey-card-hover ${a.earned ? 'achievement-earned' : ''} ${ready ? 'achievement-claimable' : ''}`}>
                  <div className="d-flex align-items-start gap-3">
                    <span className="icon-tile border position-relative">
                      <img alt="" src={a.icon} width={40} height={40} className="pixelated object-fit-contain" style={{ filter: a.earned ? undefined : 'grayscale(1) opacity(0.55)' }} />
                      {ready && <span className="achievement-ready-dot" aria-label="Ready to claim" />}
                    </span>
                    <div className="flex-grow-1">
                      <div className="d-flex align-items-start justify-content-between gap-2">
                        <p className="h5">{a.name}</p>
                        <span className="badge rounded-pill bg-success-subtle text-success">+{a.expReward} EXP</span>
                      </div>
                      <p className="mt-1 text-body-secondary">{a.desc}</p>
                    </div>
                  </div>

                  <div>
                    <div className="d-flex align-items-center justify-content-between small fw-semibold">
                      <span className={a.earned ? 'text-success' : 'text-primary-emphasis'}>{a.earned ? 'Completed' : a.current > 0 ? 'In progress' : 'Locked'}</span>
                      <span>{a.current}/{a.target}</span>
                    </div>
                    <Progress sheen value={pct} label={`${a.name} progress`} color={a.earned ? '#286947' : undefined} className="mt-1" />
                  </div>

                  <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mt-auto">
                    {a.earned ? (
                      <>
                        <Btn v={pinned ? 'dark' : 'ghost'} size="sm" onClick={() => toggleShowcase(a)}>{pinned ? 'Pinned to Profile' : 'Pin to Profile'}</Btn>
                        {a.claimed ? (
                          <span className="badge badge-lg bg-body-secondary text-body-secondary">Reward Claimed ✓</span>
                        ) : (
                          <Btn size="sm" className="achievement-claim-btn" onClick={() => claimReward(a)}>Claim +{a.expReward} EXP</Btn>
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


      {rewardModal && !cosmeticReward &&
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
                  <span className="badge badge-lg rounded-pill reward-exp mt-3">+{rewardModal.expReward} EXP Added</span>
                  <Btn className="w-100 mt-4" onClick={() => setRewardModal(null)}>Awesome!</Btn>
                </div>
              </div>
            </div>
          </div>,
          document.body,
        )}

      {cosmeticReward && cosmeticLayer &&
        createPortal(
          <div
            className="modal d-block anim-backdrop-in"
            onMouseDown={(e) => {
              if (e.target === e.currentTarget) {
                setCosmeticReward(null)
                setRewardModal(null)
              }
            }}
          >
            <div className="modal-dialog modal-dialog-centered modal-narrow">
              <div role="dialog" aria-modal="true" className="modal-content reward-card anim-card-pop">
                <div className="modal-body text-center">
                  <span className="reward-ribbon font-zilla">NEW COSTUME UNLOCKED</span>
                  <div className="cosmetic-reward-stage mt-4 mx-auto">
                    <CharacterSprite avatar={cosmeticAvatar} pose="idle" className="reward-sprite" />
                  </div>
                  <h3 className="mt-3">{cosmeticLayer.name}</h3>
                  <p className="mt-1 text-body-secondary">
                    {cosmeticReward.kind === 'hair' ? 'New hair style' : 'New clothing'} unlocked for your avatar.
                  </p>
                  <p className="small text-body-tertiary mt-2">
                    {cosmeticText.replace('Unlock by completing: ', 'Unlocked by completing: ') || `Achievement: ${cosmeticReward.achievementName}`}
                  </p>
                  {rewardModal && (
                    <span className="badge badge-lg rounded-pill reward-exp mt-3">+{rewardModal.expReward} EXP Added</span>
                  )}
                  <Btn
                    className="w-100 mt-4"
                    onClick={() => {
                      setCosmeticReward(null)
                      setRewardModal(null)
                    }}
                  >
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
