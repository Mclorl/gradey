import { useMemo, useState } from 'react'
import { AvatarBubble } from '../components/Character'
import { PageWrap } from '../components/ui'
import { log, useUser } from '../lib/AppContext'
import { listAccounts, loadData, patchOther } from '../lib/db'
import { className, stats, streak, weeklyExp } from '../lib/game'
import type { UserData } from '../lib/types'

interface Person {
  id: string
  username: string
  name: string
  data: UserData
  level: number
  streak: number
  weekly: number
}

function people(meId: string, me: UserData): Person[] {
  return listAccounts().flatMap((a) => {
    const d = a.id === meId ? me : loadData(a.id)
    if (!d) return []
    return [{ id: a.id, username: a.username, name: d.profile.displayName || a.username, data: d, level: stats(d.exp).level, streak: streak(d.heatmap), weekly: weeklyExp(d) }]
  })
}

function StreakPill({ days }: { days: number }) {
  return (
    <span className="relative inline-block h-[21.836px] w-[111px] shrink-0 rounded-[12.738px] bg-[#ff683a59]">
      <img alt="" className="absolute left-[14.5px] top-[3.6px] h-[13.6px] w-[11.9px]" src="/assets/ca2fc5547b041b46.svg" />
      <img alt="" className="absolute left-[18.5px] top-[11.4px] h-[3.9px] w-[4.9px]" src="/assets/95bf473c6495cf44.svg" />
      <span className="font-inter-semibold absolute left-[34.6px] top-[3.64px] whitespace-nowrap text-[9.951px] leading-[14.927px] text-[#f9921c]">{days}-Day Streak</span>
    </span>
  )
}

function status(d: UserData) {
  const mins = (Date.now() - new Date(d.lastActive).getTime()) / 60000
  if (mins < 5) return { text: 'Online', color: '#2f6e3b', dot: '/assets/0ae4a55abfa29a81.svg' }
  const ago = mins < 60 ? `${Math.round(mins)}m ago` : mins < 1440 ? `${Math.round(mins / 60)}h ago` : `${Math.round(mins / 1440)}d ago`
  return { text: `Offline | ${ago}`, color: '#767676', dot: '/assets/1f7ac04e7879df13.svg' }
}

function Identity({ p }: { p: Person }) {
  return (
    <div className="flex min-w-0 items-center gap-[5px]">
      <AvatarBubble avatar={p.data.profile.avatar} size={32} />
      <div className="ml-[2px] min-w-0">
        <p className="font-inter-semibold truncate text-[12.949px] leading-[17px] text-[#2c293e]">{p.name}</p>
        <p className="font-inter-regular truncate text-[9.712px] leading-[17.169px] text-[#9c855f]">
          @{p.username} | Lvl {p.level} {className(p.data.profile.classId).split(' ').pop()}
        </p>
      </div>
    </div>
  )
}

const tiny = 'font-inter-medium h-[21.507px] cursor-pointer rounded-[10.754px] border-[1.303px] border-[#2c293e] px-[10px] text-[11.173px] transition-transform hover:-translate-y-0.5 active:scale-95'
const MEDALS = ['/assets/8d32544f4fff6207.svg', '/assets/973c38ba66c205d3.svg', '/assets/090230f74ee6972f.svg']

