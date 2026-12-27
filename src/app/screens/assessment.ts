import { AssessmentSession, type SessionState } from '../assessment/session.ts'
import { createAssessmentView } from '../assessment/view.ts'
import type { ActivityRoute } from '../router.ts'
import type { ShowScreen } from '../screen.ts'

function readState(key: string): SessionState | undefined {
  try {
    return JSON.parse(sessionStorage.getItem(key) ?? 'null') ?? undefined
  } catch {
    return undefined
  }
}

function saveState(key: string, state: SessionState) {
  try {
    if (state.done) sessionStorage.removeItem(key)
    else sessionStorage.setItem(key, JSON.stringify(state))
  } catch {
    // Without storage the assessment still works. It only starts again after a reload.
  }
}

/** Runs an assessment of a course. A reload carries on at the same question. */
export const assessment: ShowScreen<ActivityRoute> = async (context, { course: courseId, id }) => {
  const { content, learner, record, go } = context
  const [course, assessment] = await Promise.all([
    content.course(courseId),
    content.assessment(courseId, id),
  ])
  const key = `assessment/${learner?.profile.id ?? ''}/${courseId}/${id}`
  const session = new AssessmentSession({ assessment, course: courseId, state: readState(key), record })
  const back = { name: 'course', course: courseId } as const
  const view = createAssessmentView({
    session,
    media: (src) => content.media(courseId, src),
    onProgress: () => saveState(key, session.snapshot()),
    onExit: () => go(back),
  })
  return {
    title: assessment.title,
    hideTitle: true,
    content: [view.element],
    back,
    scene: { course, place: assessment.place },
    step: () => session.open && `question ${session.open.id}`,
    focus: view.focus,
    destroy: view.destroy,
  }
}
