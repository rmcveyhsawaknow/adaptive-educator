import type { Route } from '../router.ts'
import type { ShowScreen } from '../screen.ts'

/** Each screen is its own download. */
export const screens: { [N in Route['name']]: () => Promise<ShowScreen<Extract<Route, { name: N }>>> } = {
  home: async () => (await import('./home.ts')).home,
  course: async () => (await import('./course.ts')).course,
  assessment: async () => (await import('./assessment.ts')).assessment,
  settings: async () => (await import('./settings.ts')).settings,
  lesson: async () => (await import('./lesson.ts')).lesson,
  lab: async () => (await import('./lab.ts')).lab,
  labs: async () => (await import('./labs.ts')).labs,
  example: async () => (await import('./example.ts')).example,
  onboarding: async () => (await import('./onboarding.ts')).onboarding,
  placement: async () => (await import('./placement.ts')).placement,
  plan: async () => (await import('./plan.ts')).plan,
  strengths: async () => (await import('./strengths.ts')).strengths,
  fields: async () => (await import('./fields.ts')).fields,
  standards: async () => (await import('./standards.ts')).standards,
  pathway: async () => (await import('./pathway.ts')).pathway,
}
