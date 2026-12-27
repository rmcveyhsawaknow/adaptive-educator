import type { Setting } from '../env/registry.ts'
import type { Course, Lesson } from '../schema/content.ts'
import type { Content } from './content.ts'

/**
 * Where an activity of a course happens. A history course happens in its wing of the museum. Never fails, not even
 * when the app is out of date, because the words of the activity work without the room.
 */
export async function settingOf(
  content: Content,
  course: Course,
  place?: Lesson['place'],
): Promise<Setting> {
  const { kind, variant } = { ...course.environment, ...place }
  if (kind !== 'history' || variant === undefined) return { course, place }
  try {
    return { course, place, wing: await content.wing(variant), media: content.wingMedia }
  } catch (error) {
    console.warn('The museum wing did not load, so the gallery is empty.', error)
    return { course, place }
  }
}
