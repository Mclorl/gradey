import { useState } from 'react'
import { useUser } from '../lib/AppContext'

/** Gradey team inbox used by "Send Message" and Help & Support. Update to the real address. */
export const SUPPORT_EMAIL = 'gradey.support@gmail.com'

const FAQ = [
  { q: 'How are my grades calculated mid-semester?', a: 'Gradey uses a normalized running average so categories with zero grades yet will not pull your average down.' },
  { q: 'Why did I earn 0 XP after completing 5 tasks?', a: 'To-do tasks track your planning and fill your heatmap, but EXP comes from Daily Quest focus sessions (+2 EXP each by default) and Gradey Journey levels (+4 EXP, or +7 EXP for a final stage).' },
  { q: 'How do I unlock new character costumes?', a: 'Open More Options → Customize character. Mix and match hair, clothes and body, then save — your look updates on your profile, friends list and leaderboard.' },
  { q: 'How does Smart Suggestion calculate required scores?', a: 'It compares your weighted average with your target goal from Academic Preferences, then works out the average you need on requirements that have no scores yet.' },
  { q: 'Can I have more than one journey per subject?', a: 'Each subject has one Gradey Journey. Creating a new track for the same subject from the AI Study Companion replaces the old one.' },
  { q: 'How do friend requests work?', a: 'Search a registered username in Friends and press +. They can accept or decline from their Pending invites list.' },
]

const TOPICS = ['Grade Calculation Issue', 'Gradey Journey & EXP', 'Account & Login', 'Friends & Leaderboard', 'Feature Request', 'Other Feedback']
const card = 'rounded-[18px] border-[1.5px] border-[#2c293e] bg-[#fffbf0]'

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
    <div className="min-h-[calc(100dvh-96px)] bg-[#FAF3E0]">
      <div className="anim-page-in mx-auto flex w-full max-w-[1200px] flex-col gap-7 px-4 pb-16 pt-10 sm:px-8 sm:pt-14">
        <div>
          <h1 className="font-inter-bold text-[32px] leading-tight text-[#2c293e]">Help &amp; Support</h1>
          <p className="font-inter-regular mt-1.5 text-[16px] text-[#7a6f60]">Find quick answers or reach out to the Gradey team</p>
        </div>
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
          <section className={`${card} flex flex-col gap-4 p-6`}>
            <h2 className="font-inter-bold text-[20px] text-[#2c293e]">Frequently Asked Questions</h2>
            <label className="relative block">
              <img alt="" className="absolute left-3 top-1/2 size-[20px] -translate-y-1/2" src="/assets/bd8785a2ad7b755d.svg" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search help topics..." aria-label="Search help topics" className="font-inter-regular h-[44px] w-full rounded-full border-[1.5px] border-[#2c293e]/70 bg-white pl-11 pr-4 text-[15px] text-[#2c293e] outline-none placeholder:text-[#9c8f7d] focus:shadow-[0_0_0_3px_#ffc94d66]" />
            </label>
            <div className="flex flex-col gap-2.5">
              {list.length === 0 && <p className="font-inter-regular text-[14px] text-[#7a6f60]">No answers match “{q}”. Send us a message instead.</p>}
              {list.map((f) => {
                const i = FAQ.indexOf(f)
                const on = open === i
                return (
                  <div key={f.q} className={`rounded-[14px] border-[1.5px] border-[#2c293e]/80 transition-colors ${on ? 'bg-[#fff1c7]' : 'bg-white'}`}>
                    <button type="button" aria-expanded={on} onClick={() => setOpen(on ? -1 : i)} className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3.5 text-left">
                      <span className="font-inter-semibold text-[15px] text-[#2c293e]">{f.q}</span>
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2c293e" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={`shrink-0 transition-transform duration-200 ${on ? 'rotate-180' : ''}`} aria-hidden>
                        <path d="M6 9l6 6 6-6" />
                      </svg>
                    </button>
                    <div className={`grid transition-[grid-template-rows] duration-300 ${on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
                      <div className="overflow-hidden">
                        <p className="font-inter-regular px-4 pb-4 text-[14px] leading-[21px] text-[#5b5245]">{f.a}</p>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>
          </section>

          <section className={`${card} flex h-fit flex-col gap-4 p-6`}>
            <h2 className="font-inter-bold text-[20px] text-[#2c293e]">Report an Issue</h2>
            <label className="flex flex-col gap-1.5">
              <span className="font-inter-semibold text-[14px] text-[#2c293e]">Topic</span>
              <select value={topic} onChange={(e) => setTopic(e.target.value)} className="font-inter-medium h-[44px] cursor-pointer rounded-[12px] border-[1.5px] border-[#2c293e]/70 bg-white px-3 text-[15px] text-[#2c293e] outline-none focus:shadow-[0_0_0_3px_#ffc94d66]">
                {TOPICS.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-inter-semibold text-[14px] text-[#2c293e]">Description</span>
              <textarea value={desc} onChange={(e) => setDesc(e.target.value)} rows={7} placeholder="Describe what happened or share feedback..." className="font-inter-regular resize-none rounded-[12px] border-[1.5px] border-[#2c293e]/70 bg-white px-3 py-2.5 text-[15px] leading-[22px] text-[#2c293e] outline-none placeholder:text-[#9c8f7d] focus:shadow-[0_0_0_3px_#ffc94d66]" />
            </label>
            <button type="button" disabled={!desc.trim()} onClick={send} className="font-inter-semibold h-[48px] w-full rounded-full bg-[#2c293e] text-[15px] text-[#fffbf4] transition-[transform,opacity] enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:active:scale-[0.98] disabled:opacity-50">
              Send Message
            </button>
            <p className="font-inter-regular text-center text-[12px] text-[#7a6f60]">
              Or email us directly at{' '}
              <a className="font-inter-semibold text-[#84561b] underline" href={`mailto:${SUPPORT_EMAIL}`}>
                {SUPPORT_EMAIL}
              </a>
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
