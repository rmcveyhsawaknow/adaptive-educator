import type { Coach } from '../../engine/coach.ts'
import type { Item } from '../../schema/content.ts'
import { partsResult, partsResultInWords } from '../assessment/parts-view.ts'
import { AssessmentSession, type AssessmentResult } from '../assessment/session.ts'
import { createAssessmentView } from '../assessment/view.ts'
import { createTaskView, type OpenRoom } from '../assessment/task-view.ts'
import { bookmarkSaver, readBookmark } from '../bookmark.ts'
import { settingOf, studyOf } from '../place.ts'
import { Narrator } from '../narrator.ts'
import type { ActivityRoute } from '../router.ts'
import type { ScreenScene, ShowScreen } from '../screen.ts'
import { readingOffer } from '../reading-offer.ts'
import { findSpeaker } from '../speech.ts'
import { boardText } from '../text/board-text.ts'

/** Counts the times a task is opened, because each needs its room as it was at first. */
let sittings = 0

/** Runs an assessment of a course. It carries on at the question where the learner stopped. */
export const assessment: ShowScreen<ActivityRoute> = async (context, { course: courseId, id }) => {
  const { content, learner, record, go } = context
  const place = { course: courseId, type: 'assessment', activity: id } as const
  const [course, assessment, state, speaker] = await Promise.all([
    content.course(courseId),
    content.assessment(courseId, id),
    readBookmark(context, place, 'assessment'),
    findSpeaker(),
  ])
  const save = bookmarkSaver(context, place)
  const session = new AssessmentSession({ assessment, course: courseId, state, tasks: true, record })
  const back = { name: 'course', course: courseId } as const
  const band = learner?.preferences.look ?? learner?.profile.ageBand
  // The engine only says here whether to offer to read aloud, so the questions do not wait for it.
  let coach: Coach<Item> | undefined
  const offer = readingOffer(context, (skills) => !!coach?.offersReading(skills))
  if (offer && band !== 'k-2')
    import('../engine.ts')
      .then(({ loadCoach }) => loadCoach(context, { course: courseId, activity: id }))
      .then((loaded) => (coach = loaded))
      .catch((error: unknown) => console.warn('The engine did not load, so nothing is offered.', error))
  const media = (src: string) => content.media(courseId, src)
  // Movement is turned down, so nothing in the room takes the attention.
  const room = settingOf(content, course, assessment.place).then((usual) => ({ ...usual, calm: true }))
  let scene: ScreenScene | undefined
  const openRoom: OpenRoom = ({ materials }, { arrived, shown, failed }) => {
    const visit = { id: `${courseId}/${id}/${++sittings}`, arrived, failed }
    const study = studyOf(content, materials)
    const place = Promise.all([room, study]).then(
      ([usual, study]) => ({ ...usual, materials, study, visit }),
      (error: unknown) => {
        failed()
        throw error
      },
    )
    void scene?.show(place).then(shown)
    return () => void scene?.show(room)
  }
  /** For an assessment across disciplines, with the names of the skills to review. */
  const subjects = new Set(
    assessment.parts?.flatMap(({ domains }) => domains.map((id) => id.split('.')[0]!)),
  )
  // Read now, so the result does not wait for them. Without the names it still helps.
  const skillFiles = Promise.allSettled([...subjects].map(content.skills))
  const inWords = ['k-2', '3-5'].includes(band ?? course.gradeBand)
  const renderResult = async (result: AssessmentResult) => {
    if (inWords) return partsResultInWords(result, result.parts ?? [], assessment.passScore)
    const files = await skillFiles
    const names = new Map(
      files.flatMap((file) =>
        file.status === 'fulfilled' ? file.value.skills.map(({ id, name }) => [id, name] as const) : [],
      ),
    )
    return partsResult(result, result.parts ?? [], (skill) => names.get(skill))
  }
  const view = createAssessmentView({
    session,
    media,
    renderTask: (item, before, onChange) => createTaskView({ item, before, openRoom, onChange }),
    onQuestion: (question) =>
      scene?.present(
        question
          ? {
              title: question.title,
              text: boardText(question.item.prompt),
              image: question.item.image && media(question.item.image.src),
            }
          : null,
      ),
    narrator: new Narrator(speaker),
    readingOffer: offer,
    narrate: () => learner?.preferences.narration ?? band === 'k-2',
    onProgress() {
      const now = session.snapshot()
      save(now.done ? undefined : { kind: 'assessment', ...now })
    },
    onExit: () => go(back),
    ...(assessment.parts && { renderResult }),
  })
  return {
    title: assessment.title,
    hideTitle: true,
    content: [view.element],
    back,
    scene: room,
    enter: (beside) => (scene = beside),
    step: () => (session.open ? `question ${session.current.id}` : undefined),
    focus: view.focus,
    destroy() {
      // The next screen says where it happens.
      scene?.present(null)
      scene = undefined
      view.destroy()
    },
  }
}
