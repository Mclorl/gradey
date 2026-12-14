import { useState } from 'react'
import { createPortal } from 'react-dom'
import { Btn, Card, CountPill, PageWrap } from '../components/ui'
import { grantExp, log, useUser } from '../lib/AppContext'
import { achievements, type Achievement } from '../lib/game'

type Filter = 'all' | 'completed' | 'progress' | 'locked'

/** Reusable Figma-aligned Achievements Grid (used on both /Achievements and Profile -> Achievements tab). */
export function AchievementsBoard({ compact = false }: { compact?: boolean }) {
  const { data, update, toast } = useUser()
  const [filter, setFilter] = useState<Filter>('all')
  const [rewardModal, setRewardModal] = useState<Achievement | null>(null)

  const all = achievements(data)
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
      <Card className={compact ? 'p-6' : 'p-6 sm:p-7'}>
        {/* Heading + Completion summary (Figma #507:217) */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-[24px] font-bold tracking-[-0.02em] text-[#2c293e]">Achievements</h2>
            <p className="mt-0.5 text-[14px] text-[#6b5c47]">Track your milestones, claim bonus EXP, and pin badges to your profile.</p>
          </div>
          <CountPill>
            {completedCount} of {all.length} completed
          </CountPill>
        </div>

        {/* Filter bar (Figma #507:224) */}
        <div className="mt-5 flex flex-wrap gap-2">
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
              className={`h-9 cursor-pointer rounded-full border px-4 text-[13.5px] font-semibold transition-all ${
                filter === id
                  ? 'border-[#2c293e] bg-[#2c293e] text-[#fffbf2]'
                  : 'border-[#e0cca5] bg-[#fffdf7] text-[#5e4d37] hover:bg-[#f7eedb]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* 2-Column Achievement Grid (Figma #507:233) */}
        <div className="anim-stagger mt-6 grid gap-4 md:grid-cols-2">
          {filtered.length === 0 && (
            <div className="col-span-full rounded-xl border border-dashed border-[#dcc69d] bg-[#fffdf7] py-10 text-center text-[14px] text-[#7a6950]">
              No achievements in this category yet.
            </div>
          )}

          {filtered.map((a) => {
            const pct = Math.min(100, Math.round((a.current / Math.max(1, a.target)) * 100))
            const pinned = data.profile.showcase.includes(a.id)
            return (
              <div
                key={a.id}
                className={`gradey-card-hover flex flex-col gap-4 rounded-2xl border p-5 ${
                  a.earned
                    ? 'border-[#c49f55] bg-gradient-to-br from-[#fffdf7] to-[#fff2cc]'
                    : 'border-[#e6d3ad] bg-[#fffdf7]'
                }`}
              >
                <div className="flex items-start gap-3.5">
                  <div
                    className={`flex size-14 shrink-0 items-center justify-center rounded-2xl border ${
                      a.earned ? 'border-[#e2c278] bg-[#ffebaf]' : 'border-[#e6d7b9] bg-[#f6eedb]'
                    }`}
                  >
                    <img
                      alt=""
                      src={a.icon}
                      className="pixelated size-10 object-contain"
                      style={{ filter: a.earned ? undefined : 'grayscale(1) opacity(0.55)' }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[16px] font-bold leading-snug text-[#2c293e]">{a.name}</p>
                      <span className="shrink-0 rounded-full bg-[#e6f3e2] px-2.5 py-0.5 text-[11.5px] font-bold text-[#286947]">
                        +{a.expReward} EXP
                      </span>
                    </div>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-[#6b5c47]">{a.desc}</p>
                  </div>
                </div>

                {/* Progress bar */}
                <div>
                  <div className="flex items-center justify-between text-[12px] font-semibold">
                    <span className={a.earned ? 'text-[#286947]' : 'text-[#84561b]'}>
                      {a.earned ? 'Completed' : a.current > 0 ? 'In progress' : 'Locked'}
                    </span>
                    <span className="tabular-nums text-[#2c293e]">
                      {a.current}/{a.target}
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-[#efe3c8]">
                    <div
                      className="gradey-bar-sheen h-full rounded-full transition-[width] duration-600 ease-[cubic-bezier(0.16,1,0.3,1)]"
                      style={{ width: `${pct}%`, background: a.earned ? '#286947' : '#ffb545' }}
                    />
                  </div>
                </div>

                {/* Actions */}
                <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-1">
                  {a.earned ? (
                    <>
                      <button
                        type="button"
                        onClick={() => toggleShowcase(a)}
                        className={`cursor-pointer rounded-lg border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
                          pinned
                            ? 'border-[#2c293e] bg-[#2c293e] text-[#ffd470]'
                            : 'border-[#dcc69d] bg-white text-[#2c293e] hover:bg-[#f7eedb]'
                        }`}
                      >
                        {pinned ? '★ Pinned to Profile' : 'Pin to Profile'}
                      </button>
                      {a.claimed ? (
                        <span className="rounded-lg bg-[#e6e2da] px-3 py-1.5 text-[12px] font-semibold text-[#6b6156]">
                          Reward Claimed ✓
                        </span>
                      ) : (
                        <Btn v="primary" className="!py-1.5 !text-[12.5px]" onClick={() => claimReward(a)}>
                          Claim +{a.expReward} EXP
                        </Btn>
                      )}
                    </>
                  ) : (
                    <span className="text-[12px] text-[#8a7960]">Keep studying to unlock this milestone.</span>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </Card>

      {/* Reward Unlocked modal (inspired by Figma Slide 16:9 - 1 #481:224) */}
      {rewardModal &&
        createPortal(
          <div
            className="anim-backdrop-in fixed inset-0 z-[110] flex items-center justify-center bg-[#181524]/60 p-4 backdrop-blur-[3px]"
            onMouseDown={(e) => e.target === e.currentTarget && setRewardModal(null)}
          >
            <div
              role="dialog"
              aria-modal="true"
              className="anim-card-pop relative flex w-full max-w-[400px] flex-col items-center rounded-3xl border-4 border-[#774827] bg-[#fff4d4] p-7 text-center shadow-[0_28px_60px_rgba(24,18,12,0.48)]"
            >
              <span className="rounded-xl border-2 border-[#1b503b] bg-[#286947] px-5 py-1.5 font-zilla text-[19px] tracking-wide text-[#fffdf1] shadow-sm">
                REWARD UNLOCKED
              </span>
              <div className="mt-5 flex size-24 items-center justify-center rounded-3xl border-2 border-[#e4c171] bg-[#ffefc0] shadow-inner">
                <img alt="" src={rewardModal.icon} className="pixelated size-16 object-contain" />
              </div>
              <h3 className="mt-4 text-[22px] font-bold text-[#2c293e]">{rewardModal.name}</h3>
              <p className="mt-1 text-[13.5px] text-[#6b5c47]">{rewardModal.desc}</p>
              <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#213954] bg-[#315e8e] px-4 py-1 text-[13px] font-bold text-[#ffeb99]">
                ★ +{rewardModal.expReward} EXP Added
              </div>
              <Btn v="primary" className="mt-6 w-full" onClick={() => setRewardModal(null)}>
                Awesome!
              </Btn>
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
