import { AssessmentSession } from '../assessment/session.ts'
import { createAssessmentView } from '../assessment/view.ts'
import { bookmarkSaver, readBookmark } from '../bookmark.ts'
import { settingOf } from '../place.ts'
import { Narrator } from '../narrator.ts'
import type { ActivityRoute } from '../router.ts'
import type { ShowScreen } from '../screen.ts'
import { findSpeaker } from '../speech.ts'

/** Runs an assessment of a course. It carries on at the question where the learner stopped. */
export const assessment: ShowScreen<ActivityRoute> = async (context, { course: courseId, id }) => {
  const { content, record, go } = context
  const place = { course: courseId, type: 'assessment', activity: id } as const
  const [course, assessment, state, speaker] = await Promise.all([
    content.course(courseId),
    content.assessment(courseId, id),
    readBookmark(context, place, 'assessment'),
    findSpeaker(),
  ])
  const scene = await settingOf(content, course, assessment.place)
  const save = bookmarkSaver(context, place)
  const session = new AssessmentSession({ assessment, course: courseId, state, record })
  const back = { name: 'course', course: courseId } as const
  const view = createAssessmentView({
    session,
    media: (src) => content.media(courseId, src),
    narrator: new Narrator(speaker),
    onProgress() {
      const now = session.snapshot()
      save(now.done ? undefined : { kind: 'assessment', ...now })
    },
    onExit: () => go(back),
  })
  return {
    title: assessment.title,
    hideTitle: true,
    content: [view.element],
    back,
    scene,
    step: () => (session.open ? `question ${session.current.id}` : undefined),
    focus: view.focus,
    destroy: view.destroy,
  }
}
