import PixelLandscape, { ABOUT_LANDSCAPE } from '../components/PixelLandscape'
import { DesignCanvas } from '../components/ui'

const DEVS = [
  {
    n: '01',
    name: 'Mc Lorenze Lachica',
    role: 'Backend Development',
    roleColor: '#6b460f',
    numColor: '#6b460f',
    bg: '#ffedbe',
    text: 'Engineered Gradey’s backend architecture, managing user authentication, database systems, and progression logic.',
    textSize: 14,
    // Cut-out portrait: 309px square on a 333px card, 12px above the top edge (from the frame).
    photo: <img alt="Mc Lorenze Lachica" className="pointer-events-none absolute left-1/2 top-[-12px] aspect-square w-[93%] max-w-none -translate-x-1/2 object-contain" src="/assets/69f59c3675590829.png" />,
  },
  {
    n: '02',
    name: 'Yuan Dominique Biong',
    role: 'Frontend Development & Design',
    roleColor: '#465435',
    numColor: '#f77d31',
    bg: '#e8edd9',
    text: 'Led the UI/UX design and frontend architecture of Gradey, building the core foundation of the app',
    textSize: 15,
    photo: <img alt="Yuan Dominique Biong" className="pointer-events-none absolute inset-0 size-full max-w-none object-cover" style={{ objectPosition: '50% 55%' }} src="/assets/f397dcedd09b6e5e.png" />,
  },
  {
    n: '03',
    name: 'Marianne Liz Tomaneng',
    role: 'Product & design',
    roleColor: '#594773',
    numColor: '#ffe5a0',
    bg: '#efe6f7',
    text: 'Led character design and avatar customization while contributing to Gradey’s core functionality and user experience.',
    textSize: 14,
    photo: <img alt="Marianne Liz Tomaneng" className="pointer-events-none absolute inset-0 size-full max-w-none object-cover" style={{ objectPosition: '50% 37%' }} src="/assets/b1c12ab8b941203e.png" />,
  },
  {
    n: '04',
    name: 'Justin Angelo Cruz',
    role: 'Product and Design',
    roleColor: '#733f2d',
    numColor: '#f59e0b',
    bg: '#f9e2d6',
    text: 'Created the character designs and customization assets for Gradey, and developed core features across the platform.',
    textSize: 13,
    photo: <img alt="Justin Angelo Cruz" className="pointer-events-none absolute inset-0 size-full max-w-none object-cover" style={{ objectPosition: '50% 26%' }} src="/assets/ed42ce69dfc72f5b.png" />,
  },
]

export default function About() {
  return (
    <div className="anim-page-in flex w-full flex-col">
      {/* About hero */}
      <div className="w-full px-4 pt-[40px] sm:px-[64px]">
        <div className="relative flex min-h-[352px] w-full flex-col overflow-clip rounded-[16px] border border-[#d9b978] bg-[#fff3d1] px-6 pb-[36px] pt-[44px] sm:px-[52px]">
          <div className="absolute left-[-1px] right-[-1px] top-[-1px] h-[379.28px] overflow-clip bg-[#fff3d1]">
            {/* Scales with the hero width (design: 1312×449, offset -158.8px); right-anchored so the castle always fits. */}
            <div className="absolute right-0 top-0 w-full min-w-[1100px] max-lg:opacity-40">
              <div className="mt-[-12.104%]">
                <DesignCanvas w={1312} minViewport={0}>
                  <div className="relative h-[449.064px] w-[1312px]">
                    <PixelLandscape a={ABOUT_LANDSCAPE} coinBox={{ w: 377.2703857421875, h: 87.27896881103516 }} />
                  </div>
                </DesignCanvas>
              </div>
            </div>
          </div>
          <div className="relative flex w-full max-w-[652px] flex-col items-start gap-[15px]">
            <div className="flex items-start rounded-[6px] bg-[#ffe5a5] px-[11px] py-[5px]">
              <p className="font-inter-bold whitespace-nowrap text-[12px] leading-[18px] tracking-[1.3px] text-[#664510]">ABOUT GRADEY</p>
            </div>
            <h1 className="font-inter-bold text-[40px] leading-[1.05] tracking-[-1.6px] text-[#2c293e] sm:text-[62px] sm:leading-[65px] sm:tracking-[-2.6px]">
              Meet the developers
              <br />
              behind Gradey.
            </h1>
            <p className="font-inter-regular max-w-[510px] text-[18px] leading-[28px] text-[#5e503f]">Gradey helps students track grades, plan study time, and see how far they’ve come.</p>
          </div>
        </div>
      </div>

      {/* Developer profiles */}
      <div className="flex w-full flex-col gap-[22px] px-4 pt-[44px] sm:px-[64px]">
        <div className="flex flex-col gap-[6px]">
          <h2 className="font-inter-bold text-[36px] leading-[44px] tracking-[-0.9px] text-[#2c293e]">Development team</h2>
          <p className="font-inter-regular text-[17px] leading-[26px] text-[#5e503f]">Meet the people who design, build, and improve the tools you use to study.</p>
        </div>
        <div className="grid gap-[20px] sm:grid-cols-2 xl:grid-cols-4">
          {DEVS.map((d) => (
            <article key={d.n} className="flex min-h-[369px] flex-col overflow-clip rounded-[14px] border border-[#e6d1a7] bg-[#fffaf0] transition-transform duration-200 hover:-translate-y-1">
              <div className="relative h-[204px] w-full shrink-0 overflow-clip" style={{ background: d.bg }}>
                {d.photo}
                <p className="font-inter-bold absolute left-[22px] top-[17px] whitespace-nowrap text-[12px] leading-[18px] tracking-[1px]" style={{ color: d.numColor }}>
                  {d.n}
                </p>
              </div>
              <div className="flex flex-col gap-[10px] px-[22px] pb-[23px] pt-[20px]">
                <div className="flex flex-col gap-[2px]">
                  <p className="font-inter-bold text-[24px] leading-[32px] tracking-[-0.4px] text-[#2c293e]">{d.name}</p>
                  <p className="font-inter-semibold text-[14px] leading-[21px]" style={{ color: d.roleColor }}>
                    {d.role}
                  </p>
                </div>
                <p className="font-inter-regular leading-[23px] text-[#5e503f]" style={{ fontSize: d.textSize }}>
                  {d.text}
                </p>
              </div>
            </article>
          ))}
        </div>
      </div>

      {/* Why we built Gradey */}
      <div className="w-full px-4 pt-[34px] sm:px-[64px]">
        <div className="flex w-full items-center gap-[22px] overflow-clip rounded-[14px] bg-[#2c293e] py-[20px] pl-[18px] pr-[24px]">
          <img alt="" className="pixelated size-[76px] shrink-0 object-cover" src="/assets/79acd26111a0a7b4.png" />
          <div className="flex min-w-0 flex-1 flex-col gap-[4px]">
            <p className="font-inter-bold text-[22px] leading-[29px] tracking-[-0.3px] text-[#fff3d1]">Why we built Gradey</p>
            <p className="font-inter-regular text-[16px] leading-[25px] text-[#f1e3ce]">We wanted students to know what to work on next and have a way to see the progress they make along the way.</p>
          </div>
        </div>
      </div>

      <footer className="flex h-[100px] items-center justify-between whitespace-nowrap px-4 pb-[30px] pt-[28px] text-[12px] leading-[18px] text-[#69563a] sm:px-[64px]">
        <p className="font-inter-medium">Gradey® 2026</p>
        <p className="font-inter-semibold">About Gradey</p>
      </footer>
    </div>
  )
}
