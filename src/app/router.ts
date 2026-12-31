// Turns the part of the address after # into a screen and back. Pure, so it runs in tests.
// A route is one name, or a name with an id, such as #plan, #settings=look or #course=fractions&lesson=parts.

/** The page about labs, Today, or one lab path by the id that its page has. */
export type From = 'labs' | 'plan' | LabPathId
export type LabPathId = `path.${string}`

export type ActivityRoute = {
  name: 'lesson' | 'lab' | 'assessment'
  course: string
  id: string
  /** Opened from another page than the course, so the way back leads there. `plan` is Today. */
  from?: From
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
const IN_COURSE = ['lesson', 'lab', 'assessment', 'example'] as const
const ID = /^[a-zA-Z0-9]+([-._][a-zA-Z0-9]+)*$/

const isFrom = (value: string | null): value is From =>
  value === 'labs' || value === 'plan' || !!value?.startsWith('path.')

/** Where an activity leads back to, and what the button at its end says when that is not the course. */
export function wayBack(course: string, from: From | undefined): { back: Route; exit?: string } {
  if (!from) return { back: { name: 'course', course } }
  if (from === 'labs') return { back: { name: from }, exit: 'Back to the labs' }
  if (from === 'plan') return { back: { name: from }, exit: 'Back to Today' }
  return { back: { name: 'pathway', id: from }, exit: 'Back to the lab path' }
}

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
    const from = parts.get('from')
    if (activity === 'example' || !isFrom(from)) return { name: activity, course: id, id: activityId }
    return { name: activity, course: id, id: activityId, from }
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
