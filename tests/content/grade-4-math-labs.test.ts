import { describe, expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { TaskSession } from '../../src/env/procedure/task'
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
    go('c3-up', 'c3-across', 'look-right', 'lay-strips', 'set-corner', 'look-corner')
    expect(session.result).toBeTruthy()
  })

  it('finish when every line, ray, triangle and plot is made', async () => {
    for (const [course, id] of [
      ['work-with-large-numbers', 'set-it-on-the-line'],
      ['decimals', 'how-far-from-zero'],
      ['angles-and-grids', 'draw-rays-and-triangles'],
      ['multiply-fractions', 'plot-that-tells'],
    ] as const) {
      const { session, go } = await startLab(course, id)
      const steps = library.courses
        .get(course)!
        .labs.get(id)!
        .stages.flatMap(({ steps }) => steps)
      go(...steps.map(({ id }) => id))
      expect(session.result, id).toBeTruthy()
    }
  })

  it('do not take a ray that starts and ends at the same point', async () => {
    const { world, session, go } = await startLab('angles-and-grids', 'draw-rays-and-triangles')
    go('ray-start', 'ray-through')
    world.set('ray-grid', 'y2', 2)
    world.perform('inspect:ray-grid')
    expect(session.isDone('look-ray')).toBe(false)
    world.set('ray-grid', 'y2', 8)
    world.perform('inspect:ray-grid')
    expect(session.isDone('look-ray')).toBe(true)
  })

  it('make a scalene triangle at every place that the obtuse angle allows', () => {
    const lab = library.courses.get('angles-and-grids')!.labs.get('draw-rays-and-triangles')!
    const { values } = lab.materials.find(({ id }) => id === 'obtuse-grid')!
    const v = values as Record<string, number>
    for (let x = 9; x <= 12; x++) {
      const [a, b, c] = [
        [v['start-x1']!, v['start-y1']!],
        [v['start-x2']!, v['start-y2']!],
        [x, v['start-y3']!],
      ] as const
      const far = (p: readonly number[], q: readonly number[]) =>
        (p[0]! - q[0]!) ** 2 + (p[1]! - q[1]!) ** 2
      const sides = [far(a, b), far(a, c), far(b, c)]
      expect(new Set(sides).size, `C at ${x}`).toBe(3)
      expect(sides[1]!, `C at ${x}`).toBeGreaterThan(sides[0]! + sides[2]!)
    }
  })
})

/** A practical task of a test, with every step done right. */
async function doneTask(courseId: string, testId: string, itemId: string) {
  const { course, assessments } = library.courses.get(courseId)!
  const { items, place } = assessments.get(testId)!
  const item = items.find(({ id }) => id === itemId)!
  if (item.type !== 'task') throw new Error(`${itemId} is not a task`)
  const { environment, ...request } = placeFor(
    { course, place, materials: item.materials },
    { space: 'private' },
  )
  const world = await openWorld(roomFor(environment).room, request)
  const session = new ProcedureSession({
    procedure: item,
    place: { course: courseId, type: 'lab', activity: itemId },
    skills: [],
    difficulty: 0,
    guidance: 'guided',
    now: () => 0,
  })
  session.attach(world)
  const task = new TaskSession(world, { procedure: item })
  session.begin()
  const steps = item.stages.flatMap(({ steps }) => steps)
  for (const step of steps) doStep(world, session, step, piecesOf(item.materials, step.target))
  expect(task.passed.length).toBe(steps.length)
  return { world, task, steps }
}

describe('the tasks in the tests for grade 4 math', () => {
  it.each([
    ['check-make-whole-plot', 't-marks', 'over-6', 't-stack-6-1'],
    ['check-plot-eighths', 'seed-marks', 'seed-6', 't-stack-7'],
  ])(
    '%s takes a step back when a mark goes to the empty pile at the end',
    async (id, marks, pile, lost) => {
      const { world, task } = await doneTask('multiply-fractions', 'plots-check', id)
      const last = world.things.filter((thing) => thing.id.startsWith(marks)).at(-1)!.id
      world.perform(`pick-up:${last}`)
      world.perform(`receive:${pile}`)
      expect(task.passed).not.toContain(lost)
    },
  )

  it('give no full points for a line, a ray or a triangle that is none', async () => {
    for (const [id, grid, property, value, look] of [
      ['check-draw-fold', 'arrow-grid', 'x1', 9, 't-look'],
      ['check-make-lines', 'line-grid', 'y4', 2, 't-look-lines'],
      ['check-make-triangle', 'triangle-grid', 'x2', 5, 't-look-triangle'],
    ] as const) {
      const { world, task } = await doneTask('angles-and-grids', 'shape-check', id)
      if (id === 'check-draw-fold') world.set(grid, 'x2', 9)
      world.set(grid, property, value)
      world.perform(`inspect:${grid}`)
      expect(task.passed, id).not.toContain(look)
    }
  })
})
