import type { Setting } from '../env/registry.ts'
import { shownAs } from '../env/study/model.ts'
import type { StudyRequest } from '../env/study/world.ts'
import type { Course, Lab, Lesson } from '../schema/content.ts'
import type { Content } from './content.ts'

/** The study model of a lesson. A lesson shows one, and calls it by the id of its file. */
export const modelOf = ({ steps }: Pick<Lesson, 'steps'>): string | undefined =>
  steps.flatMap((step) => (step.type === 'scene' && step.model !== undefined ? [step.model] : []))[0]

/**
 * The study model that stands in the room, for a lesson by its id, or for a lab or a task by its materials. The words of
 * a lesson work without it, so then there is none when it does not load. A lab needs it, so for one this fails.
 */
export async function studyOf(
  content: Content,
  shown: string | Lab['materials'] | undefined,
): Promise<StudyRequest | undefined> {
  const { id, name, model, stepNames } =
    typeof shown === 'string'
      ? { id: shown, name: undefined, model: shown, stepNames: undefined }
      : (shown?.find(({ model }) => model !== undefined) ?? {})
  if (id === undefined || model === undefined) return undefined
  try {
    return {
      id,
      name,
      model: shownAs(await content.model(model), { stepNames }),
      media: (file) => content.modelMedia(model, file),
    }
  } catch (error) {
    if (typeof shown !== 'string') throw error
    console.warn('The study model did not load, so the room has none.', error)
    return undefined
  }
}

/**
 * Where an activity of a course happens. A history course happens in its wing of the museum, and an activity with a
 * journey at the globe. Never fails, not even when the app is out of date, because the words of the activity work without the room.
 */
export async function settingOf(
  content: Content,
  course: Course,
  place?: Lesson['place'],
): Promise<Setting> {
  // A room by name has nothing of the wing or the journey of the course.
  if (place?.room !== undefined && place.journey === undefined) return { course, place }
  const { kind, variant, journey } = { ...course.environment, ...place }
  // Then the bay of the course is a place somewhere else.
  if (place?.journey !== undefined) place = { ...place, bay: place.bay }
  try {
    if (journey !== undefined) {
      const places = await content.journey(journey).catch((error: unknown) => {
        console.warn('The places did not load, so the globe has none.', error)
        return { id: journey, title: '', summary: '', sources: [], locations: [] }
      })
      return { course, place, journey: places, media: content.journeyMedia }
    }
    if (kind === 'history' && variant !== undefined)
      return { course, place, wing: await content.wing(variant), media: content.wingMedia }
  } catch (error) {
    console.warn('What the room shows did not load, so it stays empty.', error)
  }
  return { course, place }
}
