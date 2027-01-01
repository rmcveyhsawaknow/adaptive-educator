import { expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, library, piecesOf, play, studyIn } from './play'

const { course, labs } = library.courses.get('fix-it-and-set-it-up')!

// At the end, the program still has to do what the goal of the lab says.
it.each([
  ['run-the-tank', 'on-30'],
  ['run-the-tank', 'off-80'],
  ['run-the-tank', 'above'],
  ['run-the-tank', 'power-1'],
  ['the-tank-that-runs-over', 'guard-100'],
  ['the-tank-that-runs-over', 'line-2-above'],
  ['the-tank-that-runs-over', 'join-a'],
])('%s does not pass when %s is changed later', async (id, step) => {
  const lab = labs.get(id)!
  const { noticed } = await play(course, lab, lab.place, 'shared', step)
  expect(noticed).toBe(true)
})

// These settings belong to no step. The results of the trials hold them.
it.each([
  ['run-the-tank', 'line-2', 'value', 255],
  ['the-tank-that-runs-over', 'line-3', 'value', 255],
  ['the-tank-that-runs-over', 'line-2', 'reading', 1000],
  ['the-tank-that-runs-over', 'line-1', 'value', 0],
])(
  '%s looks at the trial again when %s gets another %s, until the end',
  async (id, line, property, wrong) => {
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
    for (const step of steps.slice(0, -1))
      doStep(world, session, step, piecesOf(lab.materials, step.target))
    const right = world.value(line, property) as number
    const change = (value: number) => {
      world.pointAt(line)
      world.set(line, property, value)
    }
    change(wrong)
    expect(world.value(line, property)).toBe(wrong)
    const last = steps.at(-1)!
    doStep(world, session, last, piecesOf(lab.materials, last.target))
    expect(session.result).toBeUndefined()
    change(right)
    for (const step of steps)
      if (step.until && !session.isDone(step.id))
        doStep(world, session, step, piecesOf(lab.materials, step.target))
    session.check()
    expect(session.result?.passed).toBe(true)
  },
)
