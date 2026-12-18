import type { CSSProperties } from 'react'
import PixelLandscape, { ABOUT_LANDSCAPE } from '../components/PixelLandscape'
import { tr, type Text } from '../lib/i18n'
import { PageWrap } from '../components/ui'

const DEVS: { n: string; name: string; role: Text; roleColor: string; numColor: string; bg: string; text: Text; photo: string; fit: CSSProperties }[] = [
  {
    n: '01',
    name: 'Mc Lorenze Lachica',
    role: 'Backend Development',
    roleColor: '#6b460f',
    numColor: '#6b460f',
    bg: '#ffedbe',
    text: 'Engineered Gradey’s ASP.NET Core MVC backend architecture, authentication, database systems, state sync, and RPG progression logic.',
    photo: '/assets/69f59c3675590829.png',
    fit: { objectFit: 'contain', inset: '-8px 4% auto', width: '92%', height: 'auto', aspectRatio: '1' },
  },
  {
    n: '02',
    name: 'Yuan Dominique Biong',
    role: 'Frontend Development & Design',
    roleColor: '#465435',
    numColor: '#d9641c',
    bg: '#e8edd9',
    text: 'Led the UI/UX design and frontend architecture of Gradey, crafting the core learning experience and visual identity.',
    photo: '/assets/f397dcedd09b6e5e.png',
    fit: { objectPosition: '50% 55%' },
  },
  {
    n: '03',
    name: 'Marianne Liz Tomaneng',
    role: 'Product & Design',
    roleColor: '#594773',
    numColor: '#6f5296',
    bg: '#efe6f7',
    text: 'Led character design and avatar customization while contributing to Gradey’s core functionality and user experience.',
    photo: '/assets/b1c12ab8b941203e.png',
    fit: { objectPosition: '50% 37%' },
  },
  {
    n: '04',
    name: 'Justin Angelo Cruz',
    role: 'Product & Design',
    roleColor: '#733f2d',
    numColor: '#a8591c',
    bg: '#f9e2d6',
    text: 'Created character sprites and customization assets for Gradey, and developed core features across the platform.',
    photo: '/assets/ed42ce69dfc72f5b.png',
    fit: { objectPosition: '50% 26%' },
  },
]

export default function About() {
  return (
    <PageWrap>
      {/* Hero Banner */}
      <section className="card about-hero overflow-hidden">
        <PixelLandscape a={ABOUT_LANDSCAPE} opacity={0.75} />

        <div className="card-body position-relative py-5">
          <span className="badge rounded-1 bg-warning eyebrow">{tr('About Gradey')}</span>
          <h1 className="mt-3">
            {tr('Meet the developers')}
            <br />
            {tr('behind Gradey.')}
          </h1>
          <p className="about-lead mt-3 fs-6 text-body-secondary">
            {tr('Gradey helps students track grades, organize their study journey, plan focus sessions, and see how far they’ve come.')}
          </p>
        </div>
      </section>

      {/* Team Grid */}
      <section>
        <h2 className="h1">{tr('Development team')}</h2>
        <p className="mt-1 text-body-secondary">{tr('The people who design, build, and refine the tools you use to study.')}</p>

        <div className="row row-cols-1 row-cols-sm-2 row-cols-xl-4 g-3 mt-1 anim-stagger">
          {DEVS.map((d) => (
            <div key={d.n} className="col">
              <article className="card h-100 overflow-hidden gradey-card-hover">
                <div className="dev-photo" style={{ background: d.bg }}>
                  <img alt={d.name} style={d.fit} src={d.photo} />
                  <span className="badge rounded-1 bg-white" style={{ color: d.numColor }}>
                    {d.n}
                  </span>
                </div>
                <div className="card-body">
                  <h3>{d.name}</h3>
                  <p className="small fw-semibold" style={{ color: d.roleColor }}>
                    {tr(d.role)}
                  </p>
                  <p className="mt-2 text-body-secondary">{tr(d.text)}</p>
                </div>
              </article>
            </div>
          ))}
        </div>
      </section>

      {/* Why we built Gradey */}
      <section data-bs-theme="dark" className="card">
        <div className="card-body d-flex flex-column flex-sm-row align-items-sm-center gap-3 gap-sm-4">
          <img alt="" width={64} height={64} className="pixelated object-fit-contain" src="/assets/79acd26111a0a7b4.png" />
          <div>
            <h3>{tr('Why we built Gradey')}</h3>
            <p className="mt-1 text-body-secondary">
              {tr('We wanted students to always know what to work on next, prove their real learning progress, and actually enjoy watching their effort compound across a semester.')}
            </p>
          </div>
        </div>
      </section>

      <footer className="d-flex align-items-center justify-content-between pt-2 small text-body-tertiary">
        <span>Gradey® 2026</span>
        <span>{tr('About Gradey')}</span>
      </footer>
    </PageWrap>
  )
}
