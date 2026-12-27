import { AssessmentSession } from '../assessment/session.ts'
import { createAssessmentView } from '../assessment/view.ts'
import { bookmarkSaver, readBookmark } from '../bookmark.ts'
import type { ActivityRoute } from '../router.ts'
import type { ShowScreen } from '../screen.ts'
import { findSpeaker } from '../speech.ts'
import { speakable, speakableLine } from '../text/speakable.ts'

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
  const save = bookmarkSaver(context, place)
  const session = new AssessmentSession({ assessment, course: courseId, state, record })
  const back = { name: 'course', course: courseId } as const
  const view = createAssessmentView({
    session,
    media: (src) => content.media(courseId, src),
    speak:
      speaker &&
      ((item) => {
        const options = 'options' in item ? item.options.map(({ text }) => speakableLine(text)) : []
        void speaker.speak([speakable(item.prompt), ...options].join(' '))
      }),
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
    scene: { course, place: assessment.place },
    focus: view.focus,
    destroy() {
      speaker?.stop()
      view.destroy()
    },
  }
}
