import { describe, expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, library, piecesOf } from './play'

/** A lab, ready to start, with a way to do its steps by their ids. */
async function startLab(courseId: string, labId: string) {
  const { course, labs } = library.courses.get(courseId)!
  const lab = labs.get(labId)!
  const { environment, ...request } = placeFor(
    { course, place: lab.place, materials: lab.materials },
    { space: 'private' },
  )
  const world = await openWorld(roomFor(environment).room, request)
  const session = new ProcedureSession({
    procedure: lab,
    place: { course: courseId, type: 'lab', activity: labId },
    skills: [],
    difficulty: 0,
    guidance: 'guided',
    now: () => 0,
  })
  session.attach(world)
  session.begin()
  const steps = lab.stages.flatMap(({ steps }) => steps)
  const go = (...ids: string[]) => {
    for (const id of ids) {
      const step = steps.find((step) => step.id === id)!
      doStep(world, session, step, piecesOf(lab.materials, step.target))
    }
  }
  return { world, session, go }
}

/** The labs that came with the closed gaps in grade 4 math (#1636). */
describe('the labs for grade 4 math', () => {
  const stacks = ['stack-3', 'stack-3-1', 'stack-3-2', 'stack-4']

  it('take only the line that shows every length', async () => {
    for (const wrong of ['line-halves', 'line-ones']) {
      const { world, session } = await startLab('multiply-fractions', 'stack-the-marks')
      world.perform(`pick-up:${wrong}`)
      world.perform('receive:line-chart')
      expect(session.isDone('choose-line'), wrong).toBe(false)
    }
  })

  it('do not finish a line plot with a mark over a length that is not in the list', async () => {
    const { world, session, go } = await startLab('multiply-fractions', 'stack-the-marks')
    go('choose-line', ...stacks)
    const spare = piecesOf(
      library.courses.get('multiply-fractions')!.labs.get('stack-the-marks')!.materials,
      'marks',
    ).at(-1)!
    world.perform(`pick-up:${spare}`)
    world.perform('receive:over-3-3')
    world.perform('inspect:over-3-2')
    expect(session.result).toBeFalsy()
    expect(JSON.stringify(session.feedback)).toContain('No leaf is 3 3/4 inches long')
    world.perform(`pick-up:${spare}`)
    world.perform(`put-back:${spare}`)
    world.perform('inspect:over-3-2')
    expect(session.result).toBeTruthy()
  })

  it('do not finish a drawing whose points were moved away again', async () => {
    const { world, session, go } = await startLab('angles-and-grids', 'draw-on-a-grid')
    go('a-on-fold', 'b-on-fold')
    world.set('grid-1', 'x2', 7)
    world.perform('inspect:grid-1')
    expect(session.isDone('look-fold')).toBe(false)
    world.set('grid-1', 'x2', 6)
    world.perform('inspect:grid-1')
    expect(session.isDone('look-fold')).toBe(true)
    go('c2-up', 'c2-across')
    world.set('grid-2', 'x1', 3)
    world.perform('inspect:grid-2')
    expect(session.isDone('look-equal')).toBe(false)
    world.set('grid-2', 'x1', 2)
    world.perform('inspect:grid-2')
    go('c3-up', 'c3-across', 'look-right')
    expect(session.result).toBeTruthy()
  })
})