export default function Friends() {
  const { data, account, update, toast, refresh } = useUser()
  const [q, setQ] = useState('')
  const [msg, setMsg] = useState('')
  const [unfriend, setUnfriend] = useState(false)
  const [sort, setSort] = useState<'streak' | 'level' | 'name'>('streak')
  const [allPending, setAllPending] = useState(false)
  const [scope, setScope] = useState<'friends' | 'everyone'>('friends')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const everyone = useMemo(() => people(account.id, data), [data, account.id])
  const byId = (id: string) => everyone.find((p) => p.id === id)
  const results = q.trim() ? everyone.filter((p) => p.id !== account.id && (p.username.toLowerCase().includes(q.trim().replace(/^@/, '').toLowerCase()) || p.name.toLowerCase().includes(q.trim().toLowerCase()))).slice(0, 5) : []

  const friends = data.friends.map(byId).filter(Boolean) as Person[]
  friends.sort((a, b) => (sort === 'name' ? a.name.localeCompare(b.name) : sort === 'level' ? b.level - a.level || b.data.exp - a.data.exp : b.streak - a.streak))
  const pending = data.incoming.map(byId).filter(Boolean) as Person[]
  const sent = data.outgoing.map(byId).filter(Boolean) as Person[]
  const board = (scope === 'friends' ? everyone.filter((p) => p.id === account.id || data.friends.includes(p.id)) : everyone).sort((a, b) => b.weekly - a.weekly || b.data.exp - a.data.exp)

  const accept = (p: Person) => {
    update((d) => {
      d.incoming = d.incoming.filter((x) => x !== p.id)
      d.outgoing = d.outgoing.filter((x) => x !== p.id)
      if (!d.friends.includes(p.id)) d.friends.push(p.id)
      log(d, `Became friends with @${p.username}`, 'social')
    })
    patchOther(p.id, (o) => {
      o.outgoing = o.outgoing.filter((x) => x !== account.id)
      o.incoming = o.incoming.filter((x) => x !== account.id)
      if (!o.friends.includes(account.id)) o.friends.push(account.id)
    })
  }

  const send = (target?: Person) => {
    const p = target ?? results.find((r) => r.username.toLowerCase() === q.trim().replace(/^@/, '').toLowerCase()) ?? (results.length === 1 ? results[0] : undefined)
    if (!p) return setMsg(q.trim() ? `No registered user matches “${q.trim()}”` : 'Type a username to search')
    if (data.friends.includes(p.id)) return setMsg(`@${p.username} is already your friend`)
    if (data.incoming.includes(p.id)) {
      accept(p)
      setQ('')
      return setMsg(`You and @${p.username} are now friends`)
    }
    if (data.outgoing.includes(p.id)) return setMsg(`Request to @${p.username} is already pending`)
    update((d) => void d.outgoing.push(p.id))
    patchOther(p.id, (o) => void (!o.incoming.includes(account.id) && o.incoming.push(account.id)))
    setQ('')
    setMsg(`Friend request sent to @${p.username}`)
  }

  return (
    <PageWrap className="!max-w-[1440px] !gap-[24px] sm:!px-[64px]">
      <div className="flex flex-wrap items-end justify-between gap-4 sm:px-[21px]">
        <div>
          <p className="font-inter-bold text-[30px] leading-[34px] text-[#2c293e]">Friends &amp; Leaderboard</p>
          <p className="font-inter-regular mt-[7px] text-[16px] leading-[22px] text-[#454545]">Connect with friends and classmates, manage study circles, and track study streaks</p>
        </div>
        <div className="flex flex-wrap items-center gap-[13px]">
          <span className="font-inter-medium flex h-[33px] items-center gap-[10px] rounded-[16.5px] border-2 border-[#2c293e] bg-[#2c293e] px-[16px] text-[15px] leading-[22.5px] text-[#fffbf4]">
            <img alt="" className="size-[24px]" src="/assets/d7f157baa7c15c79.svg" />
            Study Circle: {friends.length} Friend{friends.length === 1 ? '' : 's'}
          </span>
          <button
            type="button"
            onClick={async () => {
              const text = `Join me on Gradey! Sign up at ${location.origin} and add @${account.username}`
              try {
                await navigator.clipboard.writeText(text)
                toast('Invite copied to clipboard')
              } catch {
                toast(text)
              }
            }}
            className="font-inter-bold h-[33px] w-[171px] cursor-pointer rounded-[16.5px] border-2 border-[#2c293e] text-[15px] leading-[22.5px] text-[#2c293e] transition-transform hover:-translate-y-0.5 active:scale-95"
          >
            Invite friends
          </button>
        </div>
      </div>

      <div className="grid gap-[27px] lg:grid-cols-[minmax(0,698fr)_minmax(0,585fr)]">
        {/* Friend lists */}
        <section className="flex min-h-[677px] flex-col gap-[20px] rounded-[16px] border-3 border-[#e6d1a7] bg-[#fffaed] px-[20px] pb-[27px] pt-[18px] sm:px-[29px]">
          <div>
            <p className="font-inter-bold text-[24px] leading-[34px] text-[#2c293e]">Friend lists</p>
            <p className="font-inter-regular text-[14.143px] leading-[21.214px] text-[#9c855f]">Search and send requests</p>
          </div>
          <div className="relative">
            <div className="flex items-center gap-[12px]">
              <label className="relative block h-[42px] flex-1 rounded-[9px] border border-[#e6d1a7] bg-[#fffdf7]">
                <img alt="" className="absolute left-[12px] top-[8px] size-[24px]" src="/assets/bd8785a2ad7b755d.svg" />
                <input
                  value={q}
                  onChange={(e) => (setQ(e.target.value), setMsg(''))}
                  onKeyDown={(e) => e.key === 'Enter' && send()}
                  placeholder="Search by username or Gradey ID"
                  aria-label="Search by username or Gradey ID"
                  className="font-inter-regular size-full rounded-[9px] bg-transparent pl-[59px] pr-3 text-[15px] text-[#2c293e] outline-none placeholder:text-[#9c855f85] focus:shadow-[0_0_0_3px_#ffb54566]"
                />
              </label>
              <button type="button" aria-label="Send friend request" onClick={() => send()} className="font-inter-bold flex size-[40px] shrink-0 cursor-pointer items-center justify-center rounded-[10.286px] bg-[#2c293e] text-[17.143px] text-[#fffdf7] transition-transform hover:-translate-y-0.5 active:scale-90">
                +
              </button>
            </div>
            {results.length > 0 && (
              <div className="anim-card-pop absolute left-0 right-[52px] top-[48px] z-10 flex flex-col gap-1 rounded-[12px] border border-[#b99252] bg-[#fff9e8] p-2 shadow-[0px_14px_30px_0px_#2c293e3d]">
                {results.map((p) => {
                  const rel = data.friends.includes(p.id) ? 'Friends' : data.outgoing.includes(p.id) ? 'Requested' : data.incoming.includes(p.id) ? 'Accept' : 'Add'
                  return (
                    <div key={p.id} className="flex items-center justify-between gap-2 rounded-[9px] px-2 py-1.5 hover:bg-[#f6edd8]">
                      <Identity p={p} />
                      <button type="button" disabled={rel === 'Friends' || rel === 'Requested'} onClick={() => send(p)} className={`${tiny} shrink-0 bg-[#2c293e] text-[#fffdf7] disabled:cursor-default disabled:bg-transparent disabled:text-[#2c293e] disabled:opacity-60`}>
                        {rel}
                      </button>
                    </div>
                  )
                })}
              </div>
            )}
            {msg && (
              <p className="font-inter-regular mt-[7px] flex items-center gap-[8px] pl-[5px] text-[14.143px] leading-[21.214px] text-[#9c855f]">
                {msg.startsWith('Friend request sent') || msg.startsWith('You and') ? <img alt="" className="h-[11px] w-[15px]" src="/assets/458ccf35c7973ec5.svg" /> : null}
                {msg}
              </p>
            )}
          </div>

          {/* Pending invites */}
          <div className="rounded-[16px] border-[1.5px] border-[#e6d1a7] bg-[#fffaed] px-[19.5px] pb-4 pt-[9px]">
            <div className="flex items-center justify-between">
              <p className="font-inter-semibold text-[20px] leading-[34px] text-[#2c293e]">Pending invites ({pending.length})</p>
              {pending.length > 2 && (
                <button type="button" onClick={() => setAllPending((v) => !v)} className="font-inter-regular cursor-pointer text-[12px] leading-[22px] text-[#454545] hover:underline">
                  {allPending ? 'See Less ←' : 'See More →'}
                </button>
              )}
            </div>
            <div className="mt-1 flex flex-col gap-[7px] pl-[16px]">
              {pending.length === 0 && sent.length === 0 && <p className="font-inter-regular text-[12px] text-[#9c855f]">No pending invites. Search for classmates above.</p>}
              {(allPending ? pending : pending.slice(0, 2)).map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2">
                  <Identity p={p} />
                  <div className="flex shrink-0 gap-[2px]">
                    <button type="button" onClick={() => accept(p)} className={`${tiny} bg-[#2c293e] text-[#fffdf7]`}>
                      Accept
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        update((d) => void (d.incoming = d.incoming.filter((x) => x !== p.id)))
                        patchOther(p.id, (o) => void (o.outgoing = o.outgoing.filter((x) => x !== account.id)))
                      }}
                      className={`${tiny} text-[#2c293e]`}
                    >
                      Decline
                    </button>
                  </div>
                </div>
              ))}
              {sent.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 opacity-80">
                  <Identity p={p} />
                  <span className="font-inter-medium text-[11px] text-[#9c855f]">Request sent</span>
                </div>
              ))}
            </div>
          </div>

          {/* My friends */}
          <div className="flex min-h-[270px] flex-1 flex-col rounded-[16px] border-[1.5px] border-[#e6d1a7] bg-[#fffaed] px-[19.5px] pb-4 pt-[10.5px]">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-inter-semibold text-[20px] leading-[34px] text-[#2c293e]">My Friends ({friends.length})</p>
              <div className="flex items-center gap-[14px]">
                <button type="button" aria-pressed={unfriend} onClick={() => setUnfriend((u) => !u)} className={`${tiny} ${unfriend ? 'bg-[#2c293e] text-[#fffdf7]' : 'text-[#2c293e]'}`}>
                  {unfriend ? 'Done' : 'Unfriend'}
                </button>
                <label className="font-inter-regular relative flex items-center gap-1 text-[12px] leading-[22px] text-[#454545]">
                  Sort by:
                  <select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)} className="font-inter-semibold cursor-pointer appearance-none bg-transparent pr-5 text-[12px] text-[#454545] outline-none">
                    <option value="streak">Streak</option>
                    <option value="level">Level</option>
                    <option value="name">Name</option>
                  </select>
                  <img alt="" className="pointer-events-none absolute right-0 size-[16px]" src="/assets/de627942188e4dac.svg" />
                </label>
              </div>
            </div>
            <div className="mt-2 flex max-h-[260px] flex-col gap-[12px] overflow-auto pl-[16px] pr-2">
              {friends.length === 0 && <p className="font-inter-regular text-[12px] text-[#9c855f]">No friends yet — send a request to start a study circle.</p>}
              {friends.map((p) => {
                const s = status(p.data)
                return (
                  <div key={p.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 sm:grid-cols-[minmax(0,180px)_111px_minmax(0,1fr)]">
                    <Identity p={p} />
                    <span className="hidden sm:block">
                      <StreakPill days={p.streak} />
                    </span>
                    {unfriend ? (
                      <button
                        type="button"
                        onClick={() => {
                          update((d) => void (d.friends = d.friends.filter((x) => x !== p.id)))
                          patchOther(p.id, (o) => void (o.friends = o.friends.filter((x) => x !== account.id)))
                          toast(`Removed @${p.username}`)
                        }}
                        className={`${tiny} justify-self-end text-[#a8452f]`}
                      >
                        Remove
                      </button>
                    ) : (
                      <span className="font-inter-regular flex items-center gap-[5px] justify-self-end whitespace-nowrap text-[9.712px] leading-[17.169px]" style={{ color: s.color }}>
                        <img alt="" className="size-[7px]" src={s.dot} />
                        {s.text}
                      </span>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
        </section>

        {/* Leaderboard */}
        <section className="flex min-h-[677px] flex-col gap-[20px] rounded-[16px] border-3 border-[#e6d1a7] bg-[#fffaed] px-[20px] pb-[27px] pt-[18px] sm:px-[32px]">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <p className="font-inter-bold text-[24px] leading-[34px] text-[#2c293e]">Multiplayer Leaderboard</p>
              <p className="font-inter-regular text-[14.143px] leading-[21.214px] text-[#9c855f]">Weekly XP ranking with active study streaks</p>
            </div>
            <div className="flex rounded-full border border-[#e6d1a7] bg-[#fffdf7] p-0.5">
              {(['friends', 'everyone'] as const).map((s) => (
                <button key={s} type="button" onClick={() => (setScope(s), refresh())} className={`font-inter-semibold cursor-pointer rounded-full px-3 py-1 text-[12px] capitalize ${scope === s ? 'bg-[#2c293e] text-[#fffbf4]' : 'text-[#2c293e]'}`}>
                  {s}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-1 flex-col overflow-hidden">
            <div className="font-inter-semibold grid h-[44px] shrink-0 grid-cols-[50px_minmax(0,1fr)_80px] sm:grid-cols-[50px_minmax(0,1fr)_120px_80px] items-center border-2 border-[#9c742e] bg-[#e6d1a7] px-[18px] text-[12px] leading-[21.214px] text-[#2c293e]">
              <span>Rank</span>
              <span className="pl-[18px]">Student</span>
              <span className="hidden text-center sm:block">Streak</span>
              <span className="text-right">Weekly XP</span>
            </div>
            <ol className="max-h-[520px] overflow-auto">
              {board.map((p, i) => (
                <li key={p.id} className={`grid min-h-[51px] grid-cols-[50px_minmax(0,1fr)_80px] sm:grid-cols-[50px_minmax(0,1fr)_120px_80px] items-center border-b border-[#e6d1a7] px-[14px] ${p.id === account.id ? 'bg-[#fff3d1]' : ''}`}>
                  <span className="flex items-center justify-center">
                    {i < 3 ? <img alt={`Rank ${i + 1}`} className="size-[39px]" src={MEDALS[i]} /> : <span className="font-inter-semibold text-[12.949px] text-[#2c293e]">{i + 1}</span>}
                  </span>
                  <span className="pl-[18px]">
                    <Identity p={p} />
                  </span>
                  <span className="hidden justify-center sm:flex">
                    <StreakPill days={p.streak} />
                  </span>
                  <span className="font-inter-semibold text-right text-[12px] text-[#2c293e]">{p.weekly.toLocaleString()} XP</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      </div>
    </PageWrap>
  )
}
