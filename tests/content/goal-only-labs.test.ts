import { describe, expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, library, piecesOf, studyIn } from './play'

// A learner who works alone sees the goal and no steps. What the goal says has to be enough to finish.

async function alone(courseId: string, labId: string) {
  const { course, labs } = library.courses.get(courseId)!
  const lab = labs.get(labId)!
  const { environment, ...request } = placeFor(
    { course, place: lab.place, materials: lab.materials, study: studyIn(lab.materials) },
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
  const steps = lab.stages.flatMap(({ steps }) => steps)
  const act = (target: string, action: string) => {
    world.pointAt(target)
    world.perform(world.actionsFor(target).find(({ deed }) => deed.action === action)!.id)
  }
  const choose = (target: string, property: string, value: string | boolean) => {
    world.pointAt(target)
    const next = world
      .actionsFor(target)
      .find(({ deed }) => deed.property === property && deed.value === value)
    world.perform(next!.id)
  }
  return {
    world,
    session,
    steps,
    act,
    choose,
    take: (id: string) => {
      const step = steps.find((step) => step.id === id)!
      doStep(world, session, step, piecesOf(lab.materials, step.target))
    },
  }
}

describe('the engine lab of Energy moves', () => {
  const upToTheSpeed = async () => {
    const lab = await alone('energy-moves', 'inside-an-engine')
    lab.choose('engine', 'view', 'cutaway')
    lab.act('engine-piston', 'inspect')
    lab.world.set('engine', 'step', 3)
    lab.act('engine-crankshaft', 'inspect')
    lab.choose('engine', 'running', true)
    lab.world.set('engine', 'throttle', 60)
    return lab
  }

  it('ends for someone who does only what the goal says', async () => {
    const { session } = await upToTheSpeed()
    session.check()
    expect(session.result?.passed).toBe(true)
  })

  it('does not end while the engine stands still', async () => {
    const { session, choose } = await upToTheSpeed()
    choose('engine', 'running', false)
    session.check()
    expect(session.result).toBeUndefined()
    choose('engine', 'running', true)
    session.check()
    expect(session.result?.passed).toBe(true)
  })
})

describe('the lab Follow the carbon', () => {
  it('ends when the learner goes on to another step of the leaf cell after the chain', async () => {
    const { world, session, steps, take } = await alone('one-cell-to-a-body', 'follow-the-carbon')
    for (const { id } of steps) {
      take(id)
      if (id === 'see-chain') world.set('leaf', 'step', 5)
    }
    session.check()
    expect(session.result?.passed).toBe(true)
  })
})

describe('the lab Take a speech apart', () => {
  it('ends for a learner who works alone', async () => {
    const { session, steps, take } = await alone('words-that-shaped-a-nation', 'a-date-in-infamy')
    for (const { id } of steps) take(id)
    session.check()
    expect(session.result?.passed).toBe(true)
  })

  it('shows the places of the speech that decide “suggests,” in the goal and in the step', () => {
    const lab = library.courses.get('words-that-shaped-a-nation')!.labs.get('a-date-in-infamy')!
    const step = lab.stages.flatMap(({ steps }) => steps).find(({ id }) => id === 'put-plan')!
    for (const text of [lab.goal, step.instruction]) {
      expect(text).toContain('was still in conversation')
      expect(text).toContain('deliberately planned many days or even weeks ago')
    }
  })
})
