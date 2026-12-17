import { useState } from 'react'
import { AmberLayers, Stage, Wordmark } from '../components/AmberBackdrop'
import { ClassEmblemLayers } from '../components/ClassArt'
import { log, useUser } from '../lib/AppContext'
import { CLASSES } from '../lib/game'
import type { ClassId } from '../lib/types'

/** Label position per class button, from the design. */
const LABEL: Record<ClassId, { left: number; top: number }> = {
  fighter: { left: 187.31, top: 40.3 },
  mage: { left: 197.31, top: 47.3 },
  necromancer: { left: 153.31, top: 40.3 },
  archer: { left: 163.31, top: 40.3 },
  rogue: { left: 162.31, top: 39.3 },
  paladin: { left: 178.31, top: 42.3 },
}
const ORDER: ClassId[] = ['fighter', 'mage', 'necromancer', 'archer', 'rogue', 'paladin']
const AVATAR: Record<ClassId, { hair: number; clothes: number; body: number }> = {
  fighter: { hair: 1, clothes: 4, body: 1 },
  mage: { hair: 3, clothes: 1, body: 0 },
  necromancer: { hair: 4, clothes: 2, body: 4 },
  archer: { hair: 2, clothes: 0, body: 2 },
  rogue: { hair: 1, clothes: 2, body: 1 },
  paladin: { hair: 0, clothes: 4, body: 3 },
}

function ClassButton({ id, selected, onPick }: { id: ClassId; selected: boolean; onPick: () => void }) {
  const [hover, setHover] = useState(false)
  const on = selected || hover
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onPick}
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      onFocus={() => setHover(true)}
      onBlur={() => setHover(false)}
      className={`relative h-[129.375px] w-[379.141px] shrink-0 cursor-pointer overflow-clip rounded-[29.648px] border-[2.695px] border-solid text-left transition-[background-color,border-color,transform] duration-200 active:scale-[0.98] ${on ? 'border-[#ffe4a0] bg-[#ffb545]' : 'border-[#443b51] bg-[#443b51]'}`}
    >
      <ClassEmblemLayers id={id} on={on} />
      <span className={`font-inter-semibold absolute w-[236.289px] text-[29.648px] leading-[44.473px] transition-colors duration-200 ${on ? 'text-[#2c293e]' : 'text-[#fff3d1]'}`} style={LABEL[id]}>
        {CLASSES[id].name}
      </span>
    </button>
  )
}

export default function ClassSelect() {
  const { data, account, update, go } = useUser()
  const [pick, setPick] = useState<ClassId | null>(data.profile.classId)
  const [nick, setNick] = useState(data.profile.displayName === account.username ? '' : data.profile.displayName)
  const ready = !!pick

  const start = () => {
    if (!pick) return
    update((d) => {
      d.profile.classId = pick
      d.profile.displayName = nick.trim() || account.username
      if (!data.profile.classId) d.profile.avatar = AVATAR[pick]
      log(d, `Began the journey as a ${CLASSES[pick].name}`, 'profile')
    })
    go(data.settings.startupPage)
  }

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-white">
      <div className="absolute inset-0 overflow-hidden">
        <Stage w={1440} h={960}>
          <AmberLayers />
        </Stage>
      </div>
      <header className="relative z-10 flex h-[96px] shrink-0 items-center justify-center bg-[#fff3d1]">
        <Wordmark />
      </header>

      <main className="relative flex flex-1 flex-col items-center px-4 pb-10 pt-[64px] sm:pt-[119px]">
        {/* "NN" nickname field */}
        <label className="relative block h-[94px] w-full max-w-[852px] overflow-clip rounded-[16px] border border-[#ebddc3] bg-white">
          <span className="sr-only">Nickname</span>
          <input
            value={nick}
            maxLength={40}
            onChange={(e) => setNick(e.target.value)}
            placeholder="Enter nickname"
            className="font-inter-semibold absolute left-[12px] right-[12px] top-[15px] h-[62px] rounded-[16px] border-2 border-[#ebddc3] bg-white px-[30px] text-[22px] leading-[40.385px] text-[#2c293e] shadow-[0px_4px_4px_0px_#00000040] outline-none placeholder:text-[#8c8379] focus:border-[#ffb545] sm:text-[26.923px]"
          />
        </label>

        <div className="mt-[63px] grid justify-items-center gap-x-[23px] gap-y-[24px] md:grid-cols-2 xl:grid-cols-3">
          {ORDER.map((id) => (
            <ClassButton key={id} id={id} selected={pick === id} onPick={() => setPick(id)} />
          ))}
        </div>

        <button
          type="button"
          disabled={!ready}
          onClick={start}
          className="group relative mt-[103px] h-[53.093px] w-[386.515px] max-w-full drop-shadow-[0px_8.495px_4.247px_#00000040] enabled:cursor-pointer disabled:cursor-not-allowed"
          title={ready ? undefined : 'Choose a class first'}
        >
          <span className={`absolute inset-[0_14.62%_0_18.4%] rounded-[6.371px] border-[4.247px] border-[#563202] shadow-[6.371px_6.371px_0px_0px_#2c293e40] transition-[background-color,transform] duration-150 group-enabled:group-hover:-translate-y-0.5 group-enabled:group-active:translate-y-0.5 ${ready ? 'bg-[#f5650c] group-hover:bg-[#ff7a26]' : 'bg-[#c98b62]'}`} />
          <span className="font-inter-bold absolute inset-x-0 top-[8%] text-center text-[29.732px] leading-[44.598px] text-[#ffe4a0] transition-transform duration-150 group-enabled:group-hover:-translate-y-0.5">Start</span>
        </button>
        <p className="font-inter-bold mt-[40px] text-center text-[14px] leading-[21px] text-[#64543f] underline opacity-55">Gradey® 2026</p>
      </main>
    </div>
  )
}
