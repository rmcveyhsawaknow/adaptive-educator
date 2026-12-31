// Turns the part of the address after # into a screen and back. Pure, so it runs in tests.
// A route is one name, or a name with an id, such as #plan, #settings=look or #course=fractions&lesson=parts.

export type ActivityRoute = {
  name: 'lesson' | 'lab' | 'assessment'
  course: string
  id: string
  /** Opened from the page about labs or from Today (`plan`), so the way back leads there and not to the course. */
  from?: (typeof FROM)[number]
}
/** A question from an industry. It is not an activity, because it never counts toward progress. */
export type ExampleRoute = { name: 'example'; course: string; id: string }
export type Route =
  /** Without a course, the list of courses. */
  | { name: 'course'; course?: string }
  | ActivityRoute
  | ExampleRoute
  | {
      name:
        | 'home'
        | 'onboarding'
        | 'placement'
        | 'plan'
        | 'labs'
        | 'strengths'
        | 'pathway'
        | 'fields'
        | 'standards'
        | 'settings'
      /** A step of setup, a subject to check, a pathway, a field or industry, or a page of the settings. */
      id?: string
    }

const NAMES = [
  'home',
  'onboarding',
  'placement',
  'plan',
  'labs',
  'strengths',
  'pathway',
  'fields',
  'standards',
  'settings',
] as const
const FROM = ['labs', 'plan'] as const
const IN_COURSE = ['lesson', 'lab', 'assessment', 'example'] as const
const ID = /^[a-zA-Z0-9]+([-._][a-zA-Z0-9]+)*$/

/** What the button at the end of an activity says when it does not lead to the course. */
export const EXITS = { labs: 'Back to the labs', plan: 'Back to Today' } as const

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
    const activity = IN_COURSE.find((type) => parts.has(type))
    if (!activity) return { name, course: id }
    const activityId = parts.get(activity)
    if (!activityId) return undefined
    const from = parts.get('from') ?? ''
    return {
      name: activity,
      course: id,
      id: activityId,
      ...(activity !== 'example' && isOneOf(FROM, from) && { from }),
    }
  }
  return isOneOf(NAMES, name) ? { name, ...(id && { id }) } : undefined
}

/** The address of a screen, ready for a link. */
export function hrefTo(route: Route): string {
  if (route.name !== 'course' && 'course' in route)
    return `#course=${route.course}&${route.name}=${route.id}${'from' in route && route.from ? `&from=${route.from}` : ''}`
  const id = route.name === 'course' ? route.course : route.id
  return id ? `#${route.name}=${id}` : `#${route.name}`
}
