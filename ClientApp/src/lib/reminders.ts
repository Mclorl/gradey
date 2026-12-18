import { daysBetween, today } from './dates'
import { achievements, dailyQuests, dueText, formatGrade, streak, subjectGrade } from './game'
import { tr, trn } from './i18n'
import type { Page, UserData } from './types'

export interface Reminder {
  id: string
  text: string
  /** Where the student can act on it. */
  page: Page
}

const EXAM = /exam|quiz|test|midterm|prelim|finals|pagsusulit/i

/** What needs attention now, limited to the reminders that are on in Settings. */
export function reminders(d: UserData, all: UserData): Reminder[] {
  const st = d.settings
  const out: Reminder[] = []

  for (const t of d.todos) {
    if (t.done) continue
    const days = daysBetween(today(), t.deadline)
    const isExam = EXAM.test(t.title)
    if (isExam ? st.notifyExam && days >= 0 && days <= 7 : st.notifyDeadline && days <= 1) {
      out.push({ id: `task-${t.id}-${days}`, text: dueText(t.title, days), page: 'home' })
    }
  }

  if (st.notifyLowGrade) {
    for (const s of d.subjects) {
      const g = subjectGrade(s)
      if (g == null || g >= st.passingGrade) continue
      const grade = formatGrade(g, st.gradeSystem)
      out.push({ id: `grade-${s.id}`, text: tr('{subject} is at {grade}, below the passing grade.', { subject: s.name, grade }), page: 'grades' })
    }
  }

  if (st.notifyAchievements) {
    for (const a of achievements(all)) {
      if (a.earned && !a.claimed) {
        out.push({
          id: `achievement-${a.id}`,
          text: tr('You earned “{name}”. Claim your +{exp} EXP.', { name: a.name, exp: a.expReward }),
          page: 'achievements',
        })
      }
    }
  }

  const days = streak(all.heatmap)
  if (st.streakReminders && days > 0 && !all.heatmap[today()]) {
    out.push({ id: 'streak', text: trn(days, 'Study today to keep your {n}-day streak.', 'Study today to keep your {n}-day streak.'), page: 'home' })
  }

  if (st.notifyQuests) {
    const done = d.questsDone.date === today() ? d.questsDone.ids : []
    const left = dailyQuests(d).filter((q) => !done.includes(q.id)).length
    if (left > 0) out.push({ id: `quests-${left}`, text: trn(left, '{n} Daily Quest left today.', '{n} Daily Quests left today.'), page: 'home' })
  }

  return out
}

/* ---------- Announcing them ---------- */

const SHOWN = 'gradey:reminded'

export const canNotify = () => 'Notification' in window && Notification.permission === 'granted'

/**
 * Announces the reminders that were not announced today yet: all of them in one browser notification,
 * or the first one through `toast` when browser notifications are off. Inside the app, achievements
 * have a notice of their own.
 */
export function notify(reminders: Reminder[], toast?: (text: string) => void) {
  const list = toast ? reminders.filter((r) => r.page !== 'achievements') : reminders
  const [date, ...shown] = (localStorage.getItem(SHOWN) ?? '').split(' ')
  const seen = new Set(date === today() ? shown : [])
  const fresh = list.filter((r) => !seen.has(r.id))
  if (!fresh.length) return
  localStorage.setItem(SHOWN, [today(), ...seen, ...fresh.map((r) => r.id)].join(' '))
  if (toast) toast(fresh[0].text)
  else new Notification('Gradey', { body: fresh.map((r) => r.text).join('\n'), icon: '/images/brand/gradey-icon.png' })
}
