import { expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { library } from './play'

/** A lab at the level that shows only its goal. */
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
    guidance: 'independent',
    now: () => 0,
  })
  session.attach(world)
  session.begin()
  return { world, session }
}

// What the state evaluation found in two economics labs (#1465).
it.each([
  ['check after each bar', true],
  ['check once all three stand', false],
])('lets the bars of three jobs be set in any order: %s', async (_, isEach) => {
  const { world, session } = await startLab('work-wages-and-choosing-a-field', 'three-jobs-side-by-side')
  const kinds: unknown[] = []
  const check = () => {
    session.check()
    kinds.push(session.feedback?.kind)
  }
  for (const [chart, bars] of [
    ['new-jobs', { 3: 10, 2: 195, 1: 75 }],
    ['growth', { 2: 5, 3: 35, 1: 10 }],
  ] as const) {
    for (const [bar, value] of Object.entries(bars).reverse()) {
      world.set(chart, `bar-${bar}`, value)
      if (isEach) check()
    }
    if (!isEach) for (const _ of [1, 2, 3]) check()
  }
  for (const id of ['n-electric', 'n-nurse', 'n-solar', 'g-electric', 'g-nurse', 'g-solar'])
    expect(session.isDone(id), id).toBe(true)
  expect(kinds).not.toContain('miss')
})

it('names each check in the goal of the lab about the recession', async () => {
  const { goal, stages } = library.courses.get('the-whole-economy')!.labs.get('date-the-great-recession')!
  expect(goal).toContain('Do parts 1 to 5 in order.')
  const parts = goal.split(/\n\d\. /).slice(1, 3)
  for (const [i, part] of parts.entries())
    expect(part.match(/and check/g)?.length).toBe(stages[i]!.steps.length)
})
