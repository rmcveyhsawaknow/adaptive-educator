import { globSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { describe, expect, it } from 'vitest'
import sample from '../../content/courses/sample-fractions/labs/fraction-strips.json'
import type { NewEvent } from '../../src/app/storage/event-log'
import { World } from '../../src/env/interaction/world'
import { ProcedureSession, type Guidance, type Procedure, type Step } from '../../src/env/procedure/session'
import { inches } from '../../src/env/equipment/inches'
import { TABLETOP } from '../../src/env/equipment/tabletop'
import { isBoard } from '../../src/env/equipment/board-models'
import { buildMath } from '../../src/env/equipment/math-models'
import { isMath } from '../../src/env/equipment/math-table'
import { isPaper } from '../../src/env/equipment/paper-models'
import { isSized, TABLETOP_MODELS } from '../../src/env/equipment/tabletop-models'
import { openWorld, placeFor, roomFor, ROOMS } from '../../src/env/registry'
import { createWorld as nook } from '../../src/env/rooms/study-nook.world'
import { createWorld as science } from '../../src/env/rooms/science-lab.world'
import { createWorld as workshop } from '../../src/env/rooms/workshop.world'
import { studyIn } from '../content/play'
import { follow } from './follow'
import type { Assessment, Lab } from '../../src/schema/content'

const SAMPLE = sample as unknown as Lab

/** Two passes with a welder, with one hazard of each kind. */
const WELD: Procedure = {
  goal: 'Weld the plates.',
  materials: [
    { id: 'plates', name: 'Steel plates', equipment: 'steel-plate' },
    { id: 'gun', name: 'Welding gun', equipment: 'welding-gun' },
    { id: 'machine', name: 'MIG welder', equipment: 'welder' },
    { id: 'helmet', name: 'Welding helmet', equipment: 'welding-helmet' },
  ],
  stages: [
    {
      id: 'ready',
      title: 'Get ready',
      ordered: false,
      steps: [
        {
          id: 'helmet-on',
          instruction: 'Put on the helmet.',
          action: 'wear',
          target: 'helmet',
          check: { type: 'done' },
        },
        {
          id: 'current',
          instruction: 'Set the current to 115 A.',
          action: 'set',
          target: 'machine',
          check: { type: 'range', property: 'amperage', min: 110, max: 120 },
          feedback: 'Too little current does not melt the edges.',
          hint: 'The plates are 3 millimeters thick.',
        },
      ],
    },
    {
      id: 'weld',
      title: 'Weld',
      ordered: true,
      steps: [
        {
          id: 'power',
          instruction: 'Switch on the welder.',
          action: 'switch-on',
          target: 'machine',
          check: { type: 'done' },
        },
        {
          id: 'join',
          instruction: 'Weld the joint.',
          action: 'use',
          target: 'plates',
          with: 'gun',
          check: { type: 'done' },
        },
      ],
    },
  ],
  hazards: [
    {
      id: 'bare-eyes',
      name: 'Bare eyes',
      severity: 'danger',
      teaching: 'The arc burns eyes within seconds.',
      rule: { type: 'require-before', step: 'helmet-on', before: 'power' },
    },
    {
      id: 'too-hot',
      name: 'Too much current',
      severity: 'caution',
      teaching: 'It burns through the plate.',
      rule: { type: 'limit', target: 'machine', property: 'amperage', max: 140 },
    },
    {
      id: 'touch',
      name: 'Hot metal',
      severity: 'danger',
      teaching: 'It stays hot for minutes.',
      rule: { type: 'forbid', action: 'pick-up', target: 'plates' },
    },
  ],
}
const RUBRIC = { weights: { accuracy: 0.4, order: 0.2, safety: 0.2, time: 0.2 }, passScore: 0.7 }

function start(
  procedure: Procedure,
  world: World,
  { guidance = 'guided' as Guidance, now = () => 0, rubric = RUBRIC } = {},
) {
  const events: NewEvent[] = []
  const session = new ProcedureSession({
    procedure,
    place: { course: 'c', type: 'lab', activity: 'l' },
    skills: ['s'],
    difficulty: 0,
    rubric,
    guidance,
    now,
    record: (...more) => void events.push(...more),
  })
  session.attach(world)
  session.begin()
  const of = (verb: NewEvent['verb']) => events.filter((event) => event.verb === verb)
  return { session, events, of }
}

const booth = (options = {}) => {
  const world = workshop({ bay: 'welding-booth', materials: WELD.materials })
  world.perform('travel:gear-wall')
  const wear = (...ids: string[]) => {
    for (const id of ids) world.perform(`wear:${id}`)
  }
  return { world, wear, ...start(WELD, world, options) }
}

describe('a lab from a content file', () => {
  const doLab = (world: World) => {
    world.perform('inspect:whole')
    world.perform('inspect:fourths-2')
    for (const id of ['fourths', 'fourths-2', 'fourths-3', 'fourths-4']) {
      world.perform(`pick-up:${id}`)
      world.perform('receive:whole')
    }
    expect(world.value('whole', 'covered')).toBe(1)
    world.perform('pick-up:fourths')
    world.perform('put-back:fourths')
    world.perform('pick-up:whole')
    world.perform('measure:fourths')
  }

  it.each(['study-nook', 'classroom', 'museum', 'world-location'] as const)(
    'runs from start to end in the %s',
    async (room) => {
      const { createWorld } = await ROOMS[room]!.world()
      const world = createWorld({ materials: SAMPLE.materials, bay: 'desk' })
      const { session, of } = start(SAMPLE, world)
      doLab(world)
      expect(session.result).toMatchObject({ accuracy: 1, order: 1, safety: 1, score: 1, passed: true })
      expect(of('performed').map((event) => 'object' in event && event.object)).toEqual([
        'inspect-whole',
        'inspect-fourth',
        'cover-whole',
        'measure-one',
      ])
      expect(of('completed')).toEqual([expect.objectContaining({ score: 1, modality: 'hands-on' })])
    },
  )

  /** Every lab with the rooms it can open in, for a learner who likes company and one who does not. */
  const LABS = globSync('content/courses/*/labs/*.json').flatMap((file) => {
    const lab: Lab = JSON.parse(readFileSync(file, 'utf8'))
    const course = JSON.parse(readFileSync(join(dirname(file), '../course.json'), 'utf8'))
    return (['shared', 'private'] as const).map((space) => {
      const { environment, ...request } = placeFor(
        { course, place: lab.place, materials: lab.materials, study: studyIn(lab.materials) },
        { space },
      )
      return { file, lab, room: roomFor(environment), request }
    })
  })

  it('sets out the materials of every lab in the rooms it can open in', async () => {
    for (const { file, room, request } of LABS) {
      const { createWorld } = await room.room.world()
      expect(() => createWorld(request), `${file} in ${room.id}`).not.toThrow()
    }
  })

  it('starts every lab and task with the values that its file gives', async () => {
    const tasks = globSync('content/courses/*/assessments/*.json').flatMap((file) => {
      const { items = [], place }: Assessment = JSON.parse(readFileSync(file, 'utf8'))
      const course = JSON.parse(readFileSync(join(dirname(file), '../course.json'), 'utf8'))
      return items.flatMap((item) => {
        if (item.type !== 'task') return []
        const { materials } = item
        const setting = { course, place, materials, study: studyIn(materials) }
        const { environment, ...request } = placeFor(setting, { space: 'shared' })
        return [{ file: `${file}#${item.id}`, lab: item, room: roomFor(environment), request }]
      })
    })
    const wrong: string[] = []
    let compared = 0
    for (const { file, lab, room, request } of [...LABS, ...tasks]) {
      const world = await openWorld(room.room, request)
      for (const { id, values = {} } of lab.materials)
        for (const piece of world.things.filter(({ material }) => material === id))
          for (const control of piece.controls ?? []) {
            // Rooms read other values by themselves, such as the place of a pin or the number of a choice.
            const asked = values[control.property]
            if (control.type !== 'number' || asked === undefined) continue
            const start = world.value(piece.id, control.property)
            compared++
            if (start !== asked)
              wrong.push(`${file} in ${room.id}: ${piece.id}.${control.property} is ${start}, not ${asked}`)
          }
    }
    expect(wrong).toEqual([])
    expect(compared).toBeGreaterThan(20)
  })

  // The sample puts several pieces in one place, and has its own test above. tests/content/courses.test.ts plays
  // the labs of every course.
  const PLAYED = LABS.filter(({ file }) => file.includes('electric-circuits'))

  it.each(PLAYED)(
    'is finished by a learner who follows the steps: $lab.id',
    async ({ lab, room, request }) => {
      const world = await openWorld(room.room, request)
      const { session } = start(lab, world)
      follow(world, lab.stages)
      // A setting that is the last step of a lab waits for the Check button
      session.check()
      expect(session.result).toMatchObject({ accuracy: 1, safety: 1, passed: true })
    },
  )

  it('gives each piece of a material an id of its own', () => {
    const material = (id: string, quantity?: number) => ({
      id,
      name: 'Counters',
      equipment: 'counter',
      quantity,
    })
    const world = nook({ materials: [material('red', 3), material('red-2')] })
    const pieces = world.things.filter(({ equipment }) => equipment === 'counter')
    expect(pieces.map(({ id, material: of, name }) => [id, of, name])).toEqual([
      ['red', 'red', 'counters 1'],
      ['red-2-more', 'red', 'counters 2'],
      ['red-3', 'red', 'counters 3'],
      ['red-2', 'red-2', 'counters'],
    ])
  })
})

describe('the work table', () => {
  it('has its equipment in the guide for authors, with a model for each', () => {
    const guide = readFileSync('docs/environments/labs.md', 'utf8')
    for (const id of Object.keys(TABLETOP)) {
      expect(guide).toContain(`\`${id}\``)
      if (isMath(id)) expect(buildMath(id).object.name).toBe(id)
      // Boards are drawn from their world, in boards.test.ts.
      else if (!isSized(id) && !isBoard(id) && !isPaper(id)) expect(TABLETOP_MODELS.build(id).name).toBe(id)
    }
  })

  const strip = (id: string, share: number, quantity = 1) => ({
    id,
    name: id,
    equipment: 'fraction-strip',
    quantity,
    values: { share },
  })
  const lay = (world: World, id: string, on: string) => {
    world.perform(`pick-up:${id}`)
    return world.perform(`receive:${on}`).done
  }

  it('has room for strips up to the end of the one below, and compares them', () => {
    const world = nook({
      materials: [strip('thirds', 2 / 3), strip('half', 1 / 2), strip('sixths', 1 / 6, 5)],
    })
    expect([lay(world, 'half', 'thirds'), lay(world, 'sixths', 'thirds')]).toEqual([true, true])
    expect(lay(world, 'sixths-2', 'thirds')).toBe(false)
    expect(world.value('thirds', 'covered')).toBeCloseTo(1)
    world.perform('pick-up:half')
    expect(world.perform('measure:thirds')).toMatchObject({
      message: expect.stringContaining('It is 2 twelfths of the whole longer than the half.'),
      readings: [{ property: 'twelfths-longer', value: 2 }],
    })
  })

  it('measures strips on a card with a ruler, in inches', () => {
    const paper = (id: string, length: number) => ({
      id,
      name: id,
      equipment: 'paper-strip',
      values: { length },
    })
    const world = nook({
      materials: [
        { id: 'edge', name: 'Card', equipment: 'paper-card', values: { length: 5 } },
        paper('red', 1.5),
        paper('blue', 2.375),
        { id: 'ruler', name: 'Ruler', equipment: 'ruler' },
      ],
    })
    lay(world, 'red', 'edge')
    lay(world, 'blue', 'edge')
    world.perform('pick-up:ruler')
    expect(world.perform('measure:edge').message).toContain('The strips on it cover 3 7/8 in.')
    expect(world.perform('measure:blue').readings).toMatchObject([{ property: 'length', value: 2.375 }])
    expect([0.5, 3, 0, 1.3].map(inches)).toEqual(['1/2 in', '3 in', '0 in', '1.3 in'])
  })
})

describe('steps', () => {
  it('let a learner arrange a row freely until they press Check', () => {
    const card = (name: string) => ({ id: name, name, equipment: `picture-${name}`, quantity: 1 })
    const names = ['tree', 'seed', 'sprout']
    const world = nook({
      materials: [{ id: 'row', name: 'Row', equipment: 'row', quantity: 1 }, ...names.map(card)],
    })
    const order: Step = {
      id: 'order',
      instruction: 'Put the story in order.',
      action: 'set',
      target: 'row',
      check: { type: 'equals', property: 'order', value: 'seed-sprout-tree' },
    }
    const stage = { id: 'story', title: 'Story', ordered: true, steps: [order] }
    const { session } = start({ ...WELD, hazards: [], stages: [stage] } as Procedure, world)
    for (const name of names) {
      world.perform(`pick-up:${name}`)
      world.perform('receive:row')
    }
    expect([session.needsCheck, session.feedback?.kind]).toEqual([true, undefined])
    world.set('tree', 'position', 3)
    expect(session.result).toBeUndefined()
    session.check()
    expect(session.result).toMatchObject({ accuracy: 1 })
  })

  it('count a run of a program that gets only part of the way, but not one that cannot start', () => {
    const gem = (at: number) => ({ [`gem-${at}-column`]: 1, [`gem-${at}-row`]: at + 1 })
    const piece = (id: string, quantity = 1, values = {}) => ({
      id,
      name: id,
      equipment: id,
      quantity,
      values,
    })
    const world = nook({
      materials: [
        piece('program-board', 1, { ...gem(1), ...gem(2) }),
        piece('block-forward', 2),
        piece('block-pick-up', 2),
      ],
    })
    const collect: Step = {
      id: 'collect',
      instruction: 'Collect both gems.',
      action: 'switch-on',
      target: 'program-board',
      check: { type: 'equals', property: 'gems', value: 2 },
      feedback: 'One gem is left.',
    }
    const stage = { id: 'run', title: 'Run', ordered: false, steps: [collect] }
    const { session } = start({ ...WELD, hazards: [], stages: [stage] } as Procedure, world)
    const put = (...ids: string[]) => ids.forEach((id) => lay(world, id))
    const lay = (on: World, id: string) => {
      on.perform(`pick-up:${id}`)
      on.perform('receive:program-board')
    }
    expect(world.perform('switch.on:program-board').done).toBe(false)
    expect(session.feedback?.kind).not.toBe('miss')
    put('block-forward', 'block-pick-up')
    world.perform('switch.on:program-board')
    expect(session.feedback).toEqual({ kind: 'miss', text: 'One gem is left.' })
    put('block-forward-2', 'block-pick-up-2')
    world.perform('switch.on:program-board')
    expect(session.result).toMatchObject({ accuracy: 0.5 })
  })

  it('counts a setting only when the learner checks it or goes on', () => {
    const { world, wear, session, of } = booth()
    wear('helmet')
    world.perform('travel:welding-booth')
    world.set('machine', 'amperage', 115)
    expect(session.step?.id).toBe('current')
    expect(session.needsCheck).toBe(true)
    world.set('machine', 'amperage', 100)
    session.check()
    expect(session.feedback).toEqual({ kind: 'miss', text: 'Too little current does not melt the edges.' })
    expect(world.perform('switch.on:machine')).toMatchObject({
      done: false,
      message: 'Too little current does not melt the edges.',
    })
    world.set('machine', 'amperage', 115)
    expect(world.perform('switch.on:machine').done).toBe(false) // the room wants all of the gear
    expect(session.step?.id).toBe('power')
    expect(
      of('performed').map((event) => 'attempt' in event && [event.object, event.score, event.attempt]),
    ).toEqual([
      ['helmet-on', 1, 1],
      ['current', 0, 1],
      ['current', 0, 2],
      ['current', 1, 3],
    ])
  })

  it('takes steps in any order where the stage allows it', () => {
    const { world, session } = booth()
    world.perform('travel:welding-booth')
    world.set('machine', 'amperage', 115)
    world.perform('travel:gear-wall')
    world.perform('wear:helmet')
    expect(session.step?.id).toBe('current')
    session.check()
    expect(session.stage?.id).toBe('weld')
  })

  it('refuses what comes later, says what is first, and takes it off the order', () => {
    const world = nook({ materials: SAMPLE.materials })
    const { session } = start(SAMPLE, world)
    world.perform('pick-up:fourths') // harmless
    expect(world.perform('receive:whole')).toMatchObject({
      done: false,
      message: 'That comes later. First: Look at the whole strip.',
    })
    expect(session.feedback?.kind).toBe('order')
    world.perform('receive:whole')
    world.perform('inspect:whole')
    world.perform('inspect:fourths')
    world.perform('receive:whole')
    for (const id of ['fourths-2', 'fourths-3', 'fourths-4']) {
      world.perform('travel:desk')
      world.perform('travel:work-table')
      world.perform(`pick-up:${id}`)
      world.perform('receive:whole')
    }
    world.perform('pick-up:fourths')
    world.perform('put-back:fourths')
    world.perform('pick-up:whole')
    world.perform('measure:fourths')
    expect(session.result).toMatchObject({ accuracy: 1, order: 0.75 })
  })

  it('does not name the step in an independent lab until the learner asks', () => {
    const world = nook({ materials: SAMPLE.materials })
    const { session } = start(SAMPLE, world, { guidance: 'independent' })
    world.perform('pick-up:fourths')
    expect(world.perform('receive:whole').message).toBe('Something else has to be done before that.')
    session.showSteps()
    expect(session.guidance).toBe('hinted')
  })

  it('records which steps the learner heard', () => {
    const look = (id: string): Step => ({
      id,
      instruction: `Look at the ${id}.`,
      action: 'inspect',
      target: id,
      check: { type: 'done' },
    })
    const stage = { id: 'look', title: 'Look', ordered: true, steps: ['red', 'blue', 'green'].map(look) }
    const heard = (guidance: Guidance, listen: (session: ProcedureSession) => void) => {
      const world = nook({
        materials: stage.steps.map(({ id }) => ({ id, name: id, equipment: 'counter', quantity: 1 })),
      })
      const { session, of } = start({ ...WELD, stages: [stage], hazards: [] }, world, { guidance })
      for (const { target } of stage.steps) {
        if (target === 'blue') listen(session)
        world.perform(`inspect:${target}`)
      }
      return of('performed').map((event) => 'readAloud' in event && event.readAloud)
    }
    expect(heard('guided', () => {})).toEqual([false, false, false])
    expect(heard('guided', (session) => session.markReadAloud(session.step))).toEqual([false, true, false])
    // Without steps to read, the goal is all there is to hear.
    expect(heard('independent', (session) => session.markReadAloud())).toEqual([false, true, true])
    expect(heard('guided', (session) => session.markReadAloud())).toEqual([false, false, false])
  })

  it('does not count what was true from the start as the work of the learner', () => {
    const steps: Procedure['stages'][number]['steps'] = [
      { id: 'off', instruction: 'Off.', action: 'switch-off', target: 'machine', check: { type: 'done' } },
      { id: 'on', instruction: 'Look.', action: 'inspect', target: 'machine', check: { type: 'done' } },
    ]
    const world = workshop({ bay: 'welding-booth', materials: WELD.materials })
    const { session, of } = start(
      { ...WELD, stages: [{ id: 'a', title: 'A', ordered: true, steps }] },
      world,
    )
    expect(session.step?.id).toBe('on')
    expect(of('performed')).toEqual([])
    world.perform('inspect:machine')
    expect(session.result?.passed).toBe(true)
  })

  it('counts another setting of the same thing as no miss', () => {
    const materials = [{ id: 'gun', name: 'Welding gun', equipment: 'welding-gun' }]
    const world = workshop({ materials })
    const step: Step = {
      id: 'speed',
      instruction: 'Set the travel speed to 12 inches a minute.',
      action: 'set',
      target: 'gun',
      check: { type: 'equals', property: 'travel-speed', value: 12 },
    }
    const { session } = start(
      { ...WELD, materials, hazards: [], stages: [{ id: 'a', title: 'A', ordered: true, steps: [step] }] },
      world,
    )
    world.set('gun', 'travel-angle', 10)
    expect(session.feedback).toBeUndefined()
    world.set('gun', 'travel-speed', 12)
    session.check()
    expect(session.result).toMatchObject({ accuracy: 1, missed: [] })
  })

  it('counts the wrong tool as a miss', () => {
    const steps: Procedure['stages'][number]['steps'] = [
      {
        id: 'mark',
        instruction: 'Mark it.',
        action: 'mark',
        target: 'note',
        with: 'yellow',
        check: { type: 'done' },
      },
    ]
    const materials = [
      { id: 'note', name: 'Note', equipment: 'card' },
      { id: 'yellow', name: 'Highlighter', equipment: 'highlighter' },
      { id: 'pen', name: 'Pencil', equipment: 'pencil' },
    ]
    const world = nook({ materials })
    const procedure = {
      ...WELD,
      materials,
      hazards: [],
      stages: [{ id: 'a', title: 'A', ordered: true, steps }],
    }
    const { session } = start(procedure, world)
    world.perform('pick-up:pen')
    world.perform('mark:note')
    expect(session.feedback).toEqual({ kind: 'miss', text: 'Not yet. Mark it.' })
    world.perform('pick-up:yellow')
    world.perform('mark:note')
    expect(session.result).toMatchObject({ accuracy: 0.5, missed: [{ misses: 1 }] })
  })

  it('counts a mark on the wrong card as a miss, and lets the learner take it off', () => {
    const materials = [
      { id: 'fact', name: 'Fact', equipment: 'card' },
      { id: 'opinion', name: 'Opinion', equipment: 'card' },
      { id: 'yellow', name: 'Highlighter', equipment: 'highlighter' },
    ]
    const world = nook({ materials })
    const steps: Step[] = [
      {
        id: 'mark',
        instruction: 'Highlight the fact.',
        action: 'mark',
        target: 'fact',
        with: 'yellow',
        check: { type: 'done' },
        feedback: 'That is what someone thinks.',
        find: true,
      },
    ]
    const { session } = start(
      { ...WELD, materials, hazards: [], stages: [{ id: 'a', title: 'A', ordered: true, steps }] },
      world,
    )
    world.perform('pick-up:yellow')
    // The room does not give the card away.
    session.showMe()
    expect(world.focus).not.toBe('fact')
    expect(session.feedback).toMatchObject({ kind: 'find' })
    world.perform('mark:opinion')
    expect(session.feedback).toEqual({ kind: 'miss', text: 'That is what someone thinks.' })
    expect(world.value('opinion', 'marked')).toBe(true)
    const off = world.perform('mark:opinion')
    expect(off.message).toContain('You took the mark off the card “Opinion”.')
    expect(world.value('opinion', 'marked')).toBe(false)
    expect(session.feedback).toBeUndefined()
    world.perform('mark:fact')
    expect(session.result).toMatchObject({ accuracy: 0.5, missed: [{ misses: 1 }] })
  })

  it('does not give away the tool that the learner has to choose', () => {
    const materials = [
      { id: 'battery', name: 'Car battery', equipment: 'car-battery' },
      { id: 'brush', name: 'Wire brush', equipment: 'wire-brush' },
      { id: 'charger', name: 'Battery charger', equipment: 'battery-charger' },
    ]
    const show = (instruction: string, others: typeof materials = []) => {
      const world = workshop({ bay: 'automotive-bay', materials: [...materials, ...others] })
      const mend: Step = {
        id: 'mend',
        instruction,
        action: 'use',
        target: 'battery',
        with: 'brush',
        check: { type: 'done' },
        find: true,
      }
      const stages = [{ id: 'a', title: 'A', ordered: true, steps: [mend] }]
      const all = [...materials, ...others]
      const { session } = start({ ...WELD, materials: all, hazards: [], stages }, world)
      const first = world.focus
      session.showMe()
      return { first, focus: world.focus, text: session.feedback?.text }
    }
    expect(show('Choose the tool that mends the battery.')).toEqual({
      first: null,
      focus: 'battery',
      text: 'Finding the right tool is your task. You need it for the car battery.',
    })
    // A tool that the step names is no secret.
    expect(show('Take the wire brush. Find out what to use it on.').focus).toBe('brush')
    // With two of a kind, the right one stays a secret.
    const second = { id: 'old', name: 'Old battery', equipment: 'car-battery' }
    expect(show('Choose the tool that mends the battery.', [second]).focus).toBe('brush')
  })

  describe('with two cards to mark', () => {
    const materials = [
      { id: 'fact', name: 'Fact', equipment: 'card' },
      { id: 'opinion', name: 'Opinion', equipment: 'card' },
      { id: 'other', name: 'Other', equipment: 'card' },
      { id: 'yellow', name: 'Highlighter', equipment: 'highlighter' },
      { id: 'pen', name: 'Pencil', equipment: 'pencil' },
    ]
    const mark = (target: string, tool: string): Step => ({
      id: target,
      instruction: `Mark the ${target}.`,
      action: 'mark',
      target,
      with: tool,
      check: { type: 'done' },
      feedback: `Not the ${target}.`,
      find: true,
    })
    const play = (ordered: boolean, ...steps: Step[]) => {
      const world = nook({ materials })
      const { session } = start(
        { ...WELD, materials, hazards: [], stages: [{ id: 'a', title: 'A', ordered, steps }] },
        world,
      )
      return { world, session }
    }

    it('gives the feedback of the step that the card belongs to', () => {
      const { world, session } = play(false, mark('fact', 'yellow'), mark('opinion', 'pen'))
      world.perform('pick-up:yellow')
      world.perform('mark:opinion')
      expect(session.feedback).toEqual({ kind: 'miss', text: 'Not the opinion.' })
    })

    it('does not tell that a card belongs to a later step', () => {
      const { world, session } = play(true, mark('fact', 'yellow'), mark('opinion', 'yellow'))
      world.perform('pick-up:yellow')
      expect(world.perform('mark:opinion').done).toBe(false)
      expect(session.feedback).toEqual({ kind: 'miss', text: 'Not the fact.' })
    })

    it('refuses every card alike before it is time to look for one', () => {
      const look: Step = {
        id: 'look',
        instruction: 'Look at the pencil.',
        action: 'inspect',
        target: 'pen',
        check: { type: 'done' },
      }
      const { world } = play(true, look, mark('fact', 'yellow'))
      world.perform('pick-up:yellow')
      const [right, wrong] = ['fact', 'other'].map((id) => world.perform(`mark:${id}`))
      expect([right!.done, wrong!.done]).toEqual([false, false])
      expect(right!.message).toBe(wrong!.message)
    })

    it('counts a mark from before the start', () => {
      const world = nook({ materials })
      world.perform('pick-up:yellow')
      world.perform('mark:fact')
      const { session } = start(
        {
          ...WELD,
          materials,
          hazards: [],
          stages: [{ id: 'a', title: 'A', ordered: true, steps: [mark('fact', 'yellow')] }],
        },
        world,
      )
      expect(session.result).toBeTruthy()
    })
  })

  describe('with charts on which only the right cards may lie', () => {
    const materials: Procedure['materials'] = [
      ...['dog', 'oak', 'spoon'].map((id) => ({ id, name: `Card ${id}`, equipment: 'card' })),
      { id: 'animals', name: 'Animals', equipment: 'chart', only: true },
      { id: 'plants', name: 'Plants', equipment: 'chart', only: true },
    ]
    const steps = [
      ['dog', 'animals'],
      ['oak', 'plants'],
    ].map(([target, to]) => ({
      id: `${target}-on`,
      instruction: `Put the ${target} on its chart.`,
      action: 'place' as const,
      target: target!,
      to,
      check: { type: 'done' as const },
    }))
    const sorting = (only = true, stages = [{ id: 'a', title: 'A', ordered: false, steps }]) => {
      const set = materials.map((one) => (one.only ? { ...one, only } : one))
      const world = nook({ materials: set })
      const put = (card: string, chart: string) => {
        world.perform(`pick-up:${card}`)
        expect(world.perform(`receive:${chart}`).done).toBe(true)
      }
      return { world, put, ...start({ ...WELD, materials: set, hazards: [], stages }, world) }
    }

    it('speaks about the card in the hand, and not about the first one that is left', () => {
      const told = steps.map((step) => ({ ...step, feedback: `Think about the ${step.target}.` }))
      const { session, put, of } = sorting(false, [{ id: 'a', title: 'A', ordered: false, steps: told }])
      put('oak', 'animals')
      expect(session.feedback).toEqual({ kind: 'miss', text: 'Think about the oak.' })
      expect(of('performed')).toMatchObject([{ object: 'oak-on', score: 0 }])
      // Also once that card was right.
      put('oak', 'plants')
      put('oak', 'animals')
      expect(session.feedback).toEqual({ kind: 'miss', text: 'Think about the oak.' })
    })

    it('says that a card without a place does not belong there, also when one step is left for that chart', () => {
      const told = [...steps, { ...steps[0]!, id: 'cat-on', target: 'oak' }].map((step) => ({
        ...step,
        feedback: `Think about the ${step.id}.`,
      }))
      const { session, put } = sorting(false, [{ id: 'a', title: 'A', ordered: false, steps: told }])
      put('dog', 'animals')
      put('spoon', 'animals')
      expect(session.feedback?.text).toBe('The card spoon does not belong on the animals.')
      // One thing belongs on this chart, so the words can be about the chart.
      put('spoon', 'plants')
      expect(session.feedback?.text).toBe('Think about the oak-on.')
    })

    it.each([true, false])(
      'counts a wrong card for the open step, not for an old one (ordered: %s)',
      (ordered) => {
        const told = steps.map((step) => ({ ...step, feedback: `Think about the ${step.target}.` }))
        const sort = (id: string, some: typeof told) => ({ id, title: id, ordered, steps: some })
        const { put, session, of } = sorting(
          false,
          ordered ? [sort('a', told)] : [sort('a', [told[0]!]), sort('b', [told[1]!])],
        )
        put('dog', 'animals')
        put('dog', 'plants')
        expect(session.feedback?.text).toBe('Think about the oak.')
        expect(of('performed').at(-1)).toMatchObject({ object: 'oak-on', score: 0 })
      },
    )

    it('says so when a wrong card comes to a chart whose steps are done, and counts it', () => {
      const { session, put, of } = sorting()
      put('dog', 'animals')
      put('spoon', 'animals')
      expect(session.feedback).toEqual({
        kind: 'miss',
        text: 'The card spoon does not belong on the animals.',
      })
      put('oak', 'plants')
      expect(session.result).toBeUndefined()
      expect(session.step?.instruction).toContain('Something on the animals does not belong there.')
      expect(session.progress).toEqual({ done: 2, of: 2 })
      expect(of('completed')).toHaveLength(0)
    })

    it('ends once the wrong card is off, and does not point at it', () => {
      const { world, session, put, of } = sorting()
      put('dog', 'animals')
      put('spoon', 'animals')
      put('oak', 'plants')
      session.showMe()
      expect(world.focus).not.toBe('spoon')
      expect(session.feedback?.kind).toBe('find')
      world.perform('pick-up:spoon')
      expect(session.result).toMatchObject({
        accuracy: 0.75,
        missed: [],
        misplaced: ['The card spoon does not belong on the animals.'],
      })
      expect(of('completed')).toHaveLength(1)
    })

    it('opens the step again when its card was moved away', () => {
      const { session, put, of } = sorting()
      put('dog', 'animals')
      put('dog', 'plants')
      expect(session.feedback?.kind).toBe('miss')
      put('oak', 'plants')
      expect(session.result).toBeUndefined()
      expect(session.step?.id).toBe('dog-on')
      put('dog', 'animals')
      expect(session.result).toBeDefined()
      expect(of('performed').filter((event) => 'score' in event && event.score === 1)).toHaveLength(2)
    })

    it('never counts a try of a step that was right before as the first one', () => {
      const { put, of } = sorting()
      put('dog', 'animals')
      put('spoon', 'animals')
      expect(of('performed')).toMatchObject([
        { object: 'dog-on', score: 1, attempt: 1 },
        { object: 'dog-on', score: 0, attempt: 2 },
      ])
    })

    it('lets cards go back in any order, also in a stage with one', () => {
      const last = { ...steps[0]!, id: 'spoon-on', target: 'spoon', to: 'plants' }
      const { session, put } = sorting(true, [
        { id: 'a', title: 'A', ordered: true, steps: [...steps, last] },
      ])
      put('dog', 'animals')
      put('oak', 'plants')
      put('dog', 'plants')
      put('oak', 'animals')
      put('spoon', 'plants')
      expect(session.step?.id).toBe('dog-on')
      put('oak', 'plants')
      put('dog', 'animals')
      expect(session.result).toMatchObject({ order: 1 })
    })

    it('looks at the number of pieces again, unless a later step moves them on', () => {
      const set: Procedure['materials'] = [
        { id: 'dots', name: 'Counters', equipment: 'counter', quantity: 2 },
        { id: 'tray', name: 'Tray', equipment: 'tray', only: true },
        { id: 'plate', name: 'Plate', equipment: 'tray', only: true },
        { id: 'card', name: 'Card', equipment: 'card' },
      ]
      const both = { type: 'equals' as const, property: 'placed', value: 2 }
      const onTray = { ...steps[0]!, id: 'both', target: 'dots', to: 'tray', check: both }
      const play = (...more: Step[]) => {
        const world = nook({ materials: set })
        const stages = [{ id: 'a', title: 'A', ordered: true, steps: [onTray, ...more] }]
        const { session } = start({ ...WELD, materials: set, hazards: [], stages }, world)
        const put = (id: string, to: string) => {
          expect(world.perform(`pick-up:${id}`).done, id).toBe(true)
          expect(world.perform(`receive:${to}`).done, to).toBe(true)
        }
        put('dots', 'tray')
        put('dots-2', 'tray')
        return { world, session, put }
      }
      const look = { ...steps[0]!, id: 'look', action: 'inspect' as const, target: 'card', to: undefined }
      const short = play(look)
      short.world.perform('pick-up:dots')
      short.world.perform('put-back:dots')
      short.world.perform('inspect:card')
      expect(short.session.step?.id).toBe('both')
      short.put('dots', 'tray')
      expect(short.session.result).toBeDefined()

      const moved = play({ ...onTray, id: 'on', to: 'plate' })
      moved.put('dots', 'plate')
      moved.put('dots-2', 'plate')
      expect(moved.session.result?.accuracy).toBe(1)
    })

    it.each([
      { type: 'equals' as const, property: 'placed', value: 1 },
      { type: 'range' as const, property: 'placed', min: 1, max: 1 },
    ])('says that there is too much when one piece too many lies there ($type)', (check) => {
      const set: Procedure['materials'] = [
        { id: 'dots', name: 'Counters', equipment: 'counter', quantity: 3 },
        { id: 'cat', name: 'Cat', equipment: 'card' },
        { id: 'tray', name: 'Tray', equipment: 'tray', only: true },
        { id: 'chart', name: 'Chart', equipment: 'chart', only: true },
        { id: 'card', name: 'Card', equipment: 'card' },
      ]
      const world = nook({ materials: set })
      const one = { ...steps[0]!, id: 'one', target: 'dots', to: 'tray', check }
      const look = { ...steps[0]!, id: 'look', action: 'inspect' as const, target: 'card', to: undefined }
      const cat = { ...steps[0]!, id: 'cat-on', target: 'cat', to: 'chart' }
      const stages = [{ id: 'a', title: 'A', ordered: true, steps: [cat, one, look] }]
      const { session } = start({ ...WELD, materials: set, hazards: [], stages }, world)
      const run = (...ids: string[]) => {
        for (const id of ids) expect(world.perform(id).done, id).toBe(true)
        return session.feedback?.text
      }
      run('pick-up:cat', 'receive:chart', 'pick-up:dots', 'receive:tray', 'pick-up:dots-2', 'receive:tray')
      run('pick-up:dots-3', 'receive:tray', 'pick-up:cat', 'put-back:cat')
      expect(run('inspect:card')).toBe('Something that belongs on the chart is gone.')
      const tooMuch = 'There is too much on the tray. Count again.'
      expect(run('pick-up:cat', 'receive:chart')).toBe(tooMuch)
      expect(run('pick-up:dots-3')).toBe(tooMuch)
      expect(session.result).toBeUndefined()
      run('put-back:dots-3', 'pick-up:dots-2')
      expect(session.result).toBeDefined()
    })

    it('leaves other labs as they are', () => {
      const { session, put } = sorting(false)
      put('dog', 'animals')
      put('spoon', 'animals')
      put('oak', 'plants')
      expect(session.result).toBeDefined()
    })

    it('lets a later step move a card on', () => {
      const moved = { ...steps[0]!, id: 'dog-later', to: 'plants' }
      const { session, put } = sorting(true, [
        { id: 'a', title: 'A', ordered: true, steps: [...steps, moved] },
      ])
      put('dog', 'animals')
      put('oak', 'plants')
      put('dog', 'plants')
      expect(session.result?.accuracy).toBe(1)
    })
  })

  describe('with steps whose result has to stay', () => {
    const equals = (property: string, value: number | boolean) => ({
      type: 'equals' as const,
      property,
      value,
    })
    const step = (id: string, action: Step['action'], target: string, more: Partial<Step> = {}): Step => ({
      id,
      instruction: 'Do it.',
      action,
      target,
      check: { type: 'done' },
      stays: true,
      ...more,
    })
    const LAST = step('look', 'inspect', 'end', { stays: undefined })
    const play = (materials: Procedure['materials'], steps: Step[]) => {
      const set = [...materials, { id: 'end', name: 'End card', equipment: 'card' }]
      const world = nook({ materials: set })
      const stages = [
        { id: 'a', title: 'A', ordered: false, steps },
        { id: 'z', title: 'Z', ordered: true, steps: [LAST] },
      ]
      const { session, of } = start({ ...WELD, materials: set, hazards: [], stages }, world)
      const run = (...ids: string[]) => {
        for (const id of ids) expect(world.perform(id).done, id).toBe(true)
        return session.feedback?.text
      }
      const move = (id: string, to: string) => run(`pick-up:${id}`, `receive:${to}`)
      return { session, world, run, move, of }
    }

    it('looks at a drawing again at the end without being asked to', () => {
      const materials: Procedure['materials'] = [
        { id: 'bars', name: 'Bar chart', equipment: 'bar-chart', values: { bars: 2, to: 10 } },
        { id: 'tiles', name: 'Tiles', equipment: 'tile-grid' },
        { id: 'line', name: 'Number line', equipment: 'number-line', values: { from: 0, to: 10, step: 1 } },
      ]
      const set = (id: string, target: string, property: string, value: number, stays?: boolean) =>
        step(id, 'set', target, { check: equals(property, value), stays })
      const { session, world, run } = play(materials, [
        set('one', 'bars', 'bar-1', 4),
        set('trial', 'bars', 'bar-2', 6, false),
        set('few', 'tiles', 'rows', 2),
        set('many', 'tiles', 'rows', 5),
        // Worked out from the rows, so the rows of the step before cannot stay.
        set('area', 'tiles', 'area', 12),
        set('at', 'line', 'at', 3),
      ])
      const go = (target: string, property: string, value: number) => {
        world.set(target, property, value)
        session.check()
      }
      go('bars', 'bar-1', 4)
      go('bars', 'bar-2', 6)
      go('tiles', 'rows', 2)
      go('tiles', 'rows', 5)
      world.set('tiles', 'columns', 6)
      go('tiles', 'rows', 2)
      go('line', 'at', 3)
      // The trial and the marker may move on. The first bar may not.
      world.set('bars', 'bar-1', 5)
      world.set('bars', 'bar-2', 1)
      world.set('line', 'at', 9)
      const words = 'Look at “Bar chart” again. The setting “bar 1” is not right any more.'
      expect(run('inspect:end')).toBe(words)
      expect(session.step?.id).toBe('one')
      // Nothing was changed since, so this is no wrong try.
      session.check()
      expect(session.feedback?.text).toBe(words)
      world.set('bars', 'bar-1', 4)
      expect(session.result).toBeUndefined()
      session.check()
      expect(session.result).toMatchObject({ passed: true, accuracy: 1 })
    })

    it('counts no press of Check without a change when two bars are wrong', () => {
      const chart = {
        id: 'bars',
        name: 'Chart “Output”',
        equipment: 'bar-chart',
        values: { bars: 2, to: 10 },
      }
      const bar = (id: string, property: string, value: number) =>
        step(id, 'set', 'bars', { check: equals(property, value), stays: undefined })
      const { session, world, run } = play([chart], [bar('one', 'bar-1', 4), bar('two', 'bar-2', 6)])
      const go = (property: string, value: number) => {
        world.set('bars', property, value)
        session.check()
      }
      go('bar-1', 4)
      go('bar-2', 6)
      world.set('bars', 'bar-1', 0)
      world.set('bars', 'bar-2', 0)
      expect(run('inspect:end')).toBe(
        'Look at Chart “Output” again. The setting “bar 1” is not right any more.',
      )
      go('bar-1', 4)
      session.check()
      expect(session.feedback?.text).toMatch(/“bar 2” is not right any more/)
      go('bar-2', 6)
      expect(session.result).toMatchObject({ passed: true, accuracy: 1 })
    })

    it('takes moving a card in a row that opened again for a new try', () => {
      const cards = ['tree', 'seed', 'sprout']
      const materials = [
        { id: 'row', name: 'Story', equipment: 'row' },
        ...cards.map((name) => ({ id: name, name, equipment: `picture-${name}` })),
      ]
      const check = { type: 'equals' as const, property: 'order', value: 'seed-sprout-tree' }
      const { session, world, run, move } = play(materials, [
        step('order', 'set', 'row', { check, stays: undefined, feedback: 'First the seed.' }),
      ])
      for (const name of ['seed', 'sprout', 'tree']) move(name, 'row')
      session.check()
      world.set('tree', 'position', 1)
      const words = 'Look at “Story” again. Something there is not right any more.'
      expect(run('inspect:end')).toBe(words)
      session.check()
      expect(session.feedback?.text).toBe(words)
      world.set('tree', 'position', 2)
      session.check()
      expect(session.feedback?.text).toBe('First the seed.')
      world.set('tree', 'position', 3)
      session.check()
      expect(session.result).toMatchObject({ passed: true })
    })

    it('does not end while a box has too many or too few', () => {
      const boxes = ['box-1', 'box-2', 'box-3']
      const { session, move, run } = play(
        [
          ...boxes.map((id) => ({ id, name: `Box ${id.at(-1)}`, equipment: 'tray' })),
          { id: 'button', name: 'Button', equipment: 'counter', quantity: 6 },
        ],
        boxes.map((to) => step(`in-${to}`, 'place', 'button', { to, check: equals('placed', 2) })),
      )
      const buttons = ['button', 'button-2', 'button-3', 'button-4', 'button-5', 'button-6']
      buttons.forEach((id, i) => move(id, boxes[Math.floor(i / 2)]!))
      expect(session.step?.id).toBe('look')
      expect(move('button-3', 'box-3')).toBe('There is too much on the box 3. Count again.')
      expect(session.step?.id).toBe('look')
      expect(run('inspect:end')).toBe('Something that belongs on the box 2 is gone.')
      expect(session.result).toBeUndefined()
      expect(session.step?.id).toBe('in-box-2')
      move('button-5', 'box-2')
      expect(session.result).toMatchObject({ accuracy: 1, passed: true })
    })

    it('says nothing while a box is emptied and filled again', () => {
      const { session, move, run } = play(
        [
          { id: 'box', name: 'Box', equipment: 'tray' },
          { id: 'button', name: 'Button', equipment: 'counter', quantity: 3 },
        ],
        [step('in', 'place', 'button', { to: 'box', check: equals('placed', 3) })],
      )
      const buttons = ['button', 'button-2', 'button-3']
      for (const id of buttons) move(id, 'box')
      for (const id of buttons) expect(run(`pick-up:${id}`, `put-back:${id}`)).toBeUndefined()
      for (const id of buttons) expect(move(id, 'box')).toBeUndefined()
      run('inspect:end')
      expect(session.result).toMatchObject({ accuracy: 1 })
    })

    it('tells at once that a strip was one too many', () => {
      const { session, move, run } = play(
        [
          { id: 'cup', name: 'Cup strip', equipment: 'fraction-strip', values: { share: 1 } },
          { id: 'part', name: 'Fourth', equipment: 'fraction-strip', quantity: 3, values: { share: 0.25 } },
        ],
        [
          step('half', 'place', 'part', {
            to: 'cup',
            check: { type: 'range', property: 'covered', min: 0.49, max: 0.51 },
          }),
        ],
      )
      move('part', 'cup')
      move('part-2', 'cup')
      expect(session.step?.id).toBe('look')
      expect(move('part-3', 'cup')).toBe('The cup strip is not right any more. Look at it again.')
      run('inspect:end')
      expect(session.result).toBeUndefined()
      run('pick-up:part-3')
      expect(session.result).toMatchObject({ accuracy: 1 })
    })

    it('looks at cards that say whether they are right, and waits for Check', () => {
      const card = (id: string, number: number) => ({
        id,
        name: `Card with ${number}`,
        equipment: 'number-card',
        values: { number },
      })
      const { session, move, run } = play(
        [card('two', 2), card('one', 1), { id: 'dot', name: 'Counter', equipment: 'counter', quantity: 3 }],
        ['two', 'one'].map((id) => step(id, 'set', id, { check: equals('matches', true) })),
      )
      move('dot', 'two')
      move('dot-2', 'two')
      session.check()
      move('dot-3', 'one')
      session.check()
      expect(session.step?.id).toBe('look')
      expect(move('dot', 'one')).toBe('The card with 1 is not right any more. Look at it again.')
      expect(run('inspect:end')).toBe('The card with 2 is not right any more. Look at it again.')
      expect(session.result).toBeUndefined()
      expect(move('dot', 'two')).toBe('That is right again. Press Check.')
      expect(session.needsCheck).toBe(true)
      session.check()
      session.check()
      expect(session.result).toMatchObject({ accuracy: 1 })
    })
  })

  describe('asked to check settings that can come in any order', () => {
    const play = (
      materials: Procedure['materials'],
      settings: [string, string, number | boolean][],
      world: World,
    ) => {
      const steps = settings.map(([target, property, value]) => ({
        id: `${target}-${property}`,
        instruction: 'Set it.',
        action: 'set' as const,
        target,
        check: { type: 'equals' as const, property, value },
        feedback: `Look at the ${property} of ${target}.`,
      }))
      const stages = [{ id: 'a', title: 'A', ordered: false, steps }]
      const { session } = start({ ...WELD, materials, hazards: [], stages }, world)
      return () => {
        session.check()
        return session.feedback?.text
      }
    }

    it('speaks about the card from which a counter was taken', () => {
      const materials: Procedure['materials'] = [
        { id: 'one', name: 'Card 1', equipment: 'number-card', values: { number: 1 } },
        { id: 'two', name: 'Card 2', equipment: 'number-card', values: { number: 2 } },
        { id: 'dots', name: 'Counter', equipment: 'counter', quantity: 5 },
      ]
      const world = nook({ materials })
      const check = play(
        materials,
        [
          ['one', 'matches', true],
          ['two', 'matches', true],
        ],
        world,
      )
      const put = (id: string, to: string) => {
        world.perform(`pick-up:${id}`)
        expect(world.perform(`receive:${to}`).done).toBe(true)
      }
      for (const id of ['dots', 'dots-2', 'dots-3']) put(id, 'two')
      for (const id of ['dots-4', 'dots-5']) put(id, 'one')
      expect(check()).toBe('Look at the matches of one.')
      for (const id of ['dots', 'dots-2']) {
        world.perform(`pick-up:${id}`)
        world.perform(`put-back:${id}`)
      }
      expect(check()).toBe('Look at the matches of two.')
    })

    it('speaks about the setting that was changed, when one thing has several', () => {
      const materials: Procedure['materials'] = [
        { id: 'strings', name: 'String box', equipment: 'string-box', quantity: 1 },
      ]
      const world = science({ materials })
      const check = play(
        materials,
        [
          ['strings', 'length', 20],
          ['strings', 'pull', 9],
        ],
        world,
      )
      world.set('strings', 'pull', 5)
      expect(check()).toBe('Look at the pull of strings.')
      world.set('strings', 'length', 30)
      expect(check()).toBe('Look at the length of strings.')
    })

    it('offers Check for a setting that was changed before the step in the heading is done', () => {
      const materials: Procedure['materials'] = [
        { id: 'strings', name: 'String box', equipment: 'string-box', quantity: 1 },
      ]
      const world = science({ materials })
      const steps: Step[] = [
        {
          id: 'look',
          instruction: 'Look at it.',
          action: 'inspect',
          target: 'strings',
          check: { type: 'done' },
        },
        {
          id: 'pull',
          instruction: 'Set the pull.',
          action: 'set',
          target: 'strings',
          check: { type: 'equals', property: 'pull', value: 9 },
          feedback: 'Look at the pull.',
        },
      ]
      const stages = [{ id: 'a', title: 'A', ordered: false, steps }]
      const { session } = start({ ...WELD, materials, hazards: [], stages }, world)
      expect(session.needsCheck).toBe(false)
      world.set('strings', 'pull', 5)
      expect(session.needsCheck).toBe(true)
      session.check()
      expect(session.feedback?.text).toBe('Look at the pull.')
      world.set('strings', 'pull', 9)
      session.check()
      expect(session.isDone('pull')).toBe(true)
      expect(session.needsCheck).toBe(false)
      world.perform('inspect:strings')
      expect(session.result).toBeDefined()
    })
  })

  describe('asked where something goes, in a stage without an order', () => {
    const sorting = (
      find: boolean,
      ordered = false,
      says = (target: string, _: string) => `Where does the ${target} go?`,
      names: Record<string, string> = {},
    ) => {
      const materials = [
        ...['trick', 'dentist', 'spare'].map((id) => ({ id, name: id, equipment: 'card' })),
        ...['tricks', 'fine'].map((id) => ({ id, name: names[id] ?? `Chart ${id}`, equipment: 'chart' })),
      ]
      const steps = [
        ['trick', 'tricks'],
        ['dentist', 'fine'],
      ].map(([target, to]) => ({
        id: target!,
        instruction: says(target!, to!),
        action: 'place' as const,
        target: target!,
        to: to!,
        check: { type: 'done' as const },
        find,
      }))
      const world = nook({ materials })
      const stages = [{ id: 'a', title: 'A', ordered, steps }]
      return { world, ...start({ ...WELD, materials, hazards: [], stages }, world) }
    }

    it('points for the card in the hand, and not for the first one that is left', () => {
      const { world, session } = sorting(
        false,
        false,
        (target, to) => `Put the ${target} on the chart ${to}.`,
      )
      world.perform('pick-up:dentist')
      session.showMe()
      expect(world.focus).toBe('fine')
    })

    it('shows what to pick up when the step names it', () => {
      const { world, session } = sorting(false)
      session.showMe()
      expect(world.focus).toBe('trick')
      expect(session.feedback).toBeUndefined()
    })

    it.each([true, false])('does not give the place away when that is the task (find: %s)', (find) => {
      const { world, session } = sorting(find)
      world.perform('pick-up:dentist')
      session.showMe()
      expect(['fine', 'tricks']).not.toContain(world.focus)
      expect(session.feedback).toEqual({
        kind: 'find',
        text: 'It is your task to find out what goes where.',
      })
      world.perform('receive:fine')
      expect(session.isDone('dentist')).toBe(true)
    })

    it.each([
      ['Is this fine? Put the card where it belongs.', false],
      ['Bring it to the right chart, fine or not.', false],
      ['Put it on the chart tricks, or leave it out, which is fine.', false],
      ['What can you do now? Put the card on the chart fine.', true],
    ])('sees in the words whether they lead to the place: %s', (words, isLed) => {
      const { world, session } = sorting(false, false, () => words)
      world.perform('pick-up:dentist')
      session.showMe()
      expect(world.focus === 'fine').toBe(isLed)
    })

    it('knows a place whose name holds a period', () => {
      const words = 'Bring it to the dock “Mr. Ito, 2 hours”.'
      const { world, session } = sorting(false, false, () => words, { fine: 'Dock “Mr. Ito, 2 hours”' })
      world.perform('pick-up:dentist')
      session.showMe()
      expect(world.focus).toBe('fine')
    })

    it('says the same for a card that belongs nowhere', () => {
      const { world, session } = sorting(true)
      world.perform('pick-up:spare')
      session.showMe()
      expect(session.feedback?.text).toBe('It is your task to find out what goes where.')
    })

    it('points at the place when the step names it, or when the stage has an order', () => {
      const named = sorting(true, false, (_, to) => `Find the one for the chart ${to}.`)
      named.world.perform('pick-up:dentist')
      named.session.showMe()
      expect(named.world.focus).toBe('fine')
      const inOrder = sorting(true, true)
      inOrder.world.perform('pick-up:trick')
      inOrder.session.showMe()
      expect(inOrder.world.focus).toBe('tricks')
    })
  })

  it('does not count an early look at what a later step wants found, unless the learner works alone', () => {
    const materials = [
      { id: 'a', name: 'Card A', equipment: 'card' },
      { id: 'b', name: 'Card B', equipment: 'card' },
    ]
    const look = (target: string, find: boolean): Step => ({
      id: target,
      instruction: 'Look.',
      action: 'inspect',
      target,
      check: { type: 'done' },
      find,
    })
    const stages = [{ id: 's', title: 'S', ordered: true, steps: [look('a', false), look('b', true)] }]
    const play = (guidance: 'guided' | 'independent') => {
      const world = nook({ materials })
      const { session } = start({ ...WELD, materials, hazards: [], stages }, world, { guidance })
      world.perform('inspect:b')
      world.perform('inspect:a')
      return { world, session }
    }
    expect(play('independent').session.result).toBeDefined()
    const { world, session } = play('guided')
    expect(session.step?.id).toBe('b')
    world.perform('inspect:b')
    expect(session.result).toBeDefined()
  })

  it('points at the tool and the place of a step, but not at what has to be found', () => {
    const materials = [
      { id: 'a', name: 'Card A', equipment: 'card' },
      { id: 'b', name: 'Card B', equipment: 'card' },
      { id: 'sheet', name: 'Sheet', equipment: 'chart' },
    ]
    const steps: Step[] = [
      {
        id: 'sort',
        instruction: 'Put the fact on the sheet.',
        action: 'place',
        target: 'b',
        to: 'sheet',
        check: { type: 'done' },
        find: true,
      },
    ]
    const play = (find: boolean) => {
      const world = nook({ materials })
      const { session } = start(
        {
          ...WELD,
          materials,
          hazards: [],
          stages: [{ id: 'a', title: 'A', ordered: true, steps: [{ ...steps[0]!, find }] }],
        },
        world,
      )
      return { world, session }
    }
    expect(play(false).world.focus).toBe('b')
    const { world, session } = play(true)
    session.showMe()
    expect(world.focus).not.toBe('b')
    const said = session.feedback
    expect(said?.text).toContain('Start at the work table')
    // It says the same with the right one in the hand.
    world.perform('pick-up:b')
    session.showMe()
    expect(world.focus).toBe('sheet')
    world.perform('put-back:b')
    world.perform('pick-up:a')
    session.showMe()
    expect(world.focus).toBe('sheet')
    world.perform('receive:sheet')
    expect(session.feedback?.kind).toBe('miss')
  })

  it('counts a look only when it showed what the step asks for', () => {
    const materials = [
      { id: 'plant', name: 'Plant', equipment: 'plant' },
      { id: 'lamp', name: 'Grow light', equipment: 'machine' },
    ]
    const world = new World({
      stations: [{ id: 'bench', name: 'bench' }],
      things: [
        {
          id: 'plant',
          name: 'plant',
          about: 'A plant.',
          station: 'bench',
          material: 'plant',
          controls: [
            { type: 'number', property: 'height', name: 'height', min: 0, max: 40, step: 1, value: 11 },
          ],
        },
        { id: 'lamp', name: 'lamp', about: 'A lamp.', station: 'bench', material: 'lamp' },
      ],
    })
    const steps: Step[] = [
      {
        id: 'light',
        instruction: 'Look at the lamp.',
        action: 'inspect',
        target: 'lamp',
        check: { type: 'done' },
      },
      {
        id: 'grown',
        instruction: 'Look at the plant once it has grown.',
        action: 'inspect',
        target: 'plant',
        check: { type: 'range', property: 'height', min: 25, max: 30 },
      },
    ]
    const { session } = start(
      { ...WELD, materials, hazards: [], stages: [{ id: 'a', title: 'A', ordered: true, steps }] },
      world,
    )
    world.set('plant', 'height', 28)
    world.perform('inspect:plant') // before its turn
    world.set('plant', 'height', 11)
    world.perform('inspect:lamp')
    expect(session.step?.id).toBe('grown')
    world.set('plant', 'height', 28)
    world.perform('inspect:plant')
    expect(session.result).toBeTruthy()
  })
})

describe('real work, which is not always straight', () => {
  const step = (id: string, action: Step['action'], target: string, more = {}): Step => ({
    id,
    instruction: `Do ${id}.`,
    action,
    target,
    check: { type: 'done' },
    ...more,
  })
  const range = (property: string, min: number, max: number) => ({
    check: { type: 'range', property, min, max },
  })
  const kit = (...equipment: string[]) => equipment.map((id) => ({ id, name: id, equipment: id }))
  const run = (
    bay: string,
    materials: Lab['materials'],
    steps: Step[],
    { ordered = true, hazards = [] as Procedure['hazards'] } = {},
  ) => {
    const world = science({ bay, materials })
    const procedure = { goal: 'G', materials, hazards, stages: [{ id: 's', title: 'S', ordered, steps }] }
    return { world, ...start(procedure, world) }
  }
  const CIRCUIT = kit('power-supply', 'circuit-board', 'bulb', 'resistor-100', 'voltmeter', 'ammeter')

  it('lets the learner do a finished step again, also when it comes back later', () => {
    const { world, session } = run('circuit-bench', CIRCUIT, [
      step('bulb-in', 'connect', 'bulb', { to: 'circuit-board' }),
      step('on', 'switch-on', 'power-supply'),
      step('read', 'measure', 'circuit-board', { with: 'ammeter', ...range('current', 30, 50) }),
      step('off', 'switch-off', 'power-supply'),
      step('add', 'connect', 'resistor-100', { to: 'circuit-board' }),
      step('on-again', 'switch-on', 'power-supply'),
    ])
    world.perform('pick-up:bulb')
    world.perform('receive:circuit-board')
    world.perform('switch.on:power-supply')
    world.perform('switch.on:power-supply') // off, in the middle of the work
    expect(world.perform('switch.on:power-supply').done).toBe(true)
    world.perform('pick-up:ammeter')
    world.perform('measure:circuit-board')
    expect(session.step?.id).toBe('off')
    world.perform('measure:circuit-board') // once more, to be sure
    world.perform('switch.on:power-supply')
    world.perform('pick-up:resistor-100')
    world.perform('receive:circuit-board')
    world.perform('switch.on:power-supply')
    expect(session.result).toMatchObject({ accuracy: 1, order: 1, safety: 1 })
  })

  it('takes measuring after a setting as going on', () => {
    const { world, session } = run('circuit-bench', CIRCUIT, [
      step('volts', 'set', 'power-supply', range('voltage', 9, 9)),
      step('look', 'inspect', 'bulb'),
    ])
    world.set('power-supply', 'voltage', 7.5)
    world.perform('inspect:bulb') // looking is free, so this is no mistake
    expect(session.step?.id).toBe('volts')
    world.set('power-supply', 'voltage', 9)
    world.perform('inspect:bulb')
    expect(session.result).toMatchObject({ accuracy: 1 })
  })

  it('counts getting closer as progress, and going past as a miss', () => {
    const { world, session } = run('chemistry-bench', kit('beaker', 'water'), [
      step('fill', 'use', 'beaker', { with: 'water', ...range('volume', 140, 160) }),
    ])
    world.perform('pick-up:water')
    let tries = 0
    while (!session.result && tries++ < 10) world.perform('use:beaker')
    expect(tries).toBeGreaterThan(1)
    expect(session.result).toMatchObject({ accuracy: 1, missed: [] })

    const covering = nook({
      materials: [
        { id: 'whole', name: 'Whole', equipment: 'fraction-strip' },
        { id: 'part', name: 'Part', equipment: 'fraction-strip', quantity: 3, values: { share: 0.25 } },
      ],
    })
    const half = [step('half', 'place', 'part', { to: 'whole', ...range('covered', 0.6, 0.7) })]
    const lab = start(
      { ...SAMPLE, stages: [{ id: 's', title: 'S', ordered: true, steps: half }] },
      covering,
    )
    for (const [i, id] of ['part', 'part-2', 'part-3'].entries()) {
      covering.perform(`pick-up:${id}`)
      covering.perform('receive:whole')
      expect(lab.session.feedback?.kind).toBe(i < 2 ? undefined : 'miss')
    }
  })

  it('tells apart which of two strips is measured with the other', () => {
    const strip = (id: string, share: number) => ({
      id,
      name: id,
      equipment: 'fraction-strip',
      values: { share },
    })
    const play = (steps: Step[], hazards: Procedure['hazards'] = []) => {
      const world = nook({
        materials: [strip('thirds', 2 / 3), strip('half', 1 / 2), strip('sixth', 1 / 6)],
      })
      const stages = [{ id: 's', title: 'S', ordered: true, steps }]
      const { session } = start({ ...SAMPLE, materials: [], hazards, stages }, world)
      world.perform('pick-up:thirds')
      world.perform('measure:half')
      return { world, session }
    }
    const gap = (more = {}) => step('gap', 'measure', 'thirds', { with: 'half', ...more })
    expect(play([gap()]).session.feedback?.text).toBe(
      'Now do it the other way around. Pick up the half, and compare the thirds with it.',
    )
    // It would give away what the learner has to find.
    expect(play([gap({ find: true })]).session.feedback?.text ?? '').not.toContain('half')

    // The other way around is a later step here, so it was done early.
    const { world, session } = play(
      [
        gap(),
        step('back', 'measure', 'half', { with: 'thirds' }),
        step('lay', 'place', 'sixth', { to: 'half' }),
      ],
      [{ ...WELD.hazards[0]!, rule: { type: 'require-before', step: 'back', before: 'lay' } }],
    )
    world.perform('put-back:thirds')
    world.perform('pick-up:sixth')
    world.perform('receive:half')
    expect(session.alarm).toBeUndefined()
  })

  it('ticks the step that a result belongs to, in any order', () => {
    const at = (id: string, volts: number) =>
      step(id, 'measure', 'circuit-board', {
        with: 'voltmeter',
        ...range('voltage', volts - 0.2, volts + 0.2),
      })
    const steps = [at('six', 6), at('nine', 9)]
    const { world, session, of } = run('circuit-bench', CIRCUIT, steps, { ordered: false })
    world.perform('pick-up:bulb')
    world.perform('receive:circuit-board')
    world.perform('switch.on:power-supply')
    world.perform('pick-up:voltmeter')
    world.set('power-supply', 'voltage', 9)
    world.perform('measure:circuit-board')
    expect(of('performed')).toEqual([expect.objectContaining({ object: 'nine', score: 1 })])
    world.set('power-supply', 'voltage', 6)
    world.perform('measure:circuit-board')
    expect(session.result).toMatchObject({ accuracy: 1, missed: [] })
  })

  it('says so when the wrong thing is put in the right place', () => {
    const strips = kit('paper-card', 'paper-strip').concat({
      id: 'other',
      name: 'Other',
      equipment: 'paper-strip',
    })
    const world = nook({ materials: strips })
    const steps = [step('fit', 'place', 'paper-strip', { to: 'paper-card', feedback: 'Which one fits?' })]
    const { session } = start(
      { ...SAMPLE, materials: strips, stages: [{ id: 's', title: 'S', ordered: true, steps }] },
      world,
    )
    world.perform('pick-up:other')
    world.perform('receive:paper-card')
    expect(session.feedback).toEqual({ kind: 'miss', text: 'Which one fits?' })
  })

  it('does not punish turning down a machine that starts too high', () => {
    const procedure: Procedure = {
      ...WELD,
      stages: [
        {
          id: 's',
          title: 'S',
          ordered: true,
          steps: [
            step('low', 'set', 'machine', range('amperage', 40, 60)),
            step('look', 'inspect', 'plates'),
          ],
        },
      ],
      hazards: [
        { ...WELD.hazards[1], rule: { type: 'limit', target: 'machine', property: 'amperage', max: 80 } },
      ],
    }
    const world = workshop({ bay: 'welding-booth', materials: WELD.materials })
    const { session, of } = start(procedure, world)
    world.perform('inspect:machine')
    expect(world.perform('lower.amperage:machine').done).toBe(true) // 85
    expect(world.perform('raise.amperage:machine').unsafe).toBe(true)
    session.goOn()
    world.set('machine', 'amperage', 50)
    expect(world.set('machine', 'amperage', 100).unsafe).toBe(true)
    session.goOn()
    world.perform('inspect:plates')
    expect(of('endangered')).toHaveLength(2)
    expect(session.result).toMatchObject({ accuracy: 1, safety: 0.5 })
  })

  it('looks at a setting again before what depends on it, and accepts a test that was done early', () => {
    const before = (first: string, then: string) => [
      { ...WELD.hazards[0], id: 'h', rule: { type: 'require-before' as const, step: first, before: then } },
    ]
    const setting = run(
      'circuit-bench',
      CIRCUIT,
      [
        step('volts', 'set', 'power-supply', range('voltage', 3, 6)),
        step('on', 'switch-on', 'power-supply'),
      ],
      { hazards: before('volts', 'on') },
    )
    setting.world.set('power-supply', 'voltage', 4.5)
    setting.session.check()
    setting.world.set('power-supply', 'voltage', 9)
    expect(setting.world.perform('switch.on:power-supply').unsafe).toBe(true)

    const early = run(
      'circuit-bench',
      CIRCUIT,
      [
        step('first', 'inspect', 'bulb'),
        step('test', 'inspect', 'circuit-board'),
        step('on', 'switch-on', 'power-supply'),
      ],
      { hazards: before('test', 'on') },
    )
    early.world.perform('inspect:circuit-board')
    expect(early.world.perform('switch.on:power-supply').message).toBe('That comes later. First: Do first.')
    expect(early.session.alarm).toBeUndefined()
  })

  it('asks for the state that a step needs, and says what is missing', () => {
    const { session, world } = run('circuit-bench', CIRCUIT, [
      step('look', 'inspect', 'circuit-board', {
        feedback: 'Look again.',
        given: [
          {
            target: 'power-supply',
            check: { type: 'equals', property: 'on', value: true },
            feedback: 'The power is off, so this shows nothing.',
          },
        ],
      }),
    ])
    world.perform('inspect:circuit-board')
    expect(session.feedback).toEqual({ kind: 'miss', text: 'The power is off, so this shows nothing.' })
    world.perform('switch.on:power-supply')
    expect(session.result).toBeUndefined()
    world.perform('inspect:circuit-board')
    expect(session.result).toBeDefined()
  })

  it('can ask for a loaded cart, which takes as long as an empty one', () => {
    const things = ['ramp', 'cart', 'weight', 'stopwatch'].map((id) => ({ id, name: id, equipment: id }))
    const { session, world } = run('demonstration-table', things, [
      step('time', 'measure', 'ramp', {
        with: 'stopwatch',
        given: [
          {
            target: 'ramp',
            check: { type: 'range', property: 'load', min: 1, max: 1 },
            feedback: 'The weight is not on the cart.',
          },
        ],
      }),
    ])
    const act = (...ids: string[]) => {
      for (const id of ids) expect(world.perform(id), id).toMatchObject({ done: true })
    }
    act('pick-up:cart', 'receive:ramp', 'pick-up:weight', 'receive:cart')
    expect(world.value('ramp', 'load')).toBe(1)
    act('pick-up:weight')
    expect(world.value('ramp', 'load')).toBe(0)
    act('put-back:weight', 'pick-up:stopwatch', 'measure:ramp')
    expect(session.feedback).toEqual({ kind: 'miss', text: 'The weight is not on the cart.' })
    act('pick-up:weight', 'receive:cart', 'pick-up:cart')
    expect([world.value('ramp', 'load'), world.value('cart', 'load')]).toEqual([0, 1])
    act('receive:ramp', 'pick-up:stopwatch', 'measure:ramp')
    expect(world.value('ramp', 'load')).toBe(1)
    expect(session.result).toBeDefined()
  })

  it('keeps the feedback of a setting to itself when the learner jumps ahead', () => {
    const { session, world } = run('circuit-bench', CIRCUIT, [
      step('volts', 'set', 'power-supply', {
        check: { type: 'equals', property: 'voltage', value: 9 },
        feedback: 'It has to be 9 volts.',
      }),
      step('look', 'inspect', 'bulb'),
      step('on', 'switch-on', 'power-supply'),
    ])
    expect(world.perform('switch.on:power-supply').message).toBe('That comes later. First: Do volts.')
    expect(session.feedback?.kind).toBe('order')
  })

  it('follows no room once the learner has left', () => {
    const { session } = run('circuit-bench', CIRCUIT, [step('look', 'inspect', 'bulb')])
    session.leave()
    const world = science({ materials: CIRCUIT })
    session.attach(world)
    expect(session.ready).toBe(false)
  })
})

describe('safety', () => {
  const ready = () => {
    const lab = booth()
    lab.wear('helmet', 'welding-gloves', 'welding-jacket')
    lab.world.perform('travel:welding-booth')
    lab.world.set('machine', 'amperage', 115)
    lab.session.check()
    return lab
  }

  it('stops a danger before it happens, teaches, and lets the learner go on', () => {
    const { world, session, of } = ready()
    world.perform('take-off:helmet')
    const refused = world.perform('switch.on:machine')
    expect(refused).toMatchObject({
      done: false,
      unsafe: true,
      message: 'Stop. Bare eyes. The arc burns eyes within seconds.',
    })
    expect(world.value('machine', 'on')).toBe(false)
    expect(session.alarm?.id).toBe('bare-eyes')
    expect(of('endangered')).toEqual([expect.objectContaining({ object: 'bare-eyes' })])
    expect(world.perform('inspect:machine').message).toBe('Read why the work stopped first.')
    session.goOn()
    world.perform('travel:gear-wall')
    world.perform('wear:helmet')
    world.perform('travel:welding-booth')
    expect(world.perform('switch.on:machine').done).toBe(true)
    expect(session.step?.id).toBe('join')
  })

  it('notices a setting above its limit and an action that is never safe', () => {
    const { world, session, of } = ready()
    expect(world.set('machine', 'amperage', 180).done).toBe(false)
    expect(world.value('machine', 'amperage')).toBe(115)
    session.goOn()
    expect(world.perform('pick-up:plates').unsafe).toBe(true)
    session.goOn()
    expect(of('endangered')).toHaveLength(2)
    world.perform('switch.on:machine')
    world.perform('pick-up:gun')
    world.perform('use:plates')
    // A danger and a caution leave a quarter. Time has no part in the score.
    expect(session.result).toMatchObject({ accuracy: 1, order: 1, safety: 0.25 })
    expect(session.result?.score).toBeCloseTo((0.4 + 0.2 + 0.25 * 0.2) / 0.8)
    expect(session.result?.hazards.map(({ id }) => id)).toEqual(['too-hot', 'touch'])
  })

  it('also counts the rules of the room, but not what is only impossible', () => {
    const { world, wear, session } = booth()
    wear('helmet')
    world.perform('travel:welding-booth')
    expect(world.perform('pick-up:gun').unsafe).toBe(true) // no gloves
    expect(session.feedback?.kind).toBe('stop')
    expect(session.alarm).toBeUndefined()
  })
})

describe('the clock', () => {
  it('leaves out breaks and reading about safety, and records work that was left', () => {
    let time = 0
    const { world, session, of } = booth({ now: () => time })
    time = 10_000
    world.perform('travel:welding-booth')
    world.set('machine', 'amperage', 180) // stops
    time = 60_000
    session.goOn()
    time = 65_000
    session.pause()
    time = 90_000
    session.resume()
    time = 91_000
    session.leave()
    expect(of('left')).toEqual([expect.objectContaining({ seconds: 16 })])
    session.leave()
    expect(of('left')).toHaveLength(1)
    expect(world.set('machine', 'amperage', 180).done).toBe(true) // the room is free again
  })
})

describe('a later part of an ordered lab', () => {
  const graph = (id: string, name: string) => ({
    id,
    name,
    equipment: 'graph-board',
    values: { lines: 1, 'start-start': 1 },
  })
  const ask = (target: string, property: string, value: number): Step => ({
    id: `${target}-${property}`,
    instruction: `Set the ${property} of ${target}.`,
    action: 'set',
    target,
    check: { type: 'equals', property, value },
    feedback: `Look at ${target}, ${property}.`,
  })
  const lab: Procedure = {
    goal: 'Draw a power and a wave.',
    materials: [graph('power', 'power graph'), graph('wave', 'wave graph')],
    hazards: [],
    stages: [
      { id: 'one', title: 'Power', ordered: true, steps: [ask('power', 'start', 4)] },
      {
        id: 'two',
        title: 'Wave',
        ordered: true,
        steps: [ask('wave', 'start', 3), ask('wave', 'slope', 2)],
      },
    ],
  }
  const open = (guidance: Guidance) => {
    const world = nook({ materials: lab.materials })
    return { world, ...start(lab, world, { guidance }) }
  }

  it.each(['guided', 'hinted'] as const)(
    'is no miss at the level %s, and sends the learner back',
    (level) => {
      const { world, session } = open(level)
      for (const value of [3, 5]) {
        world.set('wave', 'start', value)
        session.check()
        // The same words for a right and a wrong one, so nobody can try them out.
        expect(session.feedback).toEqual({
          kind: 'order',
          text: 'That comes later. First: Set the start of power.',
        })
      }
      finish(world, session)
      expect(session.result!.accuracy).toBe(1)
    },
  )

  it('fits or not for someone who works alone, and the words are about that part', () => {
    const { world, session } = open('independent')
    world.set('wave', 'start', 3)
    // Pressing again changes nothing.
    for (let i = 0; i < 2; i++) {
      session.check()
      expect(session.feedback!.text).toBe('That fits. Another part comes first: the power graph.')
    }
    expect(session.progress.done).toBe(0)
    finish(world, session)
    expect(session.result!.accuracy).toBe(1)
  })

  it('is a miss of its own when it is wrong', () => {
    const { world, session } = open('independent')
    world.set('wave', 'start', 5)
    session.check()
    expect(session.feedback).toEqual({ kind: 'miss', text: 'Look at wave, start.' })
    finish(world, session)
    expect(session.result!.missed.map(({ step }) => step.id)).toEqual(['wave-start'])
  })

  it('does not hide a wrong answer to the open step', () => {
    const { world, session } = open('independent')
    world.set('power', 'start', 2)
    world.set('wave', 'start', 3)
    session.check()
    expect(session.feedback!.text).toBe('Look at power, start.')
  })

  it('names the thing once when it is another setting of the same one', () => {
    const { world, session } = open('independent')
    world.set('power', 'start', 4)
    session.check()
    world.set('wave', 'slope', 2)
    session.check()
    expect(session.feedback!.text).toBe('That fits. Another setting of the wave graph comes first.')
  })

  it.each(['guided', 'hinted', 'independent'] as const)(
    'costs nothing when a value of a later step comes first, at the level %s',
    (guidance) => {
      const { materials } = lab
      const steps = [ask('power', 'start', 4), { ...ask('power', 'start', 7), id: 'power-later' }]
      const procedure = { ...lab, materials, stages: [{ id: 'one', title: 'One', ordered: true, steps }] }
      const world = nook({ materials })
      const { session } = start(procedure, world, { guidance })
      world.set('power', 'start', 7)
      session.check()
      expect(session.feedback).toEqual({
        kind: 'order',
        text:
          guidance === 'independent'
            ? 'That fits later on. Another value of the power graph comes first.'
            : 'That comes later. First: Set the start of power.',
      })
      expect(session.progress.done).toBe(0)
      // Pressing again costs nothing either.
      session.check()
      expect(session.feedback!.kind).toBe('order')
      // A value that no step asks for is a miss.
      world.set('power', 'start', 5)
      session.check()
      expect(session.feedback!.kind).toBe('miss')
      for (const value of [4, 7]) {
        world.set('power', 'start', value)
        session.check()
      }
      expect(session.result!.passed).toBe(true)
      expect(session.result!.missed.map(({ step }) => step.id)).toEqual(['power-start'])
    },
  )

  it.each(['guided', 'hinted', 'independent'] as const)(
    'costs nothing when a right card comes before a setting, at the level %s',
    (guidance) => {
      const materials = [
        ...lab.materials,
        { id: 'boat', name: 'Boat', equipment: 'card' },
        { id: 'lake', name: 'Lake', equipment: 'chart' },
      ]
      const put: Step = {
        id: 'put-boat',
        instruction: 'Put the boat on the lake.',
        action: 'place',
        target: 'boat',
        to: 'lake',
        check: { type: 'equals', property: 'placed', value: 1 },
      }
      const steps = [ask('power', 'start', 4), ask('wave', 'start', 3), put]
      const procedure = { ...lab, materials, stages: [{ id: 'one', title: 'One', ordered: true, steps }] }
      const world = nook({ materials })
      const { session } = start(procedure, world, { guidance })
      const putBoat = () => {
        if (world.held !== 'boat') world.perform('pick-up:boat')
        return world.perform('receive:lake')
      }
      expect(putBoat().done).toBe(false)
      expect(session.feedback!.kind).toBe('order')
      // The first setting is right, and nobody has worked on the second one.
      world.set('power', 'start', 4)
      expect(putBoat().done).toBe(false)
      expect(session.feedback!.kind).toBe('order')
      // Going on with a wrong setting is a miss of that setting.
      world.set('wave', 'start', 5)
      expect(putBoat().done).toBe(false)
      expect(session.feedback).toEqual({ kind: 'miss', text: 'Look at wave, start.' })
      world.set('wave', 'start', 3)
      expect(putBoat().done).toBe(true)
      expect(session.result!.missed.map(({ step }) => step.id)).toEqual(['wave-start'])
    },
  )

  it('does not let a learner try one value after the other of a wide later range', () => {
    const { materials } = lab
    const wide: Step = {
      ...ask('power', 'start', 7),
      id: 'power-later',
      check: { type: 'range', property: 'start', min: 5, max: 9 },
    }
    const steps = [ask('power', 'start', 4), wide]
    const procedure = { ...lab, materials, stages: [{ id: 'one', title: 'One', ordered: true, steps }] }
    const world = nook({ materials })
    const { session } = start(procedure, world)
    const kinds = [9, 8].map((value) => {
      world.set('power', 'start', value)
      session.check()
      return session.feedback!.kind
    })
    expect(kinds).toEqual(['order', 'miss'])
  })

  it('remembers a wrong setting while another one is put right', () => {
    const materials = [
      ...lab.materials,
      { id: 'boat', name: 'Boat', equipment: 'card' },
      { id: 'lake', name: 'Lake', equipment: 'chart' },
    ]
    const put: Step = {
      id: 'put-boat',
      instruction: 'Put the boat on the lake.',
      action: 'place',
      target: 'boat',
      to: 'lake',
      check: { type: 'equals', property: 'placed', value: 1 },
    }
    const steps = [ask('power', 'start', 4), ask('wave', 'start', 3), put]
    const procedure = { ...lab, materials, stages: [{ id: 'one', title: 'One', ordered: true, steps }] }
    const world = nook({ materials })
    const { session } = start(procedure, world, { guidance: 'independent' })
    world.set('wave', 'start', 5)
    world.set('power', 'start', 4)
    world.perform('pick-up:boat')
    world.perform('receive:lake')
    expect(session.feedback).toEqual({ kind: 'miss', text: 'Look at wave, start.' })
  })

  it('looks at what a step reads, not at the control that was moved', () => {
    const triangle = { points: 3, join: 2, 'start-x1': 0, 'start-y1': 0, 'start-x2': 6, 'start-y2': 0 }
    const board = (id: string) => ({
      ...graph(id, `${id} board`),
      values: {
        ...triangle,
        'start-x3': 1,
        'start-y3': 6,
        'x-from': 0,
        'x-to': 10,
        'y-from': 0,
        'y-to': 10,
      },
    })
    const materials = [board('first'), board('second')]
    const steps = [ask('first', 'area', 12), ask('second', 'area', 12)]
    const procedure = { ...lab, materials, stages: [{ id: 'one', title: 'One', ordered: true, steps }] }
    const world = nook({ materials })
    const { session } = start(procedure, world, { guidance: 'independent' })
    world.set('second', 'y3', 4)
    session.check()
    expect(session.feedback!.text).toBe('That fits. Another part comes first: the first board.')
    // A wrong try at the open step is a miss again.
    world.set('first', 'y3', 5)
    session.check()
    expect(session.feedback).toEqual({ kind: 'miss', text: 'Look at first, area.' })
    world.set('first', 'y3', 4)
    session.check()
    session.check()
    expect(session.result!.missed.map(({ step }) => step.id)).toEqual(['first-area'])
  })

  it('does not take a look at a later part for work on it', () => {
    const { world, session } = open('independent')
    world.perform('inspect:wave')
    session.check()
    expect(session.feedback).toEqual({
      kind: 'order',
      text: 'There is nothing new to check yet. Work on the power graph next.',
    })
    finish(world, session)
    expect(session.result!.accuracy).toBe(1)
  })

  it.each(['guided', 'hinted', 'independent'] as const)(
    'costs nothing to press Check while nobody has worked on what is open, at the level %s',
    (guidance) => {
      const { world, session } = open(guidance)
      const isNothing = (next: string, name: string) =>
        expect(session.feedback).toEqual({
          kind: 'order',
          text: `There is nothing new to check yet. ${guidance === 'independent' ? `Work on the ${name} graph next.` : `Next: Set the ${next}.`}`,
        })
      session.check()
      isNothing('start of power', 'power')
      world.set('power', 'start', 4)
      session.check()
      expect(session.feedback!.kind).toBe('good')
      // A second press
      session.check()
      isNothing('start of wave', 'wave')
      // A wrong answer is a miss.
      world.set('wave', 'start', 5)
      session.check()
      expect(session.feedback!.kind).toBe('miss')
      finish(world, session)
      expect(session.result!.missed.map(({ step }) => step.id)).toEqual(['wave-start'])
    },
  )

  it.each([true, false])('names the part that a right card has to wait for (ordered: %s)', (ordered) => {
    const card = (id: string) => ({ id, name: id, equipment: 'card' })
    const materials = [...lab.materials, card('boat'), { id: 'lake', name: 'Lake', equipment: 'chart' }]
    const put: Step = {
      id: 'put-boat',
      instruction: 'Put the boat on the lake.',
      action: 'place',
      target: 'boat',
      to: 'lake',
      check: { type: 'equals', property: 'placed', value: 1 },
    }
    const steps = [ask('power', 'start', 4), put]
    const procedure = { ...lab, materials, stages: [{ id: 'one', title: 'One', ordered, steps }] }
    const world = nook({ materials })
    const { session } = start(procedure, world, { guidance: 'independent' })
    world.perform('pick-up:boat')
    expect(world.perform('receive:lake').done).toBe(!ordered)
    if (ordered) expect(session.feedback!.text).toBe('Another part comes first: the power graph.')
    session.check()
    expect(session.feedback).toEqual({
      kind: 'order',
      text: 'There is nothing new to check yet. Work on the power graph next.',
    })
    world.set('power', 'start', 4)
    session.check()
    if (ordered) world.perform('receive:lake')
    expect(session.result!.missed).toEqual([])
  })

  it('takes a row that is not full for work that goes on, whether its cards are right or wrong', () => {
    const cards = ['wash', 'cut', 'cook'].map((id) => ({ id, name: `Card ${id}`, equipment: 'word-card' }))
    const materials = [...cards, { id: 'plan', name: 'Plan', equipment: 'row' }]
    const lay: Step = {
      id: 'lay',
      instruction: 'Lay the steps in order.',
      action: 'set',
      target: 'plan',
      check: { type: 'equals', property: 'order', value: 'wash-cut-cook' },
      feedback: 'Which one comes first?',
    }
    const procedure = {
      ...lab,
      materials,
      stages: [{ id: 'one', title: 'One', ordered: true, steps: [lay] }],
    }
    for (const first of ['wash', 'cook']) {
      const world = nook({ materials })
      const { session } = start(procedure, world, { guidance: 'independent' })
      const put = (id: string) => {
        world.perform(`pick-up:${id}`)
        expect(world.perform('receive:plan').done).toBe(true)
        session.check()
      }
      put(first)
      expect(session.feedback).toEqual({
        kind: 'order',
        text: 'Not finished yet. More belongs on the plan.',
      })
      put('cut')
      expect(session.feedback!.kind).toBe('order')
      put(first === 'wash' ? 'cook' : 'wash')
      if (first === 'wash') expect(session.result!.accuracy).toBe(1)
      else expect(session.feedback).toEqual({ kind: 'miss', text: 'Which one comes first?' })
    }
  })

  function finish(world: World, session: ProcedureSession) {
    world.set('power', 'start', 4)
    session.check()
    world.set('wave', 'start', 3)
    session.check()
    world.set('wave', 'slope', 2)
    for (let i = 0; i < 2 && !session.result; i++) session.check()
    expect(session.result?.passed).toBe(true)
  }
})
