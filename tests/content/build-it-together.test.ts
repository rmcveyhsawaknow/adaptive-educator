import { describe, expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, layProgram, library, piecesOf, PROGRAMS, studyIn } from './play'

async function start() {
  const { course, labs } = library.courses.get('build-it-together')!
  const lab = labs.get('repair-the-robot')!
  const { environment, ...request } = placeFor(
    { course, place: lab.place, materials: lab.materials, study: studyIn(lab.materials) },
    { space: 'private' },
  )
  const world = await openWorld(roomFor(environment).room, request)
  const session = new ProcedureSession({
    procedure: lab,
    place: { course: course.id, type: 'lab', activity: 'repair-the-robot' },
    skills: [],
    difficulty: 0,
    guidance: 'independent',
    now: () => 0,
  })
  session.attach(world)
  session.begin()
  const steps = lab.stages.flatMap(({ steps }) => steps)
  const at = (id: string) => steps.findIndex((step) => step.id === id)
  const doAll = (from: number, to = steps.length) => {
    for (const step of steps.slice(from, to))
      doStep(world, session, step, piecesOf(lab.materials, step.target))
  }
  const run = (program: string) => {
    layProgram(world, 'robot-board', program)
    world.pointAt('robot-board')
    const next = world.actionsFor('robot-board').find(({ deed }) => deed.action === 'switch-on')
    expect(next, 'the switch').toBeDefined()
    world.perform(next!.id)
  }
  return { world, session, at, doAll, run }
}

describe('the robot of Build it together', () => {
  it.each([
    [
      'the way to the counter depends on the box',
      'repeat:2 forward end if-gem pick-up right repeat:3 forward end end',
    ],
    [
      'the box is picked up without a question',
      'repeat:2 forward end if-gem end pick-up right repeat:3 forward end',
    ],
  ])('says no when %s', async (_, program) => {
    const { world, session, at, doAll, run } = await start()
    doAll(0, at('get-box'))
    run(program)
    expect(world.value('robot-board', 'at-goal')).toBe(true)
    expect(session.isDone('get-box')).toBe(false)
    run(PROGRAMS['get-box']!)
    expect(session.isDone('get-box')).toBe(true)
  })

  it('wants the repaired program at the end, too', async () => {
    const { session, at, doAll, run } = await start()
    doAll(0, at('see-box') + 1)
    expect(session.isDone('see-box')).toBe(true)
    run('repeat:4 forward end')
    doAll(at('see-box') + 1)
    session.check()
    expect(session.result).toBeFalsy()
    run(PROGRAMS['get-box']!)
    session.check()
    expect(session.result?.passed).toBe(true)
  })
})
