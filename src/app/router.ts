// Turns the part of the address after # into a screen and back. Pure, so it runs in tests.
// A route is one name, or a name with an id, such as #plan, #settings=look or #course=fractions&lesson=parts.

export type ActivityRoute = { name: 'lesson' | 'lab' | 'assessment'; course: string; id: string }
export type Route =
  /** Without a course, the list of courses. */
  | { name: 'course'; course?: string }
  | ActivityRoute
  | {
      name: 'home' | 'onboarding' | 'placement' | 'plan' | 'strengths' | 'pathway' | 'settings'
      /** A step of setup, a subject to check, a pathway, or a page of the settings. */
      id?: string
    }

const NAMES = ['home', 'onboarding', 'placement', 'plan', 'strengths', 'pathway', 'settings'] as const
const ACTIVITIES = ['lesson', 'lab', 'assessment'] as const
const ID = /^[a-zA-Z0-9]+([-._][a-zA-Z0-9]+)*$/

const isOneOf = <T extends string>(list: readonly T[], value: string): value is T =>
  (list as readonly string[]).includes(value)

/** Undefined when the address names no screen. Parts it does not know are ignored, so newer links still open. */
export function parseRoute(hash: string): Route | undefined {
  const text = hash.replace(/^#/, '')
  if (!text) return { name: 'home' }
  const parts = new URLSearchParams(text)
  // An id reaches file paths, so anything unusual is refused here.
  if ([...parts.values()].some((value) => value && !ID.test(value))) return undefined
  const [name] = parts.keys()
  const id = parts.get(name) || undefined
  if (name === 'course') {
    if (!id) return { name }
    const activity = ACTIVITIES.find((type) => parts.has(type))
    if (!activity) return { name, course: id }
    const activityId = parts.get(activity)
    return activityId ? { name: activity, course: id, id: activityId } : undefined
  }
  return isOneOf(NAMES, name) ? { name, ...(id && { id }) } : undefined
}

/** The address of a screen, ready for a link. */
export function hrefTo(route: Route): string {
  if (route.name === 'lesson' || route.name === 'lab' || route.name === 'assessment')
    return `#course=${route.course}&${route.name}=${route.id}`
  const id = route.name === 'course' ? route.course : route.id
  return id ? `#${route.name}=${id}` : `#${route.name}`
}
