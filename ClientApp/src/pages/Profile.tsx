import { useMemo, useState } from 'react'
import { CharacterSprite } from '../components/Character'
import PixelLandscape, { ABOUT_LANDSCAPE } from '../components/PixelLandscape'
import { Btn, Card, CountPill, PageWrap, SectionTitle } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { dayKey } from '../lib/db'
import { achievements, className, formatDate, formatGrade, highestGrade, overallAverage, stats, streak } from '../lib/game'
import type { CoverTheme, Page } from '../lib/types'
import { AchievementsBoard } from './Achievements'

const BIO_MAX = 300

const COVER_STYLES: Record<CoverTheme, { label: string; bg: string; img?: string }> = {
  meadow: { label: 'Castle Meadow', bg: 'from-[#fff2cc] via-[#fde3a7] to-[#e9c884]' },
  frost: { label: 'Frost Kingdom', bg: 'from-[#d7ecf8] via-[#b7daf0] to-[#87b5d9]', img: '/assets/db12b0d9b87614b5.png' },
  ember: { label: 'Ember Realm', bg: 'from-[#f8cfa8] via-[#e39666] to-[#9b4e38]', img: '/assets/5931d065a30ed555.png' },
  starfall: { label: 'Starfall Isle', bg: 'from-[#d8cff5] via-[#a394db] to-[#514582]', img: '/assets/a8f7c18170e2140b.png' },
}
const COVER_ORDER: CoverTheme[] = ['meadow', 'frost', 'ember', 'starfall']

