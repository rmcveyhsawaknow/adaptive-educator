import type { Route } from '../router.ts'
import type { ShowScreen } from '../screen.ts'

/** Each screen is its own download. */
export const screens: { [N in Route['name']]: () => Promise<ShowScreen<Extract<Route, { name: N }>>> } = {
  home: async () => (await import('./home.ts')).home,
  course: async () => (await import('./course.ts')).course,
  assessment: async () => (await import('./assessment.ts')).assessment,
  settings: async () => (await import('./settings.ts')).settings,
  lesson: async () => (await import('./coming.ts')).activity,
  lab: async () => (await import('./coming.ts')).activity,
  onboarding: async () => (await import('./onboarding.ts')).onboarding,
  placement: async () => (await import('./coming.ts')).placement,
  plan: async () => (await import('./coming.ts')).plan,
  strengths: async () => (await import('./coming.ts')).strengths,
  pathway: async () => (await import('./coming.ts')).pathway,
}
