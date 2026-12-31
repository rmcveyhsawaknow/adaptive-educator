import { bookmarkSaver, readBookmark } from '../bookmark.ts'
import { LessonSession } from '../lesson/session.ts'
import { createLessonView } from '../lesson/view.ts'
import { modelOf, settingOf, studyOf } from '../place.ts'
import { Narrator } from '../narrator.ts'
import { readingOffer } from '../reading-offer.ts'
import { hrefTo, wayBack, type ActivityRoute } from '../router.ts'
import type { AppContext, ScreenScene, ShowScreen } from '../screen.ts'
import { findSpeaker } from '../speech.ts'

/** Plays a lesson. It carries on at the step where the learner stopped. */
export const lesson: ShowScreen<ActivityRoute> = async (context, { course: courseId, id, from }) => {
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
  const coach = await import('../engine.ts')
    .then(({ loadCoach }) => loadCoach(context, { course: courseId, activity: id, run: state?.run }))
    .catch((error: unknown) => {
      console.warn('The engine did not load, so the lesson runs as its author planned it.', error)
      return undefined
    })
  const session = new LessonSession({ lesson, course: courseId, state, coach, record })
  const { back, exit } = wayBack(courseId, from)
  const band = learner?.preferences.look ?? learner?.profile.ageBand
  let scene: ScreenScene | undefined
  const view = createLessonView({
    session,
    media: (src) => content.media(courseId, src),
    narrator: new Narrator(speaker),
    narrate: learner?.preferences.narration ?? band === 'k-2',
    readingOffer: readingOffer(context, coach && ((skills) => coach.offersReading(skills))),
    findReview: (skills) => findLesson(context, skills, place),
    ...(exit && { exit }),
    nextUp: !from &&
      following && {
        title: following.title,
        href: hrefTo({ name: following.type, course: courseId, id: following.id }),
      },
    // The look is only about appearance, and a child may have chosen that of an adult.
    band: learner?.profile.ageBand ?? course.gradeBand,
    onCue: context.cue,
    onBoard: (card) => scene?.present(card && { ...card, boardOnly: true }),
    onProgress: () => save(session.snapshot()),
    onExit: () => go(back),
  })
  return {
    title: lesson.title,
    hideTitle: true,
    content: [view.element],
    back,
    scene: Promise.all([settingOf(content, course, lesson.place), studyOf(content, modelOf(lesson))]).then(
      ([place, study]) => ({ ...place, study }),
    ),
    studies: place,
    step: () => (session.open ? `step ${session.step.id}` : undefined),
    focus: view.focus,
    enter(beside) {
      scene = beside
      view.enter()
    },
    destroy() {
      scene?.present(null)
      scene = undefined
      view.destroy()
    },
  }
}

/** A lesson in a published course that teaches one of the skills. Earlier skills come first. */
async function findLesson(
  { content }: AppContext,
  wanted: readonly string[],
  except: { course: string; activity: string },
) {
  const { courses } = await content.index()
  for (const skill of wanted)
    for (const { id: course, status, skills, activities } of courses) {
      if (status !== 'published' || !skills.includes(skill)) continue
      for (const { type, id, title, skills: taught } of activities) {
        if (type !== 'lesson' || (course === except.course && id === except.activity)) continue
        if (taught.includes(skill)) return { skill, title, href: hrefTo({ name: 'lesson', course, id }) }
      }
    }
  return undefined
}
