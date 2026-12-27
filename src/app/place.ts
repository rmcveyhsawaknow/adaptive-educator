import type { Setting } from '../env/registry.ts'
import type { Course, Lesson } from '../schema/content.ts'
import type { Content } from './content.ts'

/**
 * Where an activity of a course happens. A history course happens in its wing of the museum, and an activity with a
 * journey at the globe. Never fails, not even when the app is out of date, because the words of the activity work without the room.
 */
export async function settingOf(
  content: Content,
  course: Course,
  place?: Lesson['place'],
): Promise<Setting> {
  const { kind, variant, journey } = { ...course.environment, ...place }
  // Then the bay of the course is a place somewhere else.
  if (place?.journey !== undefined) place = { ...place, bay: place.bay }
  try {
    if (journey !== undefined)
      return { course, place, journey: await content.journey(journey), media: content.journeyMedia }
    if (kind === 'history' && variant !== undefined)
      return { course, place, wing: await content.wing(variant), media: content.wingMedia }
  } catch (error) {
    console.warn('What the room shows did not load, so it stays empty.', error)
  }
  return { course, place }
}
