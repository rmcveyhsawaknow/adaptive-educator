import { describe, expect, it } from 'vitest'
import { ProcedureSession } from '../../src/env/procedure/session'
import { TaskSession } from '../../src/env/procedure/task'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { doStep, library, piecesOf, studyIn } from './play'

// What the state evaluation found in the trades courses (#1340). Each fault is played here, and has to be noticed.

async function start(courseId: string, id: string) {
  const { course, labs, assessments } = library.courses.get(courseId)!
  const lab = labs.get(id)
  const test = [...assessments.values()].find(({ items }) => items.some((item) => item.id === id))
  const item = test?.items.find((item) => item.id === id)
  const work = lab ?? (item?.type === 'task' ? item : undefined)
  if (!work) throw new Error(`${courseId} has no ${id}`)
  const { environment, ...request } = placeFor(
    {
      course,
      place: (lab ?? test)!.place,
      materials: work.materials,
      study: studyIn(work.materials),
    },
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
  if (!lab) new TaskSession(world, { procedure: work })
  session.begin()
  const steps = work.stages.flatMap(({ steps }) => steps)
  const attempt = (id: string) => {
    const step = steps.find((step) => step.id === id)!
    doStep(world, session, step, piecesOf(work.materials, step.target))
  }
  /** Does all steps before this one, except those that are left out. */
  const to = (id: string) => {
    for (const step of steps.slice(
      0,
      steps.findIndex((step) => step.id === id),
    ))
      if (!session.isDone(step.id)) attempt(step.id)
  }
  const finish = () => {
    for (const step of steps) if (!session.isDone(step.id)) attempt(step.id)
  }
  return { world, session, attempt, to, finish }
}

describe('a step of a study model that a course asks for', () => {
  it.each([
    ['safe-on-the-site', 'check-model-task', 't-step', 'above-roof'],
    ['floors-roofs-and-stairs', 'check-model-task', 't-step', 'triangle'],
    ['concrete-windows-and-doors', 'check-model-task', 't-window-in', 'set-window'],
    ['concrete-windows-and-doors', 'check-model-task', 't-step', 'top-last'],
    ['shape-metal', 'check-model-task', 't-front', 'front-back'],
    ['shape-metal', 'check-model-task', 't-cut', 'cut-slot'],
    ['under-the-car', 'a-clunk-a-disc-and-a-code', 'see-steer', 'steer'],
    ['under-the-car', 'check-model-task', 't-lift', 'bump'],
    ['under-the-car', 'check-model-task', 't-still', 'calm'],
    ['cut-and-choose-metals', 'one-cut-with-gas-one-with-air', 'see-cut', 'cut-steel'],
    ['cut-and-choose-metals', 'check-model-task', 't-smoky', 'smoky'],
    ['cut-and-choose-metals', 'check-model-task', 't-shut', 'shut-off'],
    ['conduit-and-the-code', 'bend-prove-and-pull', 'see-missing', 'no-strap'],
    ['conduit-and-the-code', 'check-model-task', 't-loose', 'fault'],
    ['conduit-and-the-code', 'check-model-task', 't-tripped', 'trip'],
    ['sinks-toilets-water-heaters', 'drawing-to-dry-floor', 'see-open', 'opens'],
    ['sinks-toilets-water-heaters', 'check-model-task', 't-use', 'use'],
    ['sinks-toilets-water-heaters', 'check-model-task', 't-stuck', 'too-hot'],
    ['heat-the-house', 'alarm-furnace-duct', 'see-air', 'air'],
    ['heat-the-house', 'check-model-task', 't-nest', 'blocked'],
    ['heat-the-house', 'check-model-task', 't-dusty', 'filter'],
  ])('has the number that the learner sees in %s, %s, %s', (courseId, work, stepId, name) => {
    const { labs, assessments } = library.courses.get(courseId)!
    const item = [...assessments.values()].flatMap(({ items }) => items).find(({ id }) => id === work)
    const procedure = labs.get(work) ?? (item?.type === 'task' ? item : undefined)
    const step = procedure!.stages.flatMap(({ steps }) => steps).find(({ id }) => id === stepId)!
    const { model } = procedure!.materials.find(({ id }) => id === step.target)!
    const at = library.models.get(model!)!.steps!.findIndex(({ id }) => id === name)
    expect(at).toBeGreaterThanOrEqual(0)
    // Steps count from 1, and 0 means none
    expect(step.check).toMatchObject({ property: 'step', value: at + 1 })
  })
})

describe('a stair', () => {
  it.each([
    ['porch-floor-and-roof', 'rise', 7.5],
    ['check-build-task', 't-rise', 7.125],
  ])('has to have equal steps in %s', async (id, step, right) => {
    for (const off of [-0.0625, 0.0625]) {
      const { world, session, to } = await start('floors-roofs-and-stairs', id)
      to(step)
      world.set('stair', 'rise', right + off)
      session.check()
      expect(session.isDone(step), `${off}`).toBe(false)
      world.set('stair', 'rise', right)
      session.check()
      expect(session.isDone(step)).toBe(true)
      expect(world.value('stair', 'last-step')).toBe(0)
    }
  })
})

describe('the drawings of a house', () => {
  it.each(['porch-floor-and-roof', 'check-build-task'])('agree with each other in %s', (id) => {
    const { labs, assessments } = library.courses.get('floors-roofs-and-stairs')!
    const item = [...assessments.values()].flatMap(({ items }) => items).find((item) => item.id === id)
    const { materials } = labs.get(id) ?? (item as { materials: { id: string; values?: object }[] })
    const values = (id: string) => materials.find((one) => one.id === id)!.values as Record<string, number>
    const sheets = values('drawings')
    expect(sheets.width).toBe(sheets['joist-span'])
    expect(sheets.width).toBe(sheets.span)
    expect(values('roof').span).toBe(sheets.span)
    expect(values('stair')['total-rise']).toBe(sheets['total-rise'])
  })
  it.each([
    ['porch-floor-and-roof', 'rafter'],
    ['check-build-task', 't-rafter'],
  ])('give a rafter that fits in %s', async (id, step) => {
    const { world, session, to, attempt } = await start('floors-roofs-and-stairs', id)
    to(step)
    attempt(step)
    expect(session.isDone(step)).toBe(true)
    expect(world.value('roof', 'fits')).toBe(true)
  })
})

describe('a trench that the crew may use', () => {
  it('has its soil at least 2 feet from the edge', async () => {
    const { world } = await start('concrete-windows-and-doors', 'check-build-task')
    expect(world.value('trench-a', 'soil')).toBeGreaterThanOrEqual(2)
  })
  it('stays open until the end', async () => {
    const { world, session, to, finish } = await start('concrete-windows-and-doors', 'check-build-task')
    to('t-last')
    expect(session.isDone('t-leave-open')).toBe(true)
    if (world.held) world.perform(`put-back:${world.held}`)
    world.pointAt('trench-a')
    const close = world.actionsFor('trench-a').find(({ deed }) => deed.value === 'closed')!
    world.perform(close.id)
    finish()
    expect(world.value('trench-a', 'barrier')).toBe('closed')
    expect(session.isDone('t-leave-open')).toBe(false)
    expect(session.result).toBeFalsy()
  })
})

describe('a steel plate', () => {
  it.each([
    ['a-plate-with-two-threads', 'pass', 'thin'],
    ['check-plate-task', 't-pass', 't-thin'],
  ])('is not right with a burned or torn face in %s', async (id, cut, look) => {
    for (const [property, value] of [
      ['speed', 2500],
      ['feed', 20],
    ] as const) {
      const { world, session, to, attempt } = await start('shape-metal', id)
      const good = { speed: 800, feed: 4.8 }
      to(cut)
      world.set('mill', property, value)
      attempt(cut)
      world.set('mill', property, good[property])
      expect(world.value('plate', 'face')).not.toBe('smooth')
      to(look)
      attempt(look)
      expect(session.isDone(look), property).toBe(false)
    }
  })
  it.each([
    ['a-plate-with-two-threads', 'right-hole', 'see-right'],
    ['check-plate-task', 't-b-hole', 't-b-look'],
  ])('is not right with a rough hole in %s', async (id, drill, look) => {
    const { world, session, to, attempt } = await start('shape-metal', id)
    to(drill)
    world.set('press', 'speed', 200)
    attempt(drill)
    attempt(look)
    expect(world.value('plate', 'finish')).not.toBe('smooth')
    expect(session.isDone(look)).toBe(false)
  })
  it('is not right with holes at another height', async () => {
    const { world, session, to, attempt } = await start('shape-metal', 'a-plate-with-two-threads')
    to('left-lines')
    world.set('plate', 'mark-y', 2.25)
    to('see-holes')
    attempt('see-holes')
    expect(world.value('plate', 'hole-1-y')).toBe(2.25)
    expect(session.isDone('see-holes')).toBe(false)
  })
})

describe('a course that is played as it asks', () => {
  it.each([
    ['floors-roofs-and-stairs', 'porch-floor-and-roof'],
    ['shape-metal', 'a-plate-with-two-threads'],
    ['concrete-windows-and-doors', 'a-slab-and-a-window'],
    ['under-the-car', 'a-clunk-a-disc-and-a-code'],
    ['safe-on-the-site', 'noors-first-morning'],
  ])('ends as right: %s', async (course, id) => {
    const { session, finish } = await start(course, id)
    finish()
    expect(session.result?.passed).toBe(true)
  })
})
