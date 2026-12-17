import { useMemo, useState } from 'react'
import Character from '../components/Character'
import { Btn, Card, CountPill, Dialog, PageWrap, SectionTitle } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { dayKey } from '../lib/db'
import { achievements, className, formatDate, stats, streak } from '../lib/game'
import type { Page } from '../lib/types'

const BIO_MAX = 300

function Heatmap({ map }: { map: Record<string, number> }) {
  const weeks = 20
  const cells = useMemo(() => {
    const end = new Date()
    // Columns are Monday-start weeks ending with the current week.
    const start = new Date(end)
    start.setDate(end.getDate() - ((end.getDay() + 6) % 7) - (weeks - 1) * 7)
    const out: { k: string; n: number; future: boolean }[] = []
    const d = new Date(start)
    for (let i = 0; i < weeks * 7; i++) {
      out.push({ k: dayKey(d), n: map[dayKey(d)] ?? 0, future: d > end })
      d.setDate(d.getDate() + 1)
    }
    return out
  }, [map])
  const total = Object.values(map).reduce((a, b) => a + b, 0)
  const shade = (n: number) => (n === 0 ? '#f6edd8' : n < 2 ? '#c9e2bd' : n < 4 ? '#86bf72' : n < 7 ? '#4f9a46' : '#286947')
  return (
    <div className="flex flex-col gap-3">
      <div className="overflow-x-auto pb-1">
        <div className="grid w-max grid-flow-col grid-rows-7 gap-[4px]">
          {cells.map((c) => (
            <span key={c.k} title={`${formatDate(c.k)} · ${c.n} activit${c.n === 1 ? 'y' : 'ies'}`} className="size-[14px] rounded-[3px] border border-[#e6d1a7]/70 transition-colors" style={{ background: c.future ? 'transparent' : shade(c.n), borderColor: c.future ? 'transparent' : undefined }} />
          ))}
        </div>
      </div>
      <div className="font-inter-medium flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#66563c]">
        <span>{total} activities in the last {weeks} weeks</span>
        <span className="flex items-center gap-1">
          Less {[0, 1, 3, 5, 8].map((n) => <span key={n} className="size-[12px] rounded-[3px]" style={{ background: shade(n) }} />)} More
        </span>
      </div>
    </div>
  )
}

