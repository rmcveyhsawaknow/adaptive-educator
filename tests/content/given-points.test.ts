import { describe, expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, library, piecesOf, play } from './play'

// Points that a graph shows at the start can be moved. A lab must not end as passed while one of them is wrong.
const CASES: [course: string, lab: string, after: string, board: string, set: Record<string, number>][] = [
  ['roots-fractions-powers', 'catch-the-false-answer', 'zeros-look', 'zeros', { y1: 4, y2: -5 }],
  ['roots-fractions-powers', 'catch-the-false-answer', 'zero-high', 'zeros', { y1: 4, y2: -5 }],
  ['roots-fractions-powers', 'catch-the-false-answer', 'five-swings', 'round', { y1: 0.1 }],
  ['lines-through-data', 'the-burning-candle', 'close-enough', 'candle', { slope: -2, start: 26 }],
  ['lines-through-data', 'the-burning-candle', 'left-look', 'leftover', { x1: 2, x2: 9 }],
  ['move-match-construct', 'lay-out-a-pattern', 'turn-look', 'turn', { x1: 3 }],
  ['move-match-construct', 'lay-out-a-pattern', 'grow-look', 'grow', { x2: 12 }],
  ['move-match-construct', 'lay-out-a-pattern', 'grow-look', 'grow', { y1: 0 }],
  ['move-match-construct', 'lay-out-a-pattern', 'crossing', 'fourth', { x3: 9 }],
  ['move-match-construct', 'lay-out-a-pattern', 'c-up', 'fourth', { x1: 2 }],
  ['circles-and-coordinates', 'a-round-plaza', 'street-look', 'street', { x2: 14 }],
  ['circles-and-coordinates', 'a-round-plaza', 'equation', 'street', { x1: 5 }],
]

/** Follows a lab, moves given points after one step, and goes on without putting them back. */
async function stray(
  courseId: string,
  labId: string,
  after: string,
  board: string,
  set: Record<string, number>,
) {
  const { course, labs } = library.courses.get(courseId)!
  const lab = labs.get(labId)!
  const { environment, ...request } = placeFor(
    { course, place: lab.place, journey: undefined, materials: lab.materials },
    { space: 'shared' },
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
  for (const step of lab.stages.flatMap(({ steps }) => steps)) {
    doStep(world, session, step, piecesOf(lab.materials, step.target))
    if (step.id === after) for (const [name, value] of Object.entries(set)) world.set(board, name, value)
  }
  session.check()
  return session.result?.passed ?? false
}

describe('points that a graph gives', () => {
  it.each([...new Set(CASES.map(([course, lab]) => `${course}/${lab}`))])(
    'leave the right way through %s with full points',
    async (path) => {
      const [id, lab] = path.split('/') as [string, string]
      const { course, labs } = library.courses.get(id)!
      const { problems } = await play(course, labs.get(lab)!, labs.get(lab)!.place, 'shared')
      expect(problems).toEqual([])
    },
  )

  it.each(CASES)('%s/%s does not pass with a moved point after %s', async (...one) => {
    expect(await stray(...one)).toBe(false)
  })
})