function YearlyHeatmap({ map }: { map: Record<string, number> }) {
  const weeks = 26
  const { cells, months } = useMemo(() => {
    const end = new Date()
    const start = new Date(end)
    start.setDate(end.getDate() - ((end.getDay() + 6) % 7) - (weeks - 1) * 7)
    const out: { k: string; n: number; future: boolean }[] = []
    const mLabels: { col: number; label: string }[] = []
    const d = new Date(start)
    let lastMonth = -1
    for (let i = 0; i < weeks * 7; i++) {
      if (i % 7 === 0 && d.getMonth() !== lastMonth) {
        mLabels.push({ col: Math.floor(i / 7), label: d.toLocaleString('en-US', { month: 'short' }) })
        lastMonth = d.getMonth()
      }
      out.push({ k: dayKey(d), n: map[dayKey(d)] ?? 0, future: d > end })
      d.setDate(d.getDate() + 1)
    }
    return { cells: out, months: mLabels }
  }, [map])

  const total = Object.values(map).reduce((a, b) => a + b, 0)
  const shade = (n: number) =>
    n === 0 ? '#f5ecd8' : n < 2 ? '#ffe59c' : n < 4 ? '#ffc14d' : n < 7 ? '#f78c28' : '#d95314'

  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto pb-1">
        <div className="w-max">
          {/* Month headers */}
          <div className="mb-1.5 flex pl-9 text-[11px] font-semibold text-[#7d6c54]">
            {Array.from({ length: weeks }, (_, col) => {
              const found = months.find((m) => m.col === col)
              return (
                <span key={col} className="w-[18px] shrink-0 text-left">
                  {found ? found.label : ''}
                </span>
              )
            })}
          </div>
          <div className="flex gap-2">
            <div className="flex w-7 flex-col justify-between py-0.5 text-[10.5px] font-medium text-[#8a7960]">
              <span>Mon</span>
              <span>Wed</span>
              <span>Fri</span>
            </div>
            <div className="grid grid-flow-col grid-rows-7 gap-[4px]">
              {cells.map((c) => (
                <span
                  key={c.k}
                  title={`${formatDate(c.k)} · ${c.n} activit${c.n === 1 ? 'y' : 'ies'}`}
                  className="size-[14px] rounded-[3px] border border-[#e6d4b0]/75 transition-transform duration-150 hover:scale-125 hover:border-[#b85a14]/60"
                  style={{
                    background: c.future ? 'transparent' : shade(c.n),
                    borderColor: c.future ? 'transparent' : undefined,
                  }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-medium text-[#6b5c47]">
        <span>{total} recorded study activities · {new Date().getFullYear()}</span>
        <span className="flex items-center gap-1.5">
          Less{' '}
          {[0, 1, 3, 5, 8].map((n) => (
            <span key={n} className="size-3 rounded-[3px] border border-[#e3cfa9]" style={{ background: shade(n) }} />
          ))}{' '}
          More
        </span>
      </div>
    </div>
  )
}

export default function Profile({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { data, account, update, toast } = useUser()
  const [tab, setTab] = useState<'overview' | 'achievements' | 'activity'>('overview')
  const [bio, setBio] = useState(data.profile.bio)
  const [editingBio, setEditingBio] = useState(false)
  const [actFilter, setActFilter] = useState<string>('all')

  const s = stats(data.exp)
  const avg = overallAverage(data.subjects)
  const hi = highestGrade(data.subjects)
  const ach = achievements(data)
  const showcase = ach.filter((a) => data.profile.showcase.includes(a.id) && a.earned)
  const coverKey: CoverTheme = data.profile.coverTheme ?? 'meadow'
  const cover = COVER_STYLES[coverKey]

  const cycleCover = () => {
    const next = COVER_ORDER[(COVER_ORDER.indexOf(coverKey) + 1) % COVER_ORDER.length]
    update((d) => {
      d.profile.coverTheme = next
    })
    toast(`Cover switched to ${COVER_STYLES[next].label}`)
  }

  const filteredActivity = data.activity.filter((a) => actFilter === 'all' || a.kind === actFilter)

  return (
    <PageWrap>
      {/* Profile Castle Cover Hero (Figma #359:491) */}
      <section className="overflow-hidden rounded-2xl border border-[#dfb970] bg-[#fffaf0] shadow-[0_14px_34px_-18px_rgba(44,41,62,0.22)]">
        {/* Cover banner */}
        <div className={`relative min-h-[210px] overflow-hidden bg-gradient-to-r ${cover.bg} px-6 py-6 sm:px-8`}>
          {cover.img ? (
            <img
              alt=""
              src={cover.img}
              className="pointer-events-none absolute inset-0 size-full object-cover opacity-35"
            />
          ) : (
            <PixelLandscape a={ABOUT_LANDSCAPE} className="opacity-85" />
          )}
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#fff6de]/92 via-[#fff6de]/72 to-transparent" />

          <div className="relative z-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            {/* Identity */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:gap-5">
              <div className="relative flex size-[116px] shrink-0 items-end justify-center overflow-hidden rounded-2xl border-2 border-[#fffaf0] bg-[#ffe4a0] shadow-md">
                <CharacterSprite avatar={data.profile.avatar} pose="idle" className="relative h-[132px] w-[96px] shrink-0 translate-y-1.5" />
              </div>
              <div className="min-w-0">
                <div className="inline-flex items-center gap-2 rounded-full bg-[#2c293e] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.1em] text-[#ffe4a0]">
                  Level {s.level} {className(data.profile.classId)}
                </div>
                <h1 className="mt-2 truncate text-[28px] font-extrabold leading-tight tracking-[-0.025em] text-[#2c293e] sm:text-[32px]">
                  {data.profile.displayName}
                </h1>
                <p className="text-[13.5px] font-medium text-[#5e4d37]">
                  @{account.username} · Joined {formatDate(account.createdAt)} · {streak(data.heatmap)}-day streak
                </p>
              </div>
            </div>

            {/* Cover & profile actions */}
            <div className="flex flex-wrap items-center gap-2">
              <Btn v="ghost" className="!bg-white/90 !py-2 !text-[13px]" onClick={cycleCover}>
                Change cover
              </Btn>
              <Btn v="ghost" className="!bg-white/90 !py-2 !text-[13px]" onClick={() => onNavigate('customize')}>
                Customize
              </Btn>
              <Btn v="dark" className="!py-2 !text-[13px]" onClick={() => onNavigate('settings')}>
                Edit profile
              </Btn>
            </div>
          </div>
        </div>

        {/* Summary KPIs + Section Tabs Bar (Figma #363:80) */}
        <div className="flex flex-col justify-between gap-4 border-t border-[#e6d3ad] bg-[#fffaf0] px-6 py-4 sm:flex-row sm:items-center sm:px-8">
          <div className="flex flex-wrap items-center gap-6 sm:gap-8">
            <div>
              <p className="text-[20px] font-bold tabular-nums text-[#2c293e]">{data.subjects.length}</p>
              <p className="text-[12px] font-medium text-[#7c6a50]">Subjects enrolled</p>
            </div>
            <div className="h-8 w-px bg-[#e6d3ad]" />
            <div>
              <p className="text-[20px] font-bold tabular-nums text-[#2c293e]">
                {formatGrade(avg, data.settings.gradeSystem)}
              </p>
              <p className="text-[12px] font-medium text-[#7c6a50]">Average grade</p>
            </div>
            <div className="h-8 w-px bg-[#e6d3ad]" />
            <div>
              <p className="text-[20px] font-bold tabular-nums text-[#286947]">
                {formatGrade(hi, data.settings.gradeSystem)}
              </p>
              <p className="text-[12px] font-medium text-[#7c6a50]">Highest grade</p>
            </div>
          </div>

          <div className="flex items-center gap-1 rounded-xl border border-[#e3cfa9] bg-[#f7eedb] p-1">
            {(
              [
                ['overview', 'Overview'],
                ['achievements', 'Achievements'],
                ['activity', 'Activity'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`cursor-pointer rounded-lg px-4 py-1.5 text-[13.5px] font-semibold transition-all ${
                  tab === id
                    ? 'bg-[#2c293e] text-[#fffbf2] shadow-xs'
                    : 'text-[#5e4d37] hover:text-[#2c293e]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Tab Content */}
      {tab === 'overview' && (
        <div className="flex flex-col gap-6">
          {/* Bio · About me (Figma #365:71) */}
          <Card className="flex flex-col gap-3.5 p-6 sm:p-7">
            <SectionTitle
              title="About me"
              right={
                !editingBio && (
                  <Btn
                    v={data.profile.bio ? 'ghost' : 'primary'}
                    className="!py-1.5 !text-[13px]"
                    onClick={() => {
                      setBio(data.profile.bio)
                      setEditingBio(true)
                    }}
                  >
                    {data.profile.bio ? 'Edit bio' : '+ Add bio'}
                  </Btn>
                )
              }
            />
            {editingBio ? (
              <div className="flex flex-col gap-2.5">
                <textarea
                  autoFocus
                  value={bio}
                  maxLength={BIO_MAX}
                  onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX))}
                  rows={4}
                  placeholder="Share a little about yourself, what you’re learning, or what inspires you…"
                  className="w-full resize-none rounded-xl border border-[#d6c29d] bg-white px-4 py-3 text-[14px] leading-relaxed text-[#2c293e] outline-none focus:border-[#c88d32] focus:ring-3 focus:ring-[#ffb545]/30"
                />
                <div className="flex items-center justify-between">
                  <span className={`text-[12px] font-medium ${bio.length >= BIO_MAX ? 'text-[#b8432e]' : 'text-[#7c6a50]'}`}>
                    {bio.length}/{BIO_MAX}
                  </span>
                  <div className="flex gap-2">
                    <Btn v="ghost" className="!py-1.5 !text-[13px]" onClick={() => setEditingBio(false)}>
                      Cancel
                    </Btn>
                    <Btn
                      className="!py-1.5 !text-[13px]"
                      onClick={() => {
                        update((d) => {
                          d.profile.bio = bio.trim()
                          log(d, 'Updated bio', 'profile')
                        })
                        setEditingBio(false)
                        toast('Bio saved')
                      }}
                    >
                      Save bio
                    </Btn>
                  </div>
                </div>
              </div>
            ) : (
              <p className="whitespace-pre-wrap text-[14.5px] leading-relaxed text-[#524636]">
                {data.profile.bio || 'Share a little about yourself, what you’re learning, or what inspires you.'}
              </p>
            )}
          </Card>

          {/* Achievement Showcase (Figma #364:72 — 3 featured milestones + pinned badges) */}
          <Card className="flex flex-col gap-5 p-6 sm:p-7">
            <SectionTitle
              title="Achievement showcase"
              sub="Milestones from your learning adventure, all in one place."
              right={
                <div className="flex items-center gap-2.5">
                  <CountPill>3 featured milestones</CountPill>
                  <Btn v="ghost" className="!py-1.5 !text-[13px]" onClick={() => setTab('achievements')}>
                    View all →
                  </Btn>
                </div>
              }
            />

            <div className="grid gap-4 md:grid-cols-3">
              <div className="rounded-2xl border border-[#e4cb93] bg-[#fdeec7] p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#84561b]">High Scorer</p>
                <p className="mt-2 text-[22px] font-bold tabular-nums text-[#2c293e]">
                  {hi != null ? `${formatGrade(hi, data.settings.gradeSystem)} highest` : 'No scores yet'}
                </p>
                <p className="mt-1 text-[13px] text-[#66543a]">Keep reaching for your personal best.</p>
              </div>
              <div className="rounded-2xl border border-[#cbd5b6] bg-[#e8edd8] p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#3c5933]">Curious Explorer</p>
                <p className="mt-2 text-[22px] font-bold tabular-nums text-[#2c293e]">
                  {data.subjects.length} subject{data.subjects.length === 1 ? '' : 's'} enrolled
                </p>
                <p className="mt-1 text-[13px] text-[#4c5b43]">A little curiosity opens a lot of doors.</p>
              </div>
              <div className="rounded-2xl border border-[#d9cbe4] bg-[#efe6f7] p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#594475]">Adventurer Rank</p>
                <p className="mt-2 text-[22px] font-bold text-[#2c293e]">
                  Level {s.level} {className(data.profile.classId)}
                </p>
                <p className="mt-1 text-[13px] text-[#5a4e6b]">{data.exp} total EXP earned so far.</p>
              </div>
            </div>

            {showcase.length > 0 && (
              <div className="flex flex-wrap gap-3 border-t border-[#ead9b6] pt-4">
                {showcase.map((a) => (
                  <div
                    key={a.id}
                    className="flex items-center gap-3 rounded-xl border border-[#e4cb93] bg-[#fffdf7] px-3.5 py-2.5"
                  >
                    <img alt="" className="pixelated size-10" src={a.icon} />
                    <div>
                      <p className="text-[13.5px] font-bold text-[#2c293e]">{a.name}</p>
                      <p className="text-[11.5px] text-[#7c6a50]">Pinned badge</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Learning activity · yearly heatmap (Figma #365:77) */}
          <Card className="flex flex-col gap-4 p-6 sm:p-7">
            <SectionTitle title="Learning activity" sub="Your progress throughout the journey." />
            <YearlyHeatmap map={data.heatmap} />
          </Card>
        </div>
      )}

      {tab === 'achievements' && <AchievementsBoard compact />}

      {tab === 'activity' && (
        <Card className="flex flex-col gap-4 p-6 sm:p-7">
          <SectionTitle
            title="Journey activity log"
            sub="Every completed level, study submission, daily quest, and milestone."
            right={<CountPill>{filteredActivity.length} entries</CountPill>}
          />
          <div className="flex flex-wrap gap-1.5">
            {['all', 'journey', 'quest', 'todo', 'subject', 'social', 'profile'].map((k) => (
              <button
                key={k}
                type="button"
                onClick={() => setActFilter(k)}
                className={`cursor-pointer rounded-full border px-3.5 py-1 text-[12.5px] font-semibold capitalize transition-colors ${
                  actFilter === k
                    ? 'border-[#2c293e] bg-[#2c293e] text-[#fffbf2]'
                    : 'border-[#e0cca5] bg-[#fffdf7] text-[#66563c] hover:bg-[#f7eedb]'
                }`}
              >
                {k}
              </button>
            ))}
          </div>

          <ol className="flex flex-col gap-1">
            {filteredActivity.length === 0 && (
              <p className="py-6 text-[14px] text-[#7a6950]">No activity logged in this category yet.</p>
            )}
            {filteredActivity.map((a, i) => {
              const day = formatDate(a.date)
              const showDay = i === 0 || formatDate(filteredActivity[i - 1].date) !== day
              return (
                <li key={a.id}>
                  {showDay && (
                    <p className="mb-1.5 mt-4 text-[11px] font-bold uppercase tracking-[0.12em] text-[#84561b] first:mt-0">
                      {day}
                    </p>
                  )}
                  <div className="flex items-center gap-3 border-l-2 border-[#e4cfa6] py-1.5 pl-4">
                    <span className="w-[62px] shrink-0 text-[12px] font-medium tabular-nums text-[#8a7960]">
                      {new Date(a.date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}
                    </span>
                    <span className="text-[13.5px] font-medium text-[#2c293e]">{a.text}</span>
                  </div>
                </li>
              )
            })}
          </ol>
        </Card>
      )}
    </PageWrap>
  )
}
