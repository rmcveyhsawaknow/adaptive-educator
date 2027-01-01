import { expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, layProgram, library, piecesOf, studyIn } from './play'

const { course, labs } = library.courses.get('steps-in-the-right-order')!

// At the end, each robot still has to do what the goal of the lab says.
it.each([
  ['codes-and-score', 'make-five'],
  ['plan-and-build', 'run-dance'],
  ['fix-the-robot', 'fix-turn'],
])('%s does not pass when the program of %s is changed later', async (id, name) => {
  const lab = labs.get(id)!
  const { environment, ...request } = placeFor(
    { course, place: lab.place, materials: lab.materials, study: studyIn(lab.materials) },
    { space: 'shared' },
  )
  const world = await openWorld(roomFor(environment).room, request)
  const session = new ProcedureSession({
    procedure: lab,
    place: { course: course.id, type: 'lab', activity: id },
    skills: [],
    difficulty: 0,
    guidance: 'guided',
    now: () => 0,
  })
  session.attach(world)
  session.begin()
  const steps = lab.stages.flatMap((stage) => stage.steps)
  const act = (step: (typeof steps)[number]) =>
    doStep(world, session, step, piecesOf(lab.materials, step.target))
  for (const step of steps.slice(0, -1)) act(step)
  const robot = steps.find((step) => step.id === name)!
  layProgram(world, robot.target, id === 'codes-and-score' ? 'set-number:2' : 'forward')
  act(steps.at(-1)!)
  expect(session.result).toBeUndefined()
  act(robot)
  session.check()
  expect(session.result?.passed).toBe(true)
})
