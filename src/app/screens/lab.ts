import { ProcedureSession, type Guidance } from '../../env/procedure/session.ts'
import type { World } from '../../env/interaction/world.ts'
import type { Setting } from '../../env/registry.ts'
import { createLabView } from '../lab/view.ts'
import { Narrator } from '../narrator.ts'
import { settingOf, studyOf } from '../place.ts'
import { hrefTo, wayBack, type ActivityRoute } from '../router.ts'
import type { SceneStep, ScreenScene, ShowScreen } from '../screen.ts'
import { goToWork } from '../lab/start.ts'
import { afterLab } from './labs/after.ts'
import { findSpeaker } from '../speech.ts'

/** Counts the times a lab is opened, because each needs its room as it was at first. */
let sittings = 0
/** How much help the learner chose for the next time, by lab. */
const chosen = new Map<string, Guidance>()

/** Runs a lab in its room. It starts again when the learner comes back, because the room does too. */
export const lab: ShowScreen<ActivityRoute> = async (context, { course: courseId, id, from }) => {
  const { content, learner, record, go } = context
  const [course, lab, { courses }, speaker] = await Promise.all([
    content.course(courseId),
    content.lab(courseId, id),
    content.index(),
    findSpeaker(),
  ])
  const activities = courses.find((card) => card.id === courseId)?.activities ?? []
  const following =
    activities[activities.findIndex((activity) => activity.type === 'lab' && activity.id === id) + 1]
  const { back, exit } = wayBack(courseId, from)
  const band = learner?.preferences.look ?? learner?.profile.ageBand
  const key = `${courseId}.${id}`
  let world: World | undefined
  let session: ProcedureSession | undefined
  let scene: ScreenScene | undefined
  /** What the picture says, for when the screen is opened. */
  let now: SceneStep | null = null
  const begin = (room: World, sitting: ProcedureSession) => {
    goToWork(room, lab, sitting.guidance)
    sitting.attach(room)
  }
  const view = createLabView({
    lab,
    sources: course.sources,
    guidance: chosen.get(key),
    narrator: new Narrator(speaker),
    narrate: learner?.preferences.narration ?? band === 'k-2',
    start(guidance, onChange) {
      session = new ProcedureSession({
        procedure: lab,
        place: { course: courseId, type: 'lab', activity: id },
        skills: lab.skills,
        difficulty: lab.difficulty,
        rubric: lab.rubric,
        guidance,
        record,
        onChange,
      })
      if (world) begin(world, session)
      return session
    },
    ...(exit && { exit }),
    after: (passed) => afterLab(context, key, passed),
    nextUp: !from &&
      following && {
        title: following.title,
        href: hrefTo({ name: following.type, course: courseId, id: following.id }),
      },
    onStep(step) {
      now = step
      scene?.tell(step)
    },
    onAgain(guidance) {
      chosen.set(key, guidance)
      go({ name: 'lab', course: courseId, id, ...(from && { from }) })
    },
    onExit: () => go(back),
  })
  const visit: Setting['visit'] = {
    id: `${key}/${++sittings}`,
    arrived(room) {
      world = room
      if (session) begin(room, session)
    },
    failed: view.failed,
  }
  return {
    title: lab.title,
    hideTitle: true,
    content: [view.element],
    back,
    scene: Promise.all([settingOf(content, course, lab.place), studyOf(content, lab.materials)]).then(
      ([place, study]) => ({ ...place, materials: lab.materials, study, modelFirst: true, visit }),
      (error: unknown) => {
        view.failed()
        throw error
      },
    ),
    studies: { course: courseId, type: 'lab', activity: id },
    step: view.step,
    focus: view.focus,
    enter(opened) {
      scene = opened
      scene.tell(now)
    },
    destroy() {
      scene?.tell(null)
      view.destroy()
    },
  }
}
