import type { ClassId } from '../lib/types'

const CLASS_SPRITES: Record<ClassId, { icon: string; badge: string; accent: string }> = {
  fighter: { icon: '/images/classes/fighter.png', badge: '/assets/5a89ead091e5a46a.png', accent: '#E11D48' },
  mage: { icon: '/images/classes/mage.png', badge: '/assets/df26641bd35e7257.png', accent: '#9333EA' },
  necromancer: { icon: '/images/classes/necromancer.png', badge: '/assets/b455a0678ff78490.png', accent: '#14B8A6' },
  archer: { icon: '/images/classes/archer.png', badge: '/assets/85be1914a1819b3b.png', accent: '#84CC16' },
  rogue: { icon: '/images/classes/rogue.png', badge: '/assets/86a357bb020357a9.png', accent: '#06B6D4' },
  paladin: { icon: '/images/classes/paladin.png', badge: '/assets/969c5d29af99957b.png', accent: '#F59E0B' },
}

export function ClassIcon({
  id,
  size = 56,
  active = false,
}: {
  id: ClassId | null
  size?: number
  active?: boolean
}) {
  const key: ClassId = id && id in CLASS_SPRITES ? id : 'mage'
  const spec = CLASS_SPRITES[key]
  return (
    <span
      aria-hidden
      className={`relative flex shrink-0 items-center justify-center rounded-2xl border transition-colors ${
        active
          ? 'border-[#ffe4a0]/70 bg-[#2c293e] shadow-inner'
          : 'border-[#5a506b] bg-[#36314a]'
      }`}
      style={{ width: size, height: size }}
    >
      <img
        alt=""
        src={spec.badge}
        onError={(e) => {
          ;(e.currentTarget as HTMLImageElement).src = spec.icon
        }}
        className="pixelated size-[74%] object-contain drop-shadow-[0_2px_4px_rgba(0,0,0,0.3)]"
      />
    </span>
  )
}
