import { bookmarkSaver, readBookmark } from '../bookmark.ts'
import { LessonSession } from '../lesson/session.ts'
import { createLessonView } from '../lesson/view.ts'
import { Narrator } from '../narrator.ts'
import { hrefTo, type ActivityRoute } from '../router.ts'
import type { ShowScreen } from '../screen.ts'
import { findSpeaker } from '../speech.ts'

/** Plays a lesson. It carries on at the step where the learner stopped. */
export const lesson: ShowScreen<ActivityRoute> = async (context, { course: courseId, id }) => {
  const { content, learner, record, go } = context
  const place = { course: courseId, type: 'lesson', activity: id } as const
  const [course, lesson, { courses }, state, speaker] = await Promise.all([
    content.course(courseId),
    content.lesson(courseId, id),
    content.index(),
    readBookmark(context, place, 'lesson'),
    findSpeaker(),
  ])
  const activities = courses.find((card) => card.id === courseId)?.activities ?? []
  const following =
    activities[activities.findIndex((activity) => activity.type === 'lesson' && activity.id === id) + 1]
  const save = bookmarkSaver(context, place)
  const session = new LessonSession({ lesson, course: courseId, state, record })
  const back = { name: 'course', course: courseId } as const
  const band = learner?.preferences.look ?? learner?.profile.ageBand
  const view = createLessonView({
    session,
    media: (src) => content.media(courseId, src),
    narrator: new Narrator(speaker),
    narrate: learner?.preferences.narration ?? band === 'k-2',
    nextUp: following && {
      title: following.title,
      href: hrefTo({ name: following.type, course: courseId, id: following.id }),
    },
    onProgress: () => save(session.snapshot()),
    onExit: () => go(back),
  })
  return {
    title: lesson.title,
    hideTitle: true,
    content: [view.element],
    back,
    scene: { course, place: lesson.place },
    step: () => (session.open ? `step ${session.step.id}` : undefined),
    focus: view.focus,
    enter: view.enter,
    destroy: view.destroy,
  }
}
