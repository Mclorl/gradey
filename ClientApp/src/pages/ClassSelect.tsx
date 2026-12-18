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
    <div className="amber-page d-flex flex-column">
      <div className="amber-backdrop">
        <Stage w={1440} h={960}>
          <AmberLayers />
        </Stage>
      </div>

      <header className="amber-header navbar justify-content-center">
        <Wordmark />
      </header>

      <main className="class-picker w-100 mx-auto position-relative flex-grow-1 d-flex flex-column align-items-center justify-content-center px-3 py-5 anim-page-in">
        <div className="text-center">
          <p className="eyebrow">Character Setup</p>
          <h1 className="mt-1">Choose your adventurer class</h1>
          <p className="mt-1 fs-6">Pick a nickname and the study style that fits you best.</p>
        </div>

        {/* Nickname field */}
        <label className="class-nickname w-100 mt-4">
          <span className="visually-hidden">Nickname</span>
          <input
            value={nick}
            maxLength={40}
            onChange={(e) => setNick(e.target.value)}
            placeholder={`Enter nickname (default: ${account.username})`}
            className="form-control form-control-lg shadow-sm"
          />
        </label>

        {/* 6 Class Cards */}
        <div className="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3 w-100 mt-3 anim-stagger">
          {ORDER.map((id) => {
            const on = pick === id
            return (
              <div key={id} className="col">
                <button
                  type="button"
                  data-bs-theme={on ? undefined : 'dark'}
                  aria-pressed={on}
                  onClick={() => setPick(id)}
                  className="class-tile d-flex align-items-center gap-3 w-100 h-100 p-3"
                >
                  <ClassIcon id={id} size={68} active={on} />
                  <span>
                    <span className="d-block h3">{CLASSES[id].name}</span>
                    <span className="d-block small text-body-secondary">{CLASSES[id].blurb}</span>
                  </span>
                </button>
              </div>
            )
          })}
        </div>

        <button type="button" disabled={!ready || saving} onClick={start} className="btn btn-quest btn-lg fs-5 mt-5 px-5">
          {saving ? 'Starting…' : 'Start Adventure'}
        </button>

        <p className="mt-4 small fw-semibold text-body-secondary">Gradey® 2026</p>
      </main>
    </div>
  )
}
