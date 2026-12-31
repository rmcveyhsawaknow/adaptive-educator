import { describe, expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, library, piecesOf, studyIn } from './play'

/** The points that the state evaluation found after the corrections of #1465. */
async function lab(courseId: string, id: string) {
  const { course, labs } = library.courses.get(courseId)!
  const work = labs.get(id)!
  const { environment, ...request } = placeFor(
    { course, place: work.place, materials: work.materials, study: studyIn(work.materials) },
    { space: 'private' },
  )
  const world = await openWorld(roomFor(environment).room, request)
  const session = new ProcedureSession({
    procedure: work,
    place: { course: courseId, type: 'lab', activity: id },
    skills: [],
    difficulty: 0,
    guidance: 'independent',
    now: () => 0,
  })
  session.attach(world)
  session.begin()
  const steps = work.stages.flatMap(({ steps }) => steps)
  const attempt = (id: string) => {
    const step = steps.find((step) => step.id === id)!
    doStep(world, session, step, piecesOf(work.materials, step.target))
  }
  const to = (id: string) => {
    for (const step of steps) {
      if (step.id === id) return
      if (!session.isDone(step.id)) attempt(step.id)
    }
  }
  return { world, session, steps, attempt, to, last: steps.at(-1)!.id }
}

describe('the labs after the second state evaluation', () => {
  it('do not take a message for locked that left open', async () => {
    const { world, session, attempt, to, last } = await lab('safe-and-connected', 'get-the-message-through')
    to('lock-it')
    world.set('net', 'hop', 5)
    attempt('lock-it')
    attempt('see-locked')
    expect(session.isDone('see-locked')).toBe(false)
    world.set('net', 'hop', 0)
    attempt('see-locked')
    expect(session.isDone('see-locked')).toBe(true)
    to(last)
    attempt(last)
    expect(session.result?.passed).toBe(true)
  })

  it('let the magnets come closer right after they were turned', async () => {
    const { world, session, attempt, to } = await lab('forces-and-magnets', 'push-pull-crash')
    to('apart')
    world.perform('choose.facing.north:magnets')
    attempt('closer')
    expect(world.value('magnets', 'gap')).toBe(2)
    expect(session.isDone('apart')).toBe(true)
    expect(session.isDone('closer')).toBe(true)
  })

  it.each([
    ['the first card', 'fill-ten'],
    ['the second card', 'put-rest'],
  ])('notice counters too many on %s at the end', async (_, before) => {
    const { session, attempt, to, last } = await lab('add-and-take-away', 'ten-and-more')
    to(last)
    attempt(before)
    attempt(last)
    expect(session.result).toBeFalsy()
  })

  it.each([
    ['ten on each side', { 'left-ones': 10, 'right-ones': 10 }],
    ['eight on each side', { 'left-ones': 8, 'right-ones': 8 }],
    ['a bag more on each side', { 'left-bags': 1, 'right-bags': 1 }],
  ])('want nine on each side of the scale, not %s', async (_, wrong) => {
    const { world, session, attempt, to } = await lab('add-and-take-away', 'ten-and-more')
    to('look-level')
    for (const [property, value] of Object.entries(wrong)) world.set('scale', property, value)
    expect(world.value('scale', 'balanced')).toBe(true)
    attempt('look-level')
    expect(session.isDone('look-level')).toBe(false)
    for (const side of ['left', 'right']) {
      world.set('scale', `${side}-ones`, 9)
      world.set('scale', `${side}-bags`, 0)
    }
    attempt('look-level')
    expect(session.isDone('look-level')).toBe(true)
    expect(session.result?.passed).toBe(true)
  })
})
