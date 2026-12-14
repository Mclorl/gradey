import { useState } from 'react'
import { AmberLayers, Stage, Wordmark } from '../components/AmberBackdrop'
import { ClassIcon } from '../components/ClassArt'
import { log, useUser } from '../lib/AppContext'
import { CLASSES } from '../lib/game'
import type { ClassId } from '../lib/types'

const ORDER: ClassId[] = ['fighter', 'mage', 'necromancer', 'archer', 'rogue', 'paladin']

const AVATAR_PRESET: Record<ClassId, { hair: number; clothes: number; body: number }> = {
  fighter: { hair: 1, clothes: 4, body: 1 },
  mage: { hair: 3, clothes: 1, body: 0 },
  necromancer: { hair: 4, clothes: 2, body: 4 },
  archer: { hair: 2, clothes: 0, body: 2 },
  rogue: { hair: 1, clothes: 2, body: 1 },
  paladin: { hair: 0, clothes: 4, body: 3 },
}

export default function ClassSelect() {
  const { data, account, update, go } = useUser()
  const [pick, setPick] = useState<ClassId | null>(data.profile.classId)
  const [nick, setNick] = useState(data.profile.displayName === account.username ? '' : data.profile.displayName)
  const [saving, setSaving] = useState(false)

  const ready = !!pick

  const start = async () => {
    if (!pick) return
    setSaving(true)
    const displayName = nick.trim() || account.username
    update((d) => {
      d.profile.classId = pick
      d.profile.displayName = displayName
      if (!data.profile.classId) d.profile.avatar = AVATAR_PRESET[pick]
      log(d, `Began the journey as a ${CLASSES[pick].name}`, 'profile')
    })

    // Sync selection with ASP.NET Core session/DB endpoint when available
    fetch('/api/class-selection', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nickname: displayName, classSlug: pick }),
    }).catch(() => undefined)

    setSaving(false)
    go(data.settings.startupPage)
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-[#f9ae24]">
      <div className="absolute inset-0 overflow-hidden">
        <Stage w={1440} h={960}>
          <AmberLayers />
        </Stage>
      </div>

      <header className="relative z-10 flex h-20 shrink-0 items-center justify-center border-b border-[#ebc87c]/70 bg-[#fff3d1]/95">
        <Wordmark />
      </header>

      <main className="anim-page-in relative z-10 mx-auto flex w-full max-w-[1080px] flex-1 flex-col items-center justify-center px-5 py-10">
        <div className="text-center">
          <p className="text-[11.5px] font-bold uppercase tracking-[0.16em] text-[#6d4816]">Character Setup</p>
          <h1 className="mt-1.5 text-[30px] font-extrabold tracking-[-0.03em] text-[#2c293e] sm:text-[38px]">
            Choose your adventurer class
          </h1>
          <p className="mt-1 text-[15px] text-[#5e4422]">Pick a nickname and the study style that fits you best.</p>
        </div>

        {/* Nickname field */}
        <label className="mt-7 w-full max-w-[560px]">
          <span className="sr-only">Nickname</span>
          <input
            value={nick}
            maxLength={40}
            onChange={(e) => setNick(e.target.value)}
            placeholder={`Enter nickname (default: ${account.username})`}
            className="h-14 w-full rounded-2xl border-2 border-[#e9d5ac] bg-white px-5 text-[17px] font-semibold text-[#2c293e] shadow-[0_8px_24px_rgba(94,66,42,0.12)] outline-none placeholder:font-normal placeholder:text-[#988a76] focus:border-[#2c293e]"
          />
        </label>

        {/* 6 Class Cards */}
        <div className="anim-stagger mt-8 grid w-full gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {ORDER.map((id) => {
            const on = pick === id
            return (
              <button
                key={id}
                type="button"
                aria-pressed={on}
                onClick={() => setPick(id)}
                className={`group flex cursor-pointer items-center gap-4 rounded-2xl border-2 p-4 text-left transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${
                  on
                    ? 'border-[#ffe4a0] bg-[#ffb545] text-[#2c293e] shadow-[0_12px_26px_rgba(94,66,42,0.22)]'
                    : 'border-[#3c344a] bg-[#2c293e] text-[#fff3d1] hover:border-[#ffb545]/70 hover:bg-[#36314a]'
                }`}
              >
                <ClassIcon id={id} size={68} active={on} />
                <div className="min-w-0 flex-1">
                  <p className={`text-[20px] font-bold tracking-[-0.02em] ${on ? 'text-[#2c293e]' : 'text-[#fff3d1]'}`}>
                    {CLASSES[id].name}
                  </p>
                  <p className={`mt-0.5 text-[12.5px] leading-snug ${on ? 'text-[#4f391b]' : 'text-[#d9cbb0]'}`}>
                    {CLASSES[id].blurb}
                  </p>
                </div>
              </button>
            )
          })}
        </div>

        <button
          type="button"
          disabled={!ready || saving}
          onClick={start}
          className="mt-9 h-13 min-w-[240px] cursor-pointer rounded-2xl border-2 border-[#5c3504] bg-[#f5650c] px-10 text-[18px] font-bold text-[#fff8e6] shadow-[0_6px_0_#5c3504,0_14px_24px_rgba(44,41,62,0.22)] transition-all hover:-translate-y-0.5 hover:bg-[#ff731d] active:translate-y-0.5 active:shadow-[0_2px_0_#5c3504] disabled:cursor-not-allowed disabled:opacity-45"
        >
          {saving ? 'Starting…' : 'Start Adventure'}
        </button>

        <p className="mt-8 text-[12px] font-semibold text-[#64543f]/70">Gradey® 2026</p>
      </main>
    </div>
  )
}
