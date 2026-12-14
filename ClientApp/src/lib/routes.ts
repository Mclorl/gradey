import type { Page } from './types'

export const PAGE_PATHS: Record<Page, string> = {
  landing: '/',
  auth: '/Auth/Login',
  class: '/ClassSelection',
  home: '/Home',
  journey: '/Journey',
  profile: '/Profile',
  achievements: '/Achievements',
  grades: '/Grades',
  settings: '/Settings',
  manage: '/ManageSubjects',
  customize: '/Customize',
  friends: '/Friends',
  help: '/Help',
  about: '/About',
}

export function pageFromPathname(pathname: string): Page | null {
  const clean = pathname.replace(/\/+$/, '').toLowerCase() || '/'
  if (clean === '/') return 'landing'
  if (clean.startsWith('/auth')) return 'auth'
  if (clean === '/classselection') return 'class'
  if (clean === '/home' || clean === '/dashboard') return 'home'
  if (clean === '/journey') return 'journey'
  if (clean === '/profile') return 'profile'
  if (clean === '/achievements') return 'achievements'
  if (clean === '/grades') return 'grades'
  if (clean.startsWith('/settings')) return 'settings'
  if (clean === '/managesubjects' || clean === '/subjects') return 'manage'
  if (clean === '/customize') return 'customize'
  if (clean === '/friends' || clean === '/leaderboard') return 'friends'
  if (clean === '/help') return 'help'
  if (clean === '/about') return 'about'
  return null
}

export function normalizeInitialPage(raw?: string): Page | null {
  if (!raw) return null
  const lower = raw.toLowerCase()
  if (lower === 'dashboard') return 'home'
  if (lower === 'class-selection') return 'class'
  if (lower in PAGE_PATHS) return lower as Page
  return null
}
