import { describe, expect, it } from 'vitest'
import type { World } from '../../src/env/interaction/world'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, library, piecesOf, play, studyIn } from './play'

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

// Cards that were sorted right can be moved to another chart later. The lab must notice that at the end, too.
const SORTED: [course: string, lab: string, after: string, moves: Record<string, string>][] = [
  [
    'read-a-region',
    'soil-lines-and-a-river',
    'put-d-limit',
    { 'a-plow': 'on-people', 'a-dry': 'on-nature' },
  ],
  ['read-a-region', 'soil-lines-and-a-river', 'put-r-dry', { 'r-secret': 'coop', 'r-data': 'conflict' }],
  ['a-series-of-works', 'propose-it-for-a-place', 'put-r-new', { 'r-new': 'free', 'r-old': 'ask' }],
  ['a-series-of-works', 'propose-it-for-a-place', 'put-r-new', { 'r-own': 'ask' }],
]

/** Follows a lab, changes something after one step, and goes on without putting it back. */
async function stray(courseId: string, labId: string, after: string, change: (world: World) => void) {
  const { course, labs } = library.courses.get(courseId)!
  const lab = labs.get(labId)!
  const { environment, ...request } = placeFor(
    {
      course,
      place: lab.place,
      journey: undefined,
      materials: lab.materials,
      study: studyIn(lab.materials),
    },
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
    if (step.id === after) change(world)
  }
  session.check()
  return session.result?.passed ?? false
}

describe('points that a graph gives', () => {
  it.each([...new Set([...CASES, ...SORTED].map(([course, lab]) => `${course}/${lab}`))])(
    'leave the right way through %s with full points',
    async (path) => {
      const [id, lab] = path.split('/') as [string, string]
      const { course, labs } = library.courses.get(id)!
      const { problems } = await play(course, labs.get(lab)!, labs.get(lab)!.place, 'shared')
      expect(problems).toEqual([])
    },
  )

  it.each(CASES)(
    '%s/%s does not pass with a moved point after %s',
    async (course, lab, after, board, set) => {
      const change = (world: World) => {
        for (const [name, value] of Object.entries(set)) world.set(board, name, value)
      }
      expect(await stray(course, lab, after, change)).toBe(false)
    },
  )
})

describe('sorted cards', () => {
  it.each(SORTED)('%s/%s does not pass with a card moved after %s', async (course, lab, after, moves) => {
    const change = (world: World) => {
      for (const [card, chart] of Object.entries(moves)) {
        if (world.held) world.perform(`put-back:${world.held}`)
        world.perform(`pick-up:${card}`)
        world.pointAt(chart)
        world.perform(`receive:${chart}`)
        expect(world.placeOf(card)).toMatchObject({ at: 'on', id: chart })
      }
    }
    expect(await stray(course, lab, after, change)).toBe(false)
  })
})
