import PixelLandscape, { ABOUT_LANDSCAPE } from '../components/PixelLandscape'
import { PageWrap } from '../components/ui'

const DEVS = [
  {
    n: '01',
    name: 'Mc Lorenze Lachica',
    role: 'Backend Development',
    roleColor: '#6b460f',
    numColor: '#6b460f',
    bg: '#ffedbe',
    text: 'Engineered Gradey’s ASP.NET Core MVC backend architecture, authentication, database systems, state sync, and RPG progression logic.',
    photo: (
      <img
        alt="Mc Lorenze Lachica"
        className="pointer-events-none absolute left-1/2 top-[-8px] aspect-square w-[92%] max-w-none -translate-x-1/2 object-contain"
        src="/assets/69f59c3675590829.png"
      />
    ),
  },
  {
    n: '02',
    name: 'Yuan Dominique Biong',
    role: 'Frontend Development & Design',
    roleColor: '#465435',
    numColor: '#d9641c',
    bg: '#e8edd9',
    text: 'Led the UI/UX design and frontend architecture of Gradey, crafting the core learning experience and visual identity.',
    photo: (
      <img
        alt="Yuan Dominique Biong"
        className="pointer-events-none absolute inset-0 size-full object-cover"
        style={{ objectPosition: '50% 55%' }}
        src="/assets/f397dcedd09b6e5e.png"
      />
    ),
  },
  {
    n: '03',
    name: 'Marianne Liz Tomaneng',
    role: 'Product & Design',
    roleColor: '#594773',
    numColor: '#6f5296',
    bg: '#efe6f7',
    text: 'Led character design and avatar customization while contributing to Gradey’s core functionality and user experience.',
    photo: (
      <img
        alt="Marianne Liz Tomaneng"
        className="pointer-events-none absolute inset-0 size-full object-cover"
        style={{ objectPosition: '50% 37%' }}
        src="/assets/b1c12ab8b941203e.png"
      />
    ),
  },
  {
    n: '04',
    name: 'Justin Angelo Cruz',
    role: 'Product & Design',
    roleColor: '#733f2d',
    numColor: '#a8591c',
    bg: '#f9e2d6',
    text: 'Created character sprites and customization assets for Gradey, and developed core features across the platform.',
    photo: (
      <img
        alt="Justin Angelo Cruz"
        className="pointer-events-none absolute inset-0 size-full object-cover"
        style={{ objectPosition: '50% 26%' }}
        src="/assets/ed42ce69dfc72f5b.png"
      />
    ),
  },
]

export default function About() {
  return (
    <PageWrap>
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#dfb970] bg-[#fff3d1] px-6 py-10 shadow-[0_14px_34px_-18px_rgba(44,41,62,0.2)] sm:px-10 sm:py-12">
        <PixelLandscape a={ABOUT_LANDSCAPE} className="opacity-75" />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#fff3d1]/95 via-[#fff3d1]/75 to-transparent" />

        <div className="relative z-10 max-w-[600px]">
          <span className="inline-flex rounded-lg bg-[#ffe4a0] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-[#664510]">
            About Gradey
          </span>
          <h1 className="mt-4 text-[36px] font-extrabold leading-[1.08] tracking-[-0.03em] text-[#2c293e] sm:text-[52px]">
            Meet the developers
            <br />
            behind Gradey.
          </h1>
          <p className="mt-3.5 max-w-[490px] text-[16px] leading-relaxed text-[#5e503f]">
            Gradey helps students track grades, organize their study journey, plan focus sessions, and see how far they’ve come.
          </p>
        </div>
      </section>

      {/* Team Grid */}
      <section className="flex flex-col gap-5 pt-2">
        <div>
          <h2 className="text-[26px] font-bold tracking-[-0.02em] text-[#2c293e] sm:text-[30px]">Development team</h2>
          <p className="mt-0.5 text-[15px] text-[#5e503f]">
            The people who design, build, and refine the tools you use to study.
          </p>
        </div>

        <div className="anim-stagger grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {DEVS.map((d) => (
            <article
              key={d.n}
              className="gradey-card-hover flex flex-col overflow-hidden rounded-2xl border border-[#e6d3ad] bg-[#fffaf0] shadow-[0_10px_24px_-16px_rgba(44,41,62,0.18)]"
            >
              <div className="relative h-[200px] w-full shrink-0 overflow-hidden" style={{ background: d.bg }}>
                {d.photo}
                <span
                  className="absolute left-4 top-3.5 rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-bold tracking-wider"
                  style={{ color: d.numColor }}
                >
                  {d.n}
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-2 p-5">
                <div>
                  <h3 className="text-[19px] font-bold leading-snug text-[#2c293e]">{d.name}</h3>
                  <p className="mt-0.5 text-[13px] font-semibold" style={{ color: d.roleColor }}>
                    {d.role}
                  </p>
                </div>
                <p className="text-[13.5px] leading-relaxed text-[#5e503f]">{d.text}</p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Why we built Gradey */}
      <section className="flex flex-col items-start gap-4 rounded-2xl bg-[#2c293e] p-6 text-[#fff3d1] sm:flex-row sm:items-center sm:gap-6">
        <img alt="" className="pixelated size-16 shrink-0 object-contain" src="/assets/79acd26111a0a7b4.png" />
        <div className="min-w-0 flex-1">
          <h3 className="text-[20px] font-bold tracking-[-0.015em] text-[#fff3d1]">Why we built Gradey</h3>
          <p className="mt-1 text-[14.5px] leading-relaxed text-[#e8d9bc]">
            We wanted students to always know what to work on next, prove their real learning progress, and actually enjoy watching their effort compound across a semester.
          </p>
        </div>
      </section>

      <footer className="flex items-center justify-between pt-2 text-[12px] font-medium text-[#7c6a50]">
        <span>Gradey® 2026</span>
        <span>About Gradey</span>
      </footer>
    </PageWrap>
  )
}
