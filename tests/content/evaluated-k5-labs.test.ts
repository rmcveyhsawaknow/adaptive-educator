// What the state evaluation found in the labs of the newer K-5 courses (#1340).
import { describe, expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, library, piecesOf, studyIn } from './play'

async function start(courseId: string, labId: string, guidance: 'guided' | 'independent' = 'guided') {
  const { course, labs } = library.courses.get(courseId)!
  const lab = labs.get(labId)!
  const journey = library.journeys.get(lab.place?.journey ?? course.environment.journey ?? '')
  const { environment, ...request } = placeFor(
    { course, place: lab.place, journey, materials: lab.materials, study: studyIn(lab.materials) },
    { space: 'private' },
  )
  const world = await openWorld(roomFor(environment).room, request)
  const session = new ProcedureSession({
    procedure: lab,
    place: { course: courseId, type: 'lab', activity: labId },
    skills: [],
    difficulty: 0,
    guidance,
    now: () => 0,
  })
  session.attach(world)
  session.begin()
  const steps = lab.stages.flatMap(({ steps }) => steps)
  const put = (card: string, on: string) => {
    if (world.held) world.perform(`put-back:${world.held}`)
    world.perform(`pick-up:${card}`)
    world.perform(`receive:${on}`)
  }
  const does = (...ids: string[]) => {
    for (const id of ids) {
      const step = steps.find((step) => step.id === id)!
      doStep(world, session, step, piecesOf(lab.materials, step.target))
    }
  }
  const choose = (target: string, property: string, value: string | number) => {
    world.pointAt(target)
    if (typeof value === 'number') return world.set(target, property, value)
    const next = world
      .actionsFor(target)
      .find(({ deed }) => deed.property === property && deed.value === value)
    world.perform(next!.id)
  }
  return { session, world, steps, put, does, choose }
}

describe('Every word has a job', () => {
  it.each(['guided', 'independent'] as const)('never says that a verb is no verb: %s', async (guidance) => {
    const { session, world, steps, put, does } = await start(
      'every-word-has-a-job',
      'the-front-page',
      guidance,
    )
    for (const [card, tray] of [
      ['saw', 'verb-tray'],
      ['see', 'verb-tray'],
      ['pepper', 'noun-tray'],
      ['children', 'noun-tray'],
    ] as const) {
      put(card, tray)
      expect(session.feedback?.text ?? '').not.toMatch(/tray “(Verbs|Nouns)”|Ask what/)
      world.perform(`pick-up:${card}`)
      world.perform(`put-back:${card}`)
    }
    does(...steps.map(({ id }) => id))
    expect(session.result).toMatchObject({ passed: true })
  })

  it('still tells a learner who puts a word on the wrong tray', async () => {
    const { session, put } = await start('every-word-has-a-job', 'the-front-page')
    put('swoop', 'noun-tray')
    expect(session.isDone('put-swoop')).toBe(false)
    expect(session.feedback?.text).toMatch(/Ask what the word does/)
  })
})

it('Crack a new word takes its parts in any order', async () => {
  const { session, does } = await start('crack-a-new-word', 'your-word-book', 'independent')
  does('put-abundant', 'put-plentiful', 'lay-signal', 'lay-strong', 'lay-word')
  // A rack counts once the learner presses Check.
  for (let i = 0; i < 3; i++) session.check()
  expect(session.result).toMatchObject({ passed: true, accuracy: 1, order: 1 })
})

it('Graphs that tell the story looks at the strips again', async () => {
  const { session, steps, does, choose } = await start('graphs-that-tell-the-story', 'graphs-on-the-table')
  does(...steps.map(({ id }) => id).filter((id) => !/plot/.test(id)), 'look-plot')
  choose('strips', 'bar-3', 2)
  does('plot-1', 'plot-2', 'plot-4')
  expect(session.result).toBeFalsy()
  choose('strips', 'bar-3', 0)
  does('look-plot')
  session.check()
  expect(session.result?.passed).toBe(true)
})

it.each([
  [10, 'left'],
  [2, 'no'],
])('Light, warmth and a push wants the box to go to the right: %i from the right', async (push, moves) => {
  const { session, world, steps, does, choose } = await start('light-warmth-and-a-push', 'light-and-push')
  does(...steps.map(({ id }) => id).filter((id) => id !== 'look-right'))
  choose('push-box', 'from-left', 4)
  choose('push-box', 'from-right', push)
  does('look-right')
  expect(world.value('push-box', 'moves')).toBe(moves)
  expect(session.result).toBeFalsy()
  choose('push-box', 'from-right', 0)
  does('look-right')
  expect(session.result?.passed).toBe(true)
})

it('Maps that show why reads the length of the thread without a detour', async () => {
  const { session, steps, does, choose } = await start('maps-that-show-why', 'a-town-and-the-world')
  does(...steps.map(({ id }) => id).filter((id) => id !== 'read'))
  choose('thread', 'via', 'pin-a')
  does('read')
  expect(session.result).toBeFalsy()
  choose('thread', 'via', 'none')
  does('read')
  expect(session.result?.passed).toBe(true)
})

// What the second evaluation found (#1371).
it.each([
  ['via', 'pin-a', 'none'],
  ['from', 'pin-b', 'orleans'],
  ['to', 'pin-b', 'lowell'],
] as const)(
  'Maps that show why does not end with a wrong thread after an early look: %s',
  async (property, wrong, right) => {
    for (const guidance of ['guided', 'independent'] as const) {
      const { session, steps, does, choose } = await start(
        'maps-that-show-why',
        'a-town-and-the-world',
        guidance,
      )
      const first = steps.map(({ id }) => id).filter((id) => !['from', 'to', 'read'].includes(id))
      does(...first)
      choose('thread', 'from', 'orleans')
      choose('thread', 'to', 'lowell')
      does('read')
      choose('thread', property, wrong)
      for (let i = 0; i < 3; i++) session.check()
      expect(session.result?.passed).toBeFalsy()
      choose('thread', property, right)
      for (let i = 0; i < 3; i++) session.check()
      does('read')
      expect(session.result?.passed).toBe(true)
    }
  },
)

it('Maps that show why takes the card after one look at a right map', async () => {
  const { session, world, steps, does, put } = await start(
    'maps-that-show-why',
    'a-town-and-the-world',
    'independent',
  )
  does(
    ...steps
      .slice(
        0,
        steps.findIndex(({ id }) => id === 'put-card-a'),
      )
      .map(({ id }) => id),
  )
  world.pointAt('many')
  put('card-a', 'many')
  expect(session.isDone('put-card-a')).toBe(true)
})

it.each([
  ['graphs-that-tell-the-story', 'graphs-on-the-table', /look closely at the chart “Strips.”/],
  [
    'maps-that-show-why',
    'a-town-and-the-world',
    /look closely at the town map.*look closely at the thread/s,
  ],
  ['ask-check-argue', 'the-case-of-the-flag', /look closely at the argument card/i],
])('%s names each close look in the goal of its lab', (course, lab, looks) => {
  expect(library.courses.get(course)!.labs.get(lab)!.goal).toMatch(looks)
})