export default function Profile({ onNavigate }: { onNavigate: (p: Page) => void }) {
  const { data, account, update, toast } = useUser()
  const s = stats(data.exp)
  const [bio, setBio] = useState(data.profile.bio)
  const [editingBio, setEditingBio] = useState(false)
  const [showAll, setShowAll] = useState(false)
  const ach = achievements(data)
  const showcase = ach.filter((a) => data.profile.showcase.includes(a.id) && a.earned)
  const journeyLog = data.activity

  return (
    <PageWrap>
      <Card thick className="flex flex-col gap-6 px-6 py-7 md:flex-row md:items-center md:px-8">
        <div className="flex size-[150px] shrink-0 items-end justify-center self-center rounded-[16px] bg-[#ffe4a0]">
          <Character avatar={data.profile.avatar} size={112} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <p className="font-inter-bold text-[12px] tracking-[0.12em] text-[#84561b]">
            {className(data.profile.classId).toUpperCase()} · LEVEL {s.level}
          </p>
          <p className="font-inter-bold text-[30px] leading-tight text-[#2c293e]">{data.profile.displayName}</p>
          <p className="font-inter-regular text-[14px] text-[#9c855f]">@{account.username} · joined {formatDate(account.createdAt)}</p>
          <div className="mt-1 flex flex-wrap gap-2">
            {[
              ['EXP', `${data.exp}`],
              ['HP', `${s.hp}`],
              ['Mana', `${s.mana}`],
              ['Streak', `${streak(data.heatmap)}d`],
              ['Friends', `${data.friends.length}`],
            ].map(([k, v]) => (
              <span key={k} className="font-inter-semibold rounded-full border border-[#e6d1a7] bg-white/70 px-3 py-1 text-[13px] text-[#2c293e]">
                <span className="text-[#84561b]">{k}</span> {v}
              </span>
            ))}
          </div>
        </div>
        <div className="flex shrink-0 flex-col gap-2">
          <Btn v="dark" onClick={() => onNavigate('customize')}>
            Customize character
          </Btn>
          <Btn v="ghost" onClick={() => onNavigate('settings')}>
            Edit account
          </Btn>
        </div>
      </Card>

      <div className="grid gap-[28px] lg:grid-cols-[minmax(0,1fr)_420px]">
        <div className="flex min-w-0 flex-col gap-[28px]">
          {/* Bio */}
          <Card className="flex flex-col gap-4 px-6 py-6">
            <SectionTitle title="Bio" right={!editingBio && <Btn v={data.profile.bio ? 'ghost' : 'primary'} onClick={() => (setBio(data.profile.bio), setEditingBio(true))}>{data.profile.bio ? 'Edit bio' : '+ Add Bio'}</Btn>} />
            {editingBio ? (
              <div className="flex flex-col gap-2">
                <textarea
                  autoFocus
                  value={bio}
                  maxLength={BIO_MAX}
                  onChange={(e) => setBio(e.target.value.slice(0, BIO_MAX))}
                  rows={4}
                  placeholder="Tell your study circle about yourself…"
                  className="font-inter-regular w-full resize-none rounded-[9px] border border-[#b9a98c] bg-white px-[13px] py-[10px] text-[14px] leading-[21px] text-[#44384a] outline-none focus:shadow-[0_0_0_3px_#ffb54566]"
                />
                <div className="flex items-center justify-between">
                  <span className={`font-inter-medium text-[12px] ${bio.length >= BIO_MAX ? 'text-[#a8452f]' : 'text-[#66563c]'}`}>
                    {bio.length}/{BIO_MAX}
                  </span>
                  <div className="flex gap-2">
                    <Btn v="ghost" onClick={() => setEditingBio(false)}>
                      Cancel
                    </Btn>
                    <Btn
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
              <p className="font-inter-regular whitespace-pre-wrap text-[15px] leading-[22px] text-[#454545]">{data.profile.bio || 'No bio yet. Add one so friends know what you’re studying.'}</p>
            )}
          </Card>

          {/* Heatmap */}
          <Card className="flex flex-col gap-4 px-6 py-6">
            <SectionTitle title="Study Heatmap" sub="Fills in as you complete levels, quests and tasks" />
            <Heatmap map={data.heatmap} />
          </Card>

          {/* Achievements */}
          <Card className="flex flex-col gap-4 px-6 py-6">
            <SectionTitle title="Achievements" sub="Showcase up to 3 badges on your profile" right={<Btn v="ghost" onClick={() => setShowAll(true)}>View all</Btn>} />
            <div className="flex flex-wrap gap-3">
              {showcase.length === 0 && <p className="font-inter-regular text-[14px] text-[#66563c]">{ach.some((a) => a.earned) ? 'Open View all to pick badges to showcase.' : 'Earn badges by completing levels, quests and tasks.'}</p>}
              {showcase.map((a) => (
                <div key={a.id} className="flex w-[150px] flex-col items-center gap-1 rounded-[14px] border border-[#e4cb93] bg-[#fdeec7] p-3 text-center">
                  <img alt="" className="pixelated size-[64px]" src={a.icon} />
                  <p className="font-inter-bold text-[14px] text-[#2c293e]">{a.name}</p>
                </div>
              ))}
            </div>
          </Card>
        </div>

        {/* Activity */}
        <Card className="flex max-h-[900px] flex-col gap-4 px-6 py-6">
          <SectionTitle title="Activity" right={<CountPill>{journeyLog.length} entries</CountPill>} />
          <ol className="flex flex-col gap-0 overflow-auto">
            {journeyLog.length === 0 && <p className="font-inter-regular text-[14px] text-[#66563c]">Your journey log will appear here.</p>}
            {journeyLog.map((a, i) => {
              const day = formatDate(a.date)
              const showDay = i === 0 || formatDate(journeyLog[i - 1].date) !== day
              return (
                <li key={a.id}>
                  {showDay && <p className="font-inter-bold mb-1 mt-3 text-[12px] tracking-[0.08em] text-[#84561b] first:mt-0">{day.toUpperCase()}</p>}
                  <div className="flex gap-3 border-l-2 border-[#e6d1a7] py-1.5 pl-3">
                    <span className="font-inter-medium w-[52px] shrink-0 text-[12px] text-[#9c855f]">{new Date(a.date).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}</span>
                    <span className="font-inter-medium text-[13px] text-[#2c293e]">{a.text}</span>
                  </div>
                </li>
              )
            })}
          </ol>
        </Card>
      </div>

      {showAll && (
        <Dialog eyebrow="PROFILE" title="Achievements" onClose={() => setShowAll(false)} width={720} description="Select up to 3 earned badges to showcase on your profile.">
          <div className="grid max-h-[55vh] grid-cols-2 gap-3 overflow-auto sm:grid-cols-4">
            {ach.map((a) => {
              const on = data.profile.showcase.includes(a.id)
              return (
                <button
                  key={a.id}
                  type="button"
                  disabled={!a.earned}
                  aria-pressed={on}
                  onClick={() =>
                    update((d) => {
                      const sc = d.profile.showcase
                      if (sc.includes(a.id)) d.profile.showcase = sc.filter((x) => x !== a.id)
                      else if (sc.length < 3) sc.push(a.id)
                      else toast('You can showcase up to 3 badges')
                    })
                  }
                  className={`relative flex flex-col items-center gap-1 rounded-[14px] border-2 p-3 text-center transition-transform enabled:cursor-pointer enabled:hover:-translate-y-0.5 ${on ? 'border-[#2c293e] bg-[#ffe4a0]' : 'border-[#dcc69d] bg-[#fffcf5]'} disabled:opacity-60`}
                >
                  {on && <span className="font-inter-bold absolute right-2 top-2 rounded-full bg-[#2c293e] px-1.5 text-[10px] text-[#ffcd52]">★</span>}
                  <img alt="" className="pixelated size-[56px]" style={{ filter: a.earned ? undefined : 'grayscale(1)' }} src={a.icon} />
                  <p className="font-inter-bold text-[13px] text-[#2c293e]">{a.name}</p>
                  <p className="font-inter-regular text-[11px] leading-[15px] text-[#66563c]">{a.desc}</p>
                  {!a.earned && <p className="font-inter-bold text-[10px] text-[#9c855f]">LOCKED</p>}
                </button>
              )
            })}
          </div>
          <div className="flex items-center justify-between">
            <p className="font-inter-medium text-[13px] text-[#66563c]">{data.profile.showcase.length}/3 selected</p>
            <Btn onClick={() => setShowAll(false)}>Done</Btn>
          </div>
        </Dialog>
      )}
    </PageWrap>
  )
}
