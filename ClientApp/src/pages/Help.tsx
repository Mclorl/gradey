import { useState } from 'react'
import { Card, PageWrap } from '../components/ui'
import { useUser } from '../lib/AppContext'

export const SUPPORT_EMAIL = 'gradey.support@gmail.com'

const FAQ = [
  {
    q: 'Are my uploaded files and answers automatically checked?',
    a: 'No — Gradey does not automatically check or grade submitted files, written answers, or source links. Submissions work on an honor system so you can track your own study progress, so please make sure everything you upload is genuine and directly related to the lesson.',
  },
  {
    q: 'How are my grades calculated mid-semester?',
    a: 'Gradey uses a normalized running weighted average so categories without recorded scores yet do not pull your standing down.',
  },
  {
    q: 'Why did I earn 0 XP after checking off to-do items?',
    a: 'To-do items track your planning and fill your study heatmap, while EXP comes from Daily Quest focus sessions (+2 EXP default), completed Gradey Journey levels (+4 EXP, +7 EXP final stage), and claimed Achievements.',
  },
  {
    q: 'How do I customize my character avatar?',
    a: 'Open More Options → Customize character. Mix and match body, hair, and clothes with live Idle, Run, and Jump previews, then save.',
  },
  {
    q: 'How does Smart Suggestion calculate required scores?',
    a: 'It compares your weighted running average against your target goal in Academic Preferences, then computes the exact average needed on ungraded categories.',
  },
  {
    q: 'How do friend requests work?',
    a: 'Search a classmate’s username in Friends & Leaderboard and press +. Once they accept from Pending invites, you’ll appear on each other’s Study Circle leaderboard.',
  },
]

const TOPICS = [
  'Gradey Journey & EXP',
  'Grade Calculation Issue',
  'Account & Login',
  'Friends & Leaderboard',
  'Feature Request',
  'Other Feedback',
]

export default function Help() {
  const { account, toast } = useUser()
  const [open, setOpen] = useState(0)
  const [q, setQ] = useState('')
  const [topic, setTopic] = useState(TOPICS[0])
  const [desc, setDesc] = useState('')

  const list = FAQ.filter((f) => !q.trim() || (f.q + f.a).toLowerCase().includes(q.trim().toLowerCase()))

  const send = () => {
    const body = `${desc}\n\n— Sent from Gradey by @${account.username} (${account.email})`
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`[Gradey] ${topic}`)}&body=${encodeURIComponent(body)}`
    toast('Opening your email app…')
  }

  return (
    <PageWrap>
      <div>
        <h1 className="text-[28px] font-extrabold tracking-[-0.025em] text-[#2c293e] sm:text-[32px]">Help &amp; Support</h1>
        <p className="mt-1 text-[14.5px] text-[#66563c]">Find quick answers or reach out directly to the Gradey team.</p>
      </div>

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card className="flex flex-col gap-4 p-6">
          <h2 className="text-[19px] font-bold text-[#2c293e]">Frequently Asked Questions</h2>
          <label className="relative flex h-11 items-center rounded-xl border border-[#d6c29d] bg-white px-3.5 focus-within:border-[#c88d32] focus-within:ring-3 focus-within:ring-[#ffb545]/30">
            <img alt="" className="size-4 shrink-0 opacity-75" src="/assets/bd8785a2ad7b755d.svg" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search help topics…"
              aria-label="Search help topics"
              className="ml-2.5 w-full bg-transparent text-[14px] text-[#2c293e] outline-none placeholder:text-[#9c8a70]"
            />
          </label>

          <div className="flex flex-col gap-2.5">
            {list.length === 0 && (
              <p className="py-3 text-[13.5px] text-[#7a6950]">No answers match “{q}”. Send us a message on the right.</p>
            )}
            {list.map((f) => {
              const i = FAQ.indexOf(f)
              const on = open === i
              return (
                <div
                  key={f.q}
                  className={`rounded-xl border transition-colors ${
                    on ? 'border-[#d4b06b] bg-[#fff3d1]' : 'border-[#e6d3ad] bg-white'
                  }`}
                >
                  <button
                    type="button"
                    aria-expanded={on}
                    onClick={() => setOpen(on ? -1 : i)}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left"
                  >
                    <span className="text-[14.5px] font-semibold text-[#2c293e]">{f.q}</span>
                    <svg
                      width="16"
                      height="16"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#2c293e"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className={`shrink-0 transition-transform duration-200 ${on ? 'rotate-180' : ''}`}
                      aria-hidden
                    >
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </button>
                  {on && <p className="anim-accordion-in px-4 pb-4 text-[13.5px] leading-relaxed text-[#524636]">{f.a}</p>}
                </div>
              )
            })}
          </div>
        </Card>

        <Card className="flex flex-col gap-4 p-6">
          <h2 className="text-[19px] font-bold text-[#2c293e]">Report an Issue</h2>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13.5px] font-semibold text-[#2c293e]">Topic</span>
            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="h-11 cursor-pointer rounded-xl border border-[#d6c29d] bg-white px-3 text-[14px] font-medium text-[#2c293e] outline-none focus:border-[#c88d32] focus:ring-3 focus:ring-[#ffb545]/30"
            >
              {TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1.5">
            <span className="text-[13.5px] font-semibold text-[#2c293e]">Description</span>
            <textarea
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={6}
              placeholder="Describe what happened or share a suggestion…"
              className="resize-none rounded-xl border border-[#d6c29d] bg-white px-3.5 py-2.5 text-[14px] leading-relaxed text-[#2c293e] outline-none placeholder:text-[#9c8a70] focus:border-[#c88d32] focus:ring-3 focus:ring-[#ffb545]/30"
            />
          </label>
          <button
            type="button"
            disabled={!desc.trim()}
            onClick={send}
            className="h-11 w-full cursor-pointer rounded-xl bg-[#2c293e] text-[14.5px] font-semibold text-[#fffbf4] transition-all hover:bg-[#383450] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-45"
          >
            Send Message
          </button>
          <p className="text-center text-[12px] text-[#7a6950]">
            Or email us at{' '}
            <a className="font-semibold text-[#84561b] underline" href={`mailto:${SUPPORT_EMAIL}`}>
              {SUPPORT_EMAIL}
            </a>
          </p>
        </Card>
      </div>
    </PageWrap>
  )
}
