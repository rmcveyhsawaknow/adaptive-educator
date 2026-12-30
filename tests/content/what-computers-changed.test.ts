import { describe, expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, library, piecesOf, studyIn } from './play'

async function atThePlan(guidance: 'guided' | 'independent') {
  const { course, labs } = library.courses.get('what-computers-changed')!
  const lab = labs.get('the-census-room-and-the-town')!
  const { environment, ...request } = placeFor(
    { course, place: lab.place, materials: lab.materials, study: studyIn(lab.materials) },
    { space: 'private' },
  )
  const world = await openWorld(roomFor(environment).room, request)
  const session = new ProcedureSession({
    procedure: lab,
    place: { course: course.id, type: 'lab', activity: lab.id },
    skills: [],
    difficulty: 0,
    guidance,
    now: () => 0,
  })
  session.attach(world)
  session.begin()
  const steps = lab.stages.flatMap(({ steps }) => steps)
  const last = steps.find(({ id }) => id === 'put-plan')!
  for (const step of steps)
    if (step !== last) doStep(world, session, step, piecesOf(lab.materials, step.target))
  const put = (card: string, on: string) => {
    if (world.held) world.perform(`put-back:${world.held}`)
    world.perform(`pick-up:${card}`)
    world.perform(`receive:${on}`)
  }
  return { world, session, put }
}

describe.each(['guided', 'independent'] as const)('the plan of What computers changed, %s', (guidance) => {
  it('does not say that the right plan breaks a limit when only its chart is wrong', async () => {
    const { world, session, put } = await atThePlan(guidance)
    put('plan-mix', 'pro')
    expect(session.isDone('put-plan')).toBe(false)
    expect(session.feedback?.text).toMatch(/goes on the chart “My plan.”/)
    expect(session.feedback?.text).not.toMatch(/breaks/)
    world.perform('pick-up:plan-mix')
    world.perform('receive:plan')
    expect(session.isDone('put-plan')).toBe(true)
    session.check()
    expect(session.result?.passed).toBe(true)
  })

  it.each(['plan-only', 'plan-cars'])('says to look at the limits again for %s', async (card) => {
    const { session, put } = await atThePlan(guidance)
    put(card, 'plan')
    expect(session.isDone('put-plan')).toBe(false)
    expect(session.feedback?.text).toMatch(/Look at wind, drivers and cost/)
  })
})
