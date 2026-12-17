import { AmberLayers, ProgressGlance, Stage, Wordmark, XpChip } from '../components/AmberBackdrop'
import { useApp } from '../lib/AppContext'

/** Hexagon milestone art; `w`/`h` are the rotated inner box from the design. */
function Milestone({ src, w, h, rot = 0, inset = '0 0 -10.83% 0', className = '', style }: { src: string; w: number; h: number; rot?: number; inset?: string; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`absolute flex items-center justify-center ${className}`} style={style}>
      <div className="anim-hex-float relative flex-none" style={{ width: w, height: h, rotate: `${rot}deg` }}>
        <div className="absolute" style={{ inset }}>
          <img alt="" className="block size-full max-w-none" src={src} />
        </div>
      </div>
    </div>
  )
}

function Decorations() {
  return (
    <>
      <AmberLayers />
      {/* Experience and level */}
      <div className="absolute left-[287px] top-[780px] flex h-[79.111px] w-[129.554px] items-center justify-center">
        <div className="flex-none rotate-[-10.52deg]">
          <XpChip />
        </div>
      </div>
      {/* Quiz milestone */}
      <Milestone src="/assets/bbcaa47708818357.svg" w={127.9} h={120} rot={19.12} inset="0 -6.25% -10.83% 0" style={{ left: 1125, top: 782, width: 160.1, height: 155.3 }} />
      {/* Winding dotted learning path */}
      <div className="absolute left-[328px] top-[84px] size-[840px] overflow-clip">
        <div className="absolute inset-[21.43%_14.2%_14.74%_34.47%]">
          <div className="absolute inset-[-0.23%_-0.29%_-0.23%_-0.22%]">
            <img alt="" className="block size-full max-w-none" src="/assets/d863fe33c2eeda61.svg" />
          </div>
        </div>
        <div className="absolute inset-[21.43%_20.48%_20%_35.42%]">
          <div className="absolute inset-[-0.18%_-0.24%_-0.18%_-0.18%]">
            <img alt="" className="block size-full max-w-none" src="/assets/3a9e1fd94f780405.svg" />
          </div>
        </div>
        <Milestone src="/assets/0b6f8cf72d239ef5.svg" w={128} h={120} rot={-13.7} style={{ left: 462, top: 24, width: 152.8, height: 146.9 }} />
      </div>
      {/* Concept check milestone */}
      <div className="anim-hex-float absolute inset-[34.9%_2.85%_52.6%_88.26%]" style={{ animationDelay: '-2s' }}>
        <div className="absolute inset-[0_0_-10.83%_0]">
          <img alt="" className="block size-full max-w-none" src="/assets/a271ae15ef6ab3ed.svg" />
        </div>
      </div>
      {/* Progress at a glance */}
      <div className="absolute left-[-118px] top-[91px] flex h-[498.73px] w-[538.764px] items-center justify-center">
        <div className="flex-none rotate-[-10.52deg]">
          <ProgressGlance />
        </div>
      </div>
    </>
  )
}

export default function Landing() {
  const { go } = useApp()
  const toAuth = (mode: 'signin' | 'signup') => {
    sessionStorage.setItem('gradey:authMode', mode)
    go('auth')
  }
  return (
    // Clicking anywhere outside the Sign in / Sign up buttons opens Auth.
    <div className="relative flex min-h-dvh cursor-pointer flex-col overflow-hidden bg-[#f9ae24]" onClick={() => toAuth('signup')}>
      <div className="absolute inset-0 overflow-hidden">
        <Stage w={1440} h={960}>
          <Decorations />
        </Stage>
      </div>

      <header className="relative z-10 flex h-[95px] shrink-0 items-center justify-between overflow-hidden border-b border-[#ffb73b66] bg-[#fff3d1] pl-[22px] pr-4 sm:pr-[26px]">
        {/* Faint arc from the design */}
        <div aria-hidden className="pointer-events-none absolute left-[calc(50%-143px)] top-[-859px] h-[867.458px] w-[3213.412px]">
          <img alt="" className="absolute inset-0 block size-full max-w-none" src="/assets/e544fb6fc3b3686f.svg" />
        </div>
        <Wordmark className="relative scale-[0.8] origin-left sm:scale-100" />
        {/* Pixel sprites pacing the nav bar */}
        <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 hidden h-full md:block">
          <div className="anim-walk-girl absolute left-[-35px] top-[27px] size-[64.8px]">
            <img alt="" className="pixelated absolute inset-0 size-full max-w-none object-cover" src="/assets/88a3f015fa7e99c4.png" />
          </div>
          <div className="anim-walk-guy absolute left-[58px] top-[20.5px] size-[73.629px]">
            <img alt="" className="pixelated absolute inset-0 size-full max-w-none object-cover" src="/assets/d2b0c5f178f13380.png" />
          </div>
        </div>
        <div className="relative flex items-start gap-3 sm:gap-[23px]">
          <button
            type="button"
            onClick={(e) => (e.stopPropagation(), toAuth('signin'))}
            className="font-inter-semibold flex h-[46px] w-[96px] cursor-pointer items-center justify-center rounded-[12px] border border-black text-[14px] leading-[1.4] text-black transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-white/50 active:scale-95"
          >
            Sign in
          </button>
          <button
            type="button"
            onClick={(e) => (e.stopPropagation(), toAuth('signup'))}
            className="font-inter-semibold flex h-[46px] w-[110px] cursor-pointer items-center justify-center rounded-[12px] bg-[#ffb545] text-[14px] leading-[1.4] text-[#29263c] transition-[transform,filter] hover:-translate-y-0.5 hover:brightness-105 active:scale-95 sm:w-[124px]"
          >
            Sign up
          </button>
        </div>
      </header>

      <main className="relative z-[1] flex flex-1 items-center justify-center px-5 pb-16 pt-10">
        <div className="anim-page-in flex w-full max-w-[750px] flex-col items-center text-center lg:translate-x-[5.1vw]">
          <h1 className="font-inter-bold text-[46px] leading-[1.02] tracking-[-2.4px] text-[#29263c] sm:text-[64px] sm:tracking-[-3.6px] lg:text-[80px] lg:tracking-[-4.8px]">
            Make every grade
            <br />
            feel like <span className="text-[#fffaeb]">progress.</span>
          </h1>
          <p className="font-inter-regular mt-[28px] max-w-[740px] text-[15px] leading-[1.4] text-[#604420] sm:mt-[44px]">
            Gradey turns assignments, goals, and small daily wins into a clear path forward
            <br className="hidden sm:block" />
            —so you always know what to do next.
          </p>
          <button
            type="button"
            onClick={(e) => (e.stopPropagation(), toAuth('signup'))}
            className="font-inter-semibold mt-[36px] h-[50px] w-[163px] cursor-pointer rounded-[15px] bg-[#29263c] text-[12px] leading-[1.4] text-white drop-shadow-[0px_9px_11px_#7550072b] transition-transform hover:-translate-y-0.5 active:scale-95"
          >
            Start Leveling UP!
          </button>
        </div>
      </main>
    </div>
  )
}
