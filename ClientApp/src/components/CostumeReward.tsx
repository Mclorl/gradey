import type { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { useUser } from '../lib/AppContext'
import { cosmeticSource, type Cosmetic } from '../lib/game'
import { tr } from '../lib/i18n'
import { CharacterSprite, CLOTHES, HAIR } from './Character'

/** Shows a costume the student just unlocked, worn by their own character. */
export default function CostumeReward({ cosmetic, onClose, children }: { cosmetic: Cosmetic; onClose: () => void; children: ReactNode }) {
  const { allData } = useUser()
  const { kind, index } = cosmetic
  const source = cosmeticSource(allData, kind, index)
  const { name } = (kind === 'hair' ? HAIR : CLOTHES)[index]

  return createPortal(
    <div className="modal d-block anim-backdrop-in" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal-dialog modal-dialog-centered modal-narrow">
        <div role="dialog" aria-modal="true" aria-label={name} className="modal-content reward-card anim-card-pop">
          <div className="modal-body text-center">
            <span className="reward-ribbon font-zilla">{tr('NEW COSTUME UNLOCKED')}</span>
            <div className="cosmetic-reward-stage mt-4 mx-auto">
              <CharacterSprite avatar={{ ...allData.profile.avatar, [kind]: index }} pose="idle" className="reward-sprite" />
            </div>
            <h3 className="mt-3">{name}</h3>
            <p className="mt-1 text-body-secondary">
              {kind === 'hair' ? tr('New hair style unlocked for your avatar.') : tr('New clothing unlocked for your avatar.')}
            </p>
            {source && (
              <p className="small text-body-tertiary mt-2">{tr('Unlocked by completing: {achievement}', { achievement: source.name })}</p>
            )}
            {children}
          </div>
        </div>
      </div>
    </div>,
    document.body,
  )
}
