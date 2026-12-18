import { useUser } from '../lib/AppContext'
import { achievements } from '../lib/game'
import { tr } from '../lib/i18n'
import { NoticeToast } from './ui'

/** Announces a finished achievement until the student opens or dismisses it. */
export default function AchievementNotice() {
  const { allData, update, go } = useUser()
  if (!allData.settings.notifyAchievements) return null
  const a = achievements(allData).find((x) => x.earned && !x.claimed && !allData.seenAchievementUnlocks.includes(x.id))
  if (!a) return null

  const markSeen = () => update((d) => void d.seenAchievementUnlocks.push(a.id))
  return (
    <NoticeToast
      key={a.id}
      title={tr('Achievement completed!')}
      body={tr('{name} is ready to claim.', { name: a.name })}
      onClick={() => {
        markSeen()
        go('achievements')
      }}
      onClose={markSeen}
    />
  )
}
