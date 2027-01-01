import { describe, expect, it } from 'vitest'
import { AssessmentSession } from '../../src/app/assessment/session'
import { parseNumber, scoreItem, type Response } from '../../src/app/assessment/score'
import { LessonSession } from '../../src/app/lesson/session'
import type { Site } from '../../src/env/equipment/site'
import { letterOf } from '../../src/env/equipment/arranging'
import { printedWords } from '../../src/env/equipment/row-models'
import { TABLETOP } from '../../src/env/equipment/tabletop'
import { PIN, ROUTE } from '../../src/env/places/layers'
import { ProcedureSession } from '../../src/env/procedure/session'
import { TaskSession } from '../../src/env/procedure/task'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { STUDY_MODEL } from '../../src/env/study/model'
import { LAB_EQUIPMENT, LAB_TABLE } from '../../src/env/rooms/science-lab.world'
import { WORKSHOP_EQUIPMENT } from '../../src/env/rooms/workshop.world'
import type { Item } from '../../src/schema/content'
import { type CourseContent } from '../../src/schema/validate'
import {
  CORNERS,
  doStep,
  drawCorners,
  layProgram,
  library,
  NOT_SIMULATED,
  piecesOf,
  play,
  PROGRAMS,
  studyIn,
} from './play'

// The sample shows the format to authors and is never taught.
const courses = [...library.courses].filter(([id]) => id !== 'sample-fractions')

/**
 * Formulas that have words in them. Two amounts of money, as in "$3 and $4", turn into one, unless each dollar sign
 * is written as \\$. Names of substances, \\text and \\begin are fine.
 */
function wordsInFormulas(value: unknown): string[] {
  if (typeof value === 'string')
    return [...value.matchAll(/(?<!\\)(\$\$?)((?:[^$\\]|\\.)*)\1/gs)]
      .map(([, , tex = '']) => tex)
      .filter((tex) =>
        /(?<![A-Za-z])[a-z]{3,}/.test(tex.replaceAll(/\\(?:text|begin|end)\{[^}]*\}|\\[A-Za-z]+/g, '')),
      )
  return value && typeof value === 'object' ? Object.values(value).flatMap(wordsInFormulas) : []
}

/** Plain text, where a dollar sign is only a dollar sign. */
const PLAIN = new Set(['name', 'title', 'alt'])
const markdownOf = (value: unknown): unknown =>
  JSON.parse(JSON.stringify(value, (key, inner: unknown) => (PLAIN.has(key) ? undefined : inner)))

const itemsOf = ({ lessons, assessments }: CourseContent): Item[] => [
  ...[...lessons.values()].flatMap(({ steps }) =>
    steps.flatMap((step) => (step.type === 'check' ? [step.item, ...(step.others ?? [])] : [])),
  ),
  ...[...assessments.values()].flatMap(({ items }) => items),
]

/** What a learner who knows everything would answer. */
function rightAnswer(item: Item): Response {
  switch (item.type) {
    case 'choice':
      return { type: 'choice', picked: item.answer }
    case 'multi':
      return { type: 'multi', picked: item.answers }
    case 'numeric':
      return { type: 'numeric', text: `${item.answer}` }
    case 'order':
      return { type: 'order', order: item.entries.map(({ id }) => id) }
    case 'match':
      return { type: 'match', pairs: Object.fromEntries(item.pairs.map(({ id }) => [id, id])) }
    case 'hotspot':
      return { type: 'hotspot', picked: item.answers }
    case 'task':
      return { type: 'task', passed: item.stages.flatMap(({ steps }) => steps.map(({ id }) => id)) }
  }
}

describe.each(courses)('course %s', (id, content) => {
  const { course, lessons, labs, assessments } = content

  it('can be taken from the first lesson to the end', () => {
    for (const lesson of lessons.values()) {
      const session = new LessonSession({ lesson, course: id, now: () => 0 })
      session.begin()
      for (const step of lesson.steps) {
        expect(session.step).toBe(step)
        if (step.type === 'check') {
          session.respond(rightAnswer(session.item))
          expect(session.tryAnswer(), step.id).toMatchObject({ score: 1, settled: true })
        }
        session.next()
      }
    }
    for (const assessment of assessments.values()) {
      if (assessment.delivery.mode !== 'fixed') continue
      const session = new AssessmentSession({ assessment, course: id, tasks: true, now: () => 0 })
      session.begin()
      for (let i = 0; i < assessment.items.length; i++) {
        session.respond(rightAnswer(session.current))
        if (!session.isLast) session.next()
      }
      expect(session.handIn()).toMatchObject({ score: 1, passed: true })
    }
  })

  it('writes amounts of money so that they do not turn into formulas', () => {
    const { course, lessons, assessments, labs } = content
    const texts = [course, ...lessons.values(), ...assessments.values(), ...labs.values()]
    expect(texts.flatMap((text) => wordsInFormulas(markdownOf(text)))).toEqual([])
  })

  it('assesses every skill with an easier, a middle and a harder item', () => {
    const items = [...assessments.values()].flatMap((assessment) => assessment.items)
    for (const skill of course.skills) {
      const levels = items.filter(({ skills }) => skills.includes(skill)).map((item) => item.difficulty)
      expect(new Set(levels).size, skill).toBeGreaterThanOrEqual(3)
    }
  })

  it('offers an easier and a harder question in every lesson, each with a hint', () => {
    for (const lesson of lessons.values()) {
      const checks = lesson.steps.flatMap((step) => (step.type === 'check' ? [step] : []))
      const fitted = checks.filter(({ item, others = [] }) => {
        const same = others.filter(({ skills }) => skills.some((skill) => item.skills.includes(skill)))
        return (
          same.some(({ difficulty }) => difficulty < item.difficulty) &&
          same.some(({ difficulty }) => difficulty > item.difficulty)
        )
      })
      expect(fitted.length, lesson.id).toBeGreaterThan(0)
      for (const { item, others = [] } of checks)
        for (const each of [item, ...others]) expect(each.hints?.length, each.id).toBeGreaterThan(0)
      expect(
        lesson.steps.some(({ type }) => type === 'example'),
        lesson.id,
      ).toBe(true)
    }
  })

  it('says what went wrong for every wrong option, and gives the right one no feedback', () => {
    for (const item of itemsOf(content)) {
      if (item.type !== 'choice') continue
      for (const option of item.options)
        expect(!!option.feedback, `${item.id} ${option.id}`).toBe(option.id !== item.answer)
    }
  })

  // A script once cut the first letter of each option, so "-a loan" became " loan" and "-The bank" became "he bank".
  it('has no option that starts with a space, as it does when its first letter is cut', () => {
    for (const item of itemsOf(content))
      if (item.type === 'choice' || item.type === 'multi')
        for (const { id, text } of item.options) expect(text, `${item.id} ${id}`).toBe(text.trim())
  })

  it('does not put the right answer in the same place each time', () => {
    const choices = itemsOf(content).flatMap((item) => (item.type === 'choice' ? [item.answer] : []))
    for (const place of new Set(choices))
      expect(choices.filter((answer) => answer === place).length / choices.length).toBeLessThanOrEqual(0.5)
  })

  it('never rewards hurrying in a lab, and weighs safety in trades', () => {
    for (const { rubric } of labs.values()) {
      expect(rubric.weights.time).toBe(0)
      if (course.environment.kind === 'trade') expect(rubric.weights.safety).toBeGreaterThanOrEqual(0.3)
    }
  })

  it.each(['shared', 'private'] as const)(
    'asks only for equipment that the %s room of the lab has',
    async (space) => {
      const tasks = [...assessments.values()].flatMap(({ items, place }) =>
        items.flatMap((item) => (item.type === 'task' ? [{ ...item, place }] : [])),
      )
      for (const { id: activity, place, materials } of [...labs.values(), ...tasks]) {
        const journey = library.journeys.get(place?.journey ?? course.environment.journey ?? '')
        const { environment, ...request } = placeFor({ course, place, journey }, { space })
        const module = await roomFor(environment).room.world()
        const { things } = module.createWorld(request)
        const known = new Set([
          // It has a stand in every room.
          STUDY_MODEL,
          ...things.map(({ equipment }) => equipment),
          ...Object.keys(
            environment === 'workshop'
              ? WORKSHOP_EQUIPMENT
              : environment === 'science-lab'
                ? { ...LAB_EQUIPMENT, ...LAB_TABLE }
                : 'equipment' in module
                  ? (module as Site).equipment
                  : TABLETOP,
          ),
          // Pins and routes belong to the globe, not to the table.
          ...(environment === 'world-location' ? [PIN, ROUTE] : []),
        ])
        const unknown = materials.filter(({ equipment }) => equipment && !known.has(equipment))
        expect(
          unknown.map(({ equipment }) => equipment),
          `${activity} in the ${environment}`,
        ).toEqual([])
      }
    },
  )

  it.each(['shared', 'private'] as const)(
    'has labs and tasks that can be played to the end without a mistake, in the %s room',
    async (space) => {
      const tasks = [...assessments.values()].flatMap(({ items, place }) =>
        items.flatMap((item) => (item.type === 'task' ? [{ ...item, place }] : [])),
      )
      const missing = new Set<string>()
      for (const each of [...labs.values(), ...tasks]) {
        const played = await play(course, each, each.place, space)
        expect(played.problems, each.id).toEqual([])
        // Whoever does every step of a task right gets every point.
        const asked = each.stages.flatMap(({ steps }) => steps.map((step) => step.id))
        if ('prompt' in each)
          expect(
            asked.filter((step) => !played.passed.includes(step)),
            each.id,
          ).toEqual([])
        for (const property of played.missing) missing.add(property)
      }
      expect([...missing].sort()).toEqual(NOT_SIMULATED[id] ?? [])
    },
  )

  const wing = library.wings.get(course.environment.variant ?? '')
  if (wing)
    it('points at exhibits that its wing has, and shows every one of its rooms', () => {
      const exhibits = wing.rooms.flatMap((room) => room.exhibits.map((exhibit) => exhibit.id))
      const inside = [...lessons.values()].filter(({ place }) => !place?.journey)
      for (const lesson of inside)
        for (const step of lesson.steps)
          if (step.type === 'scene' && step.model === undefined)
            expect(exhibits, lesson.id).toContain(step.target)
      const activities = [...inside, ...labs.values(), ...assessments.values()]
      expect(new Set(activities.map(({ place }) => place?.bay))).toEqual(
        new Set(wing.rooms.map(({ id }) => id)),
      )
    })

  const travels = [...lessons.values()].flatMap((lesson) => {
    const journey = lesson.place?.journey ?? course.environment.journey
    return journey ? [{ lesson, journey }] : []
  })
  if (travels.length)
    it('points at places that its journey has', () => {
      for (const { lesson, journey } of travels) {
        const locations = library.journeys.get(journey)?.locations
        expect(locations, `${lesson.id} names the journey ${journey}`).toBeDefined()
        const places = locations!.flatMap(({ id, site }) => [
          id,
          ...(site?.points ?? []).map(({ id }) => id),
        ])
        for (const step of lesson.steps)
          if (step.type === 'scene' && step.model === undefined)
            expect(places, lesson.id).toContain(step.target)
      }
    })

  if (course.environment.kind === 'trade')
    it('says in its first lesson that it does not replace hands-on training', () => {
      const first = course.units[0].activities.find(({ type }) => type === 'lesson')!
      expect(JSON.stringify(lessons.get(first.id))).toContain(
        'This simulation teaches ideas, steps and safety. It does not replace hands-on training with a qualified teacher.',
      )
    })
})

describe('the Fractions course', () => {
  const content = library.courses.get('fractions')!

  /** Works out "$\frac{1}{2}$ + $1\frac{1}{4}$" from left to right. */
  function workOut(text: string): number {
    const plain = text
      .replace(/\\frac\{(\d+)\}\{(\d+)\}/g, ' $1/$2')
      .replaceAll('$', '')
      .replaceAll('−', '-')
    const [first, ...rest] = plain.split(/\s+([+-])\s+/)
    let total = parseNumber(first)!
    for (let i = 0; i < rest.length; i += 2) total += (rest[i] === '+' ? 1 : -1) * parseNumber(rest[i + 1])!
    return total
  }

  it('has the right answer to every sum and difference', () => {
    let checked = 0
    for (const item of itemsOf(content)) {
      const sum = /^What is ([^?]* [+−-] [^?]*)\?$/.exec(item.prompt)?.[1]
      if (!sum || item.type !== 'numeric') continue
      expect(scoreItem(item, { type: 'numeric', text: `${workOut(sum)}` }), item.prompt).toBe(1)
      checked++
    }
    expect(checked).toBeGreaterThanOrEqual(15)
  })

  it('has the right number in every blank', () => {
    let checked = 0
    for (const item of itemsOf(content)) {
      const blank = /\$\\frac\{(\d+)\}\{(\d+)\}\$ = \$\\frac\{(\?|\d+)\}\{(\?|\d+)\}\$$/.exec(item.prompt)
      if (!blank || item.type !== 'numeric') continue
      const [a, b, c, d] = blank.slice(1).map((n) => (n === '?' ? Number(item.answer) : Number(n)))
      expect(a * d, item.prompt).toBe(b * c)
      checked++
    }
    expect(checked).toBeGreaterThanOrEqual(5)
  })

  it('has strips in the second lab that fit the card, and only one that does', () => {
    const { stages } = content.labs.get('make-a-border')!
    const lengths = Object.fromEntries(
      stages[0].steps.map(({ target, check }) => [
        target,
        check.type === 'range' ? (check.min + check.max) / 2 : NaN,
      ]),
    )
    const rest = 5 - lengths['strip-a'] - lengths['strip-b']
    expect(lengths['strip-c']).toBeCloseTo(rest)
    expect(Math.abs(lengths['strip-d'] - rest)).toBeGreaterThan(0.1)
  })

  it('asks how far two strips reach before they lie on the card', async () => {
    const { session, world, upTo, attempt } = await startLab('fractions', 'make-a-border')
    upTo('where-b-ends')
    world.set('line', 'at', 3.375)
    session.check()
    expect(session.isDone('where-b-ends')).toBe(false)
    expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(/eighths/) })
    attempt('where-b-ends')
    expect(session.isDone('where-b-ends')).toBe(true)
    upTo('measure-border')
    attempt('measure-border')
    expect(session.result).toBeTruthy()
  })

  it('takes strip B before strip A, and does not point at the strip that closes the gap', async () => {
    const { session, upTo, attempt } = await startLab('fractions', 'make-a-border')
    upTo('place-a')
    attempt('place-b')
    expect(session.isDone('place-b')).toBe(true)
    attempt('place-a')
    expect(session.isDone('place-a')).toBe(true)
    const last = content.labs.get('make-a-border')!.stages.flatMap(({ steps }) => steps)
    expect(last.find(({ id }) => id === 'place-last')?.find).toBe(true)
    attempt('place-last')
    attempt('measure-border')
    expect(session.result).toBeTruthy()
  })

  it('lets two thirds be covered before one half', async () => {
    const { session, upTo, attempt } = await startLab('fractions', 'match-the-strips')
    upTo('cover-one-half')
    attempt('cover-two-thirds')
    expect(session.isDone('cover-two-thirds')).toBe(true)
    attempt('cover-one-half')
    attempt('measure-gap')
    expect(session.result).toBeTruthy()
  })

  it('says what to swap when two strips are compared the other way around', async () => {
    const { session, upTo, attempt, act } = await startLab('fractions', 'match-the-strips')
    upTo('measure-gap')
    act('one-half', 'measure', 'two-thirds')
    expect(session.isDone('measure-gap')).toBe(false)
    expect(session.feedback).toEqual({
      kind: 'find',
      text: 'Now do it the other way around. Pick up the one-half strip, and compare the two-thirds strip with it.',
    })
    attempt('measure-gap')
    expect(session.isDone('measure-gap')).toBe(true)
    // It was no miss.
    expect(session.result!.missed).toEqual([])
  })

  it('cannot be passed without any question on parts of different sizes', () => {
    const { items, passScore } = content.assessments.get('show-what-you-know')!
    const points = (some: typeof items) => some.reduce((sum, item) => sum + (item.points ?? 1), 0)
    const others = items.filter(({ skills }) => !skills.includes('math.fractions.add-unlike'))
    expect(points(others) / points(items)).toBeLessThan(passScore)
  })

  it('tells apart the two ways to stop too early with the roll of tape', () => {
    const item = itemsOf(content).find(({ id }) => id === 'try-mixed-subtract-twice')!
    const [roll, first, second] = [6, 1.7, 2.4]
    expect(scoreItem(item, { type: 'numeric', text: `${roll - first - second}` })).toBe(1)
    const wrong =
      item.type === 'numeric' ? item.mistakes!.map(({ answer }) => parseNumber(`${answer}`)!) : []
    expect(wrong[0]).toBeCloseTo(roll - first)
    expect(wrong[1]).toBeCloseTo(first + second)
  })
})

/** A lab of a course, ready to start, with a way to do its steps and to do anything else that is on offer. */
async function startLab(courseId: string, labId: string) {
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
    guidance: 'guided',
    now: () => 0,
  })
  session.attach(world)
  session.begin()
  const steps = lab.stages.flatMap(({ steps }) => steps)
  return {
    session,
    world,
    /** Does every step up to this one, and not the step itself. */
    upTo(id: string) {
      for (const step of steps.slice(
        0,
        steps.findIndex((step) => step.id === id),
      ))
        doStep(world, session, step, piecesOf(lab.materials, step.target))
      expect(session.alarm, `before ${id}`).toBeFalsy()
    },
    attempt(id: string) {
      const step = steps.find((step) => step.id === id)!
      doStep(world, session, step, piecesOf(lab.materials, step.target))
    },
    /** Does something that no step asks for. */
    act(target: string, action: string, tool?: string) {
      if (tool && world.held !== tool) {
        if (world.held) world.perform(`put-back:${world.held}`)
        world.pointAt(tool)
        world.perform(`pick-up:${tool}`)
      }
      world.pointAt(target)
      const next = world
        .actionsFor(target)
        .find(({ deed }) => deed.action === action && (!tool || [deed.with, deed.target].includes(tool)))
      expect(next, `${action} ${target}`).toBeDefined()
      world.perform(next!.id)
    },
  }
}

describe('the labs of Matter in tiny pieces', () => {
  it('warns about the goggles without telling what the mystery powder does', async () => {
    const { session, act } = await startLab('matter-in-pieces', 'mystery-powder')
    act('powder', 'pick-up')
    expect(session.alarm?.name).toBe('Working without goggles')
    expect(session.alarm?.teaching).not.toMatch(/foam|vinegar|soda/i)
  })

  it('asks for a new look once the powder is in the water', async () => {
    const { session, attempt, act } = await startLab('matter-in-pieces', 'mystery-powder')
    act('beaker-1', 'inspect')
    for (const id of ['goggles-on', 'water-one', 'take-powder', 'powder-one']) attempt(id)
    expect(session.isDone('powder-one')).toBe(true)
    expect(session.isDone('look-one')).toBe(false)
    attempt('look-one')
    expect(session.isDone('look-one')).toBe(true)
  })

  it('can be saved after one pour too many', async () => {
    const { session, upTo, attempt, act } = await startLab('matter-in-pieces', 'weigh-and-mix')
    upTo('add-soda')
    act('beaker-1', 'use', 'water')
    attempt('add-soda')
    expect(session.isDone('add-soda')).toBe(false)
    act('sink', 'use', 'beaker-1')
    attempt('weigh-one')
    act('beaker-1', 'use', 'water')
    attempt('add-soda')
    expect(session.isDone('add-soda')).toBe(true)
  })
})

describe('the labs of Time, mass and units', () => {
  it('lets the learner weigh the rods in any order', async () => {
    const { session, attempt } = await startLab('measure-everything', 'weigh-and-pour')
    attempt('measure-rod')
    attempt('light-rod')
    expect(session.isDone('light-rod')).toBe(true)
    attempt('heavy-rod')
    expect(session.isDone('heavy-rod')).toBe(true)
  })

  it('tells a learner who weighs the wrong rod which one is needed', async () => {
    const { session, act, attempt } = await startLab('measure-everything', 'weigh-and-pour')
    attempt('measure-rod')
    act('scale', 'place', 'aluminum')
    expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(/over 100 g/) })
    act('aluminum', 'pick-up')
    attempt('heavy-rod')
    expect(session.isDone('heavy-rod')).toBe(true)
  })

  it('does not end when more water was poured in after the beaker weighed 250 g', async () => {
    const { session, upTo, act } = await startLab('measure-everything', 'weigh-and-pour')
    upTo('stone-in')
    act('beaker', 'use', 'water')
    act('cylinder', 'place', 'pebble')
    act('cylinder', 'inspect')
    expect(session.result).toBeFalsy()
  })

  it('counts a look at the cylinder only when the pebble is in it', async () => {
    const { session, upTo, attempt, act } = await startLab('measure-everything', 'weigh-and-pour')
    act('cylinder', 'inspect')
    upTo('read-cylinder')
    expect(session.isDone('read-cylinder')).toBe(false)
    attempt('read-cylinder')
    expect(session.isDone('read-cylinder')).toBe(true)
  })
})

describe('the bench of Science at work', () => {
  it('stops acid before water, and lets the learner go on in the right order', async () => {
    const { session, upTo, attempt, act } = await startLab('science-at-work', 'audit-the-bench')
    upTo('water-in')
    act('beaker', 'use', 'vinegar')
    expect(session.alarm?.name).toBe('Acid before water')
    session.goOn()
    attempt('water-in')
    attempt('vinegar-in')
    expect(session.isDone('vinegar-in')).toBe(true)
  })

  it('warns when the goggles are still off', async () => {
    const { session, upTo, act } = await startLab('science-at-work', 'audit-the-bench')
    upTo('goggles-on')
    act('beaker', 'use', 'water')
    expect(session.alarm?.name).toBe('Working without goggles')
  })
})

describe('the ramp of Forces at work', () => {
  it('does not take run 3 or the design with the weight off the cart', async () => {
    const { session, upTo, attempt, act } = await startLab('forces-at-work', 'more-pull-more-mass')
    upTo('time-loaded')
    act('weight', 'pick-up')
    act('ramp', 'measure', 'stopwatch')
    expect(session.isDone('time-loaded')).toBe(false)
    expect(session.feedback?.text).toMatch(/weight is not on the cart/)
    act('weight', 'pick-up')
    act('cart', 'place')
    for (const id of ['time-loaded', 'slow-angle', 'time-slow']) attempt(id)
    expect(session.isDone('time-slow')).toBe(true)
  })
})

describe('the hand bath of Energy moves', () => {
  it('lets the learner empty the beaker and start again after too much water in try 1', async () => {
    const { session, upTo, attempt, act } = await startLab('energy-moves', 'hand-bath')
    upTo('pour-one')
    for (let i = 0; i < 3; i++) act('beaker', 'use', 'water')
    act('sink', 'use', 'beaker')
    for (let i = 0; i < 2; i++) act('beaker', 'use', 'water')
    for (const id of ['beaker-on-one', 'start-one', 'heat-one', 'read-one']) attempt(id)
    expect(session.isDone('read-one')).toBe(true)
  })

  it('asks for the water before the plate goes on', async () => {
    const { session, upTo, attempt } = await startLab('energy-moves', 'hand-bath')
    upTo('pour-one')
    attempt('start-one')
    expect(session.isDone('start-one')).toBe(false)
    expect(session.feedback?.kind).toBe('order')
  })

  it('goes on when the plate was switched on too early in try 2', async () => {
    const { session, upTo, attempt, act } = await startLab('energy-moves', 'hand-bath')
    upTo('pour-two')
    act('plate', 'switch-on')
    for (const id of ['pour-two', 'beaker-on-two', 'start-two', 'heat-two', 'read-two']) attempt(id)
    expect(session.isDone('read-two')).toBe(true)
  })

  it.each([
    ['50 mL', 1],
    ['the 100 mL of try 1', 2],
    ['the 200 mL of try 2', 4],
    ['250 mL', 5],
  ])('tells a learner who chooses %s that the amount does not fit', async (_, pours) => {
    const { session, upTo, act } = await startLab('energy-moves', 'hand-bath')
    upTo('pour-three')
    for (let i = 0; i < pours; i++) act('beaker', 'use', 'water')
    expect(session.isDone('pour-three')).toBe(false)
    act('beaker', 'inspect')
    expect(session.isDone('pour-three')).toBe(false)
    expect(session.feedback?.text).toContain('you need an amount between them')
  })

  it('says nothing about the amount before the learner checks it', async () => {
    const { session, upTo, act } = await startLab('energy-moves', 'hand-bath')
    upTo('pour-three')
    for (let i = 0; i < 3; i++) act('beaker', 'use', 'water')
    expect(session.isDone('pour-three')).toBe(false)
    act('beaker', 'inspect')
    expect(session.isDone('pour-three')).toBe(true)
  })

  it('takes a new amount after a wrong one was emptied into the sink', async () => {
    const { session, upTo, act } = await startLab('energy-moves', 'hand-bath')
    upTo('pour-three')
    for (let i = 0; i < 4; i++) act('beaker', 'use', 'water')
    act('beaker', 'inspect')
    act('sink', 'use', 'beaker')
    for (let i = 0; i < 3; i++) act('beaker', 'use', 'water')
    act('beaker', 'inspect')
    expect(session.isDone('pour-three')).toBe(true)
  })

  it('talks about the time when the amount fits and the time does not', async () => {
    const { session, upTo, act } = await startLab('energy-moves', 'hand-bath')
    upTo('read-three')
    act('beaker', 'use', 'timer')
    act('beaker', 'measure', 'thermometer')
    expect(session.isDone('read-three')).toBe(false)
    expect(session.feedback?.text).toContain('look at the time')
    act('beaker', 'use', 'timer')
    act('beaker', 'measure', 'thermometer')
    expect(session.isDone('read-three')).toBe(true)
  })
})

describe('the two cards of Follow and explain', () => {
  it('does not take two spoons in 50 mL for what Sam does', async () => {
    const { session, upTo, act } = await startLab('follow-and-explain', 'two-cards')
    upTo('sam-ph')
    act('beaker-one', 'use', 'soda')
    act('beaker-one', 'measure', 'meter')
    expect(session.isDone('sam-ph')).toBe(false)
  })

  it('does not take 100 mL and two spoons for what Sam does', async () => {
    const { session, upTo, act, attempt } = await startLab('follow-and-explain', 'two-cards')
    upTo('sam-soda')
    act('beaker-one', 'use', 'vinegar')
    for (let i = 0; i < 2; i++) act('beaker-one', 'use', 'soda')
    expect(session.isDone('sam-soda')).toBe(false)
    act('sink', 'use', 'beaker-one')
    act('beaker-one', 'use', 'vinegar')
    for (const id of ['sam-soda', 'sam-ph']) attempt(id)
    expect(session.isDone('sam-ph')).toBe(true)
  })
})

describe('the lab of Atoms and reactions', () => {
  it('can be saved after one pour too many', async () => {
    const { session, upTo, act, attempt } = await startLab('atoms-and-reactions', 'used-up')
    upTo('spoon-one')
    act('beaker-one', 'use', 'vinegar')
    act('beaker-one', 'use', 'soda')
    expect(session.isDone('spoon-one')).toBe(false)
    act('sink', 'use', 'beaker-one')
    for (let i = 0; i < 2; i++) act('beaker-one', 'use', 'vinegar')
    act('scale', 'place', 'beaker-one')
    attempt('spoon-one')
    expect(session.isDone('spoon-one')).toBe(true)
  })

  it('does not blame a learner who does all the spoons again', async () => {
    const { session, upTo, act } = await startLab('atoms-and-reactions', 'used-up')
    upTo('spoon-three')
    act('beaker-one', 'use', 'vinegar')
    act('sink', 'use', 'beaker-one')
    for (let i = 0; i < 2; i++) act('beaker-one', 'use', 'vinegar')
    act('scale', 'place', 'beaker-one')
    act('beaker-one', 'use', 'soda')
    expect(session.feedback?.kind).not.toBe('miss')
    act('beaker-one', 'use', 'soda')
    expect(session.feedback?.kind).not.toBe('miss')
    act('beaker-one', 'use', 'soda')
    expect(session.isDone('spoon-three')).toBe(true)
  })

  it('counts a spoon only while the beaker is on the scale', async () => {
    const { session, upTo, act } = await startLab('atoms-and-reactions', 'used-up')
    upTo('spoon-one')
    act('beaker-one', 'pick-up')
    act('beaker-one', 'place')
    act('beaker-one', 'use', 'soda')
    expect(session.isDone('spoon-one')).toBe(false)
  })

  it('wants only half the vinegar in beaker 2', async () => {
    const { session, upTo, act } = await startLab('atoms-and-reactions', 'used-up')
    upTo('half-one')
    act('beaker-two', 'use', 'vinegar')
    act('beaker-two', 'use', 'soda')
    expect(session.isDone('half-one')).toBe(false)
  })
})

describe('the lab of Inside a story', () => {
  it('lets the learner sort the cards in any order', async () => {
    const { session, attempt } = await startLab('inside-a-story', 'who-is-bo')
    for (const id of ['put-metaphor', 'put-soup', 'put-tired', 'put-maps', 'put-blanket', 'put-knots']) {
      attempt(id)
      expect(session.isDone(id)).toBe(true)
    }
  })

  it('says why a card does not fit, and lets the learner go on', async () => {
    const { session, act, attempt } = await startLab('inside-a-story', 'who-is-bo')
    act('chart-kind', 'place', 'wolf')
    expect(session.feedback?.kind).toBe('miss')
    expect(session.feedback?.text).toMatch(/kind person/)
    attempt('put-metaphor')
    expect(session.isDone('put-metaphor')).toBe(true)
  })
})

describe('the lab of Work with large numbers', () => {
  const lab = () => startLab('work-with-large-numbers', 'plan-the-trip')

  it('asks for one more bus when some people have no seat', async () => {
    const { session, world, upTo, attempt } = await lab()
    world.pointAt('seats')
    world.set('seats', 'at', 576)
    session.check()
    expect(session.isDone('find-seats')).toBe(false)
    upTo('put-buses')
    attempt('put-buses')
    expect(session.isDone('put-buses')).toBe(true)
  })

  it('sends back the row of a learner who forgot that the 1 stands for 10', async () => {
    const { session, upTo, act, attempt } = await lab()
    upTo('row-ones')
    act('sheet', 'place', 'row-385')
    expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(/1 worth/) })
    act('row-385', 'pick-up')
    attempt('row-tens')
    attempt('row-ones')
    expect(session.isDone('row-tens')).toBe(true)
    expect(session.isDone('row-ones')).toBe(true)
  })
})

describe('the lab of Long division, decimals and shared factors', () => {
  const lab = () => startLab('long-division-and-factors', 'kits-for-sports-day')

  it('asks for more kits when the number fits but is not the greatest', async () => {
    const { session, world, upTo, attempt } = await lab()
    upTo('apple-kits')
    world.pointAt('apples')
    world.set('apples', 'rows', 6)
    world.set('apples', 'columns', 10)
    session.check()
    expect(session.isDone('apple-kits')).toBe(false)
    expect(session.feedback).toMatchObject({ kind: 'miss' })
    attempt('apple-kits')
    expect(session.isDone('apple-kits')).toBe(true)
  })

  it('does not take a card with a smaller common factor in front', async () => {
    const { session, upTo, act, attempt } = await lab()
    upTo('put-sum')
    act('same', 'place', 'six-out')
    expect(session.isDone('put-sum')).toBe(false)
    expect(session.feedback).toMatchObject({
      kind: 'miss',
      text: expect.stringMatching(/still share a factor/),
    })
    act('six-out', 'pick-up')
    attempt('put-sum')
    expect(session.isDone('put-sum')).toBe(true)
  })

  it('takes the first number where the two packs meet, and not a later one', async () => {
    const { session, world, upTo, attempt } = await lab()
    upTo('medal-packs')
    world.pointAt('medals')
    world.set('medals', 'at', 80)
    world.set('ribbons', 'at', 80)
    session.check()
    expect(session.isDone('medal-packs')).toBe(false)
    attempt('medal-packs')
    attempt('ribbon-packs')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Take part', () => {
  const lab = () => startLab('take-part', 'the-crossing-on-mill-road')

  it('asks for two-thirds of the votes, and not for a bare half', async () => {
    const { session, world, upTo, attempt } = await lab()
    upTo('set-votes')
    world.pointAt('votes')
    world.set('votes', 'at', 14)
    session.check()
    expect(session.isDone('set-votes')).toBe(false)
    attempt('set-votes')
    expect(session.isDone('set-votes')).toBe(true)
  })

  it('does not end with an insult in the message to the council', async () => {
    const { session, act, upTo, attempt } = await lab()
    upTo('put-ask')
    act('letter', 'place', 'm-lazy')
    attempt('put-ask')
    expect(session.result).toBeFalsy()
  })
})

describe('the lab of A closer look at stories', () => {
  const lab = () => startLab('look-closer-at-stories', 'sort-two-tales')

  it('does not take a card from one tale for both tales', async () => {
    const { session, upTo, act, attempt } = await lab()
    upTo('put-stick')
    act('both', 'place', 'friends')
    expect(session.isDone('put-stick')).toBe(false)
    expect(session.feedback).toMatchObject({
      kind: 'miss',
      text: expect.stringMatching(/in one of them, or in both/),
    })
    act('friends', 'pick-up')
    attempt('put-stick')
    attempt('put-friends')
    expect(session.isDone('put-stick')).toBe(true)
    expect(session.isDone('put-friends')).toBe(true)
  })

  it('does not end while a line that proves nothing lies on a chart', async () => {
    const { session, world, upTo, act, attempt } = await lab()
    upTo('prove-proud')
    act('proud', 'place', 'line-word')
    expect(session.isDone('prove-proud')).toBe(false)
    expect(session.feedback).toMatchObject({
      kind: 'miss',
      text: expect.stringMatching(/^Look only at the cards that begin with “Line.”/),
    })
    attempt('prove-proud')
    attempt('prove-like')
    expect(session.result).toBeFalsy()
    act('line-word', 'pick-up')
    world.perform('put-back:line-word')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of A closer look at facts', () => {
  const lab = () => startLab('look-closer-at-facts', 'plan-a-crab-chart')

  it('takes a fact for one point only, and the fact about the month for none', async () => {
    const { session, world, upTo, act, attempt } = await lab()
    upTo('put-fish')
    for (const [chart, fact] of [
      ['danger', 'fact-month'],
      ['help', 'fact-cars'],
    ] as const) {
      act(chart, 'place', fact)
      expect(session.feedback).toMatchObject({
        kind: 'miss',
        text: expect.stringMatching(/^The point “.*” needs facts/),
      })
      act(fact, 'pick-up')
      world.perform(`put-back:${fact}`)
    }
    for (const step of ['put-fish', 'put-cars', 'put-bridges', 'put-closed']) attempt(step)
    expect(session.isDone('put-closed')).toBe(true)
  })

  it('does not take a detail for the main idea', async () => {
    const { session, act } = await lab()
    act('main', 'place', 'idea-eggs')
    expect(session.isDone('put-idea')).toBe(false)
    expect(session.feedback?.kind).toBe('miss')
  })

  it('does not end while a plain fact lies on the chart for the view', async () => {
    const { session, world, upTo, act, attempt } = await lab()
    upTo('put-view')
    act('view', 'place', 'line-males')
    expect(session.isDone('put-view')).toBe(false)
    expect(session.feedback).toMatchObject({
      kind: 'miss',
      text: expect.stringMatching(/^Look only at the cards that begin with “Line\.”/),
    })
    attempt('put-view')
    attempt('put-cause')
    expect(session.result).toBeFalsy()
    act('line-males', 'pick-up')
    world.perform('put-back:line-males')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Find out and write about it', () => {
  const lab = () => startLab('find-out-and-write', 'a-report-about-hail')

  it('does not take a true note that leaves the question open', async () => {
    const { session, world, act, attempt } = await lab()
    act('notes', 'place', 'note-largest')
    expect(session.feedback).toMatchObject({
      kind: 'miss',
      text: expect.stringMatching(/how a piece of hail grows/),
    })
    act('note-largest', 'pick-up')
    world.perform('put-back:note-largest')
    attempt('put-up')
    attempt('put-drops')
    expect(session.isDone('put-drops')).toBe(true)
  })

  it('sends a report back whose cards do not lie in order', async () => {
    const { session, upTo, act } = await lab()
    upTo('lay-report')
    const lay = (cards: string[]) => {
      for (const card of cards) act('report', 'place', card)
      session.check()
    }
    lay(['start', 'then', 'first', 'end'])
    expect(session.isDone('lay-report')).toBe(false)
    expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(/“First,”/) })
    for (const card of ['start', 'then', 'first', 'end']) act(card, 'pick-up')
    lay(['start', 'first', 'then', 'end'])
    expect(session.isDone('lay-report')).toBe(true)
  })

  it('asks for the comma between the call and the name', async () => {
    const { session, upTo, act } = await lab()
    upTo('lay-sentence')
    for (const card of ['come', 'omar', 'comma', 'bang']) act('sentence', 'place', card)
    session.check()
    expect(session.isDone('lay-sentence')).toBe(false)
    expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(/comma/) })
  })
})

describe('the lab of Read for meaning', () => {
  const lab = () => startLab('read-for-meaning', 'evidence-chart')

  it('says nothing untrue about a right sentence on the wrong claim', async () => {
    const { session, upTo, act } = await lab()
    upTo('place-hunted')
    for (const line of ['line-hunted', 'line-few']) {
      act('claim-two', 'place', line)
      expect(session.feedback).toMatchObject({
        kind: 'miss',
        text: expect.stringMatching(/^Does the sentence that you put here back up the claim/),
      })
      act(line, 'pick-up')
    }
  })

  it('tells about a sentence too many and does not end while it lies there', async () => {
    const { session, world, upTo, attempt, act } = await lab()
    upTo('place-missing')
    act('claim-one', 'place', 'line-today')
    expect(session.feedback).toMatchObject({ kind: 'miss' })
    attempt('place-missing')
    attempt('place-hidden')
    expect(session.result).toBeFalsy()
    act('line-today', 'pick-up')
    world.perform('put-back:line-today')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Multiply and share fractions', () => {
  /** Lays the first strips of one kind on another strip. */
  const lay = (
    act: (...deed: [string, string, string]) => void,
    count: number,
    strip: string,
    on: string,
  ) => {
    for (let i = 1; i <= count; i++) act(on, 'place', i > 1 ? `${strip}-${i}` : strip)
  }

  it('has one strip that is half of the milk, and one that is a fourth of the honey', () => {
    const { materials } = library.courses.get('multiply-fractions')!.labs.get('change-the-recipe')!
    const share = (id: string) => materials.find((material) => material.id === id)!.values!.share as number
    const strips = ['fourths', 'halves', 'five-twelfths', 'sixths', 'twelfths']
    const fits = (on: string, times: number) =>
      strips.filter((id) => Math.abs(share(id) * times - share(on)) < 0.001)
    expect(fits('milk', 2)).toEqual(['five-twelfths'])
    expect(fits('honey', 4)).toEqual(['twelfths'])
  })

  it('lets the learner do the three jobs in any order', async () => {
    const { session, act } = await startLab('multiply-fractions', 'change-the-recipe')
    lay(act, 4, 'twelfths', 'honey')
    expect(session.isDone('honey-share')).toBe(true)
    lay(act, 2, 'five-twelfths', 'milk')
    expect(session.isDone('milk-half')).toBe(true)
    lay(act, 3, 'fourths', 'cup')
    expect(session.isDone('oats-three')).toBe(true)
  })

  it('does not end while a strip too many lies on the cup', async () => {
    const { session, world, upTo, attempt, act } = await startLab('multiply-fractions', 'change-the-recipe')
    upTo('look-at-cup')
    act('cup', 'place', 'sixths')
    attempt('look-at-cup')
    expect(session.isDone('look-at-cup')).toBe(false)
    act('sixths', 'pick-up')
    world.perform('put-back:sixths')
    act('five-twelfths-2', 'pick-up')
    world.perform('put-back:five-twelfths-2')
    attempt('look-at-cup')
    expect(session.result).toBeFalsy()
    expect(session.isDone('milk-half')).toBe(false)
    act('milk', 'place', 'five-twelfths-2')
    expect(session.result).toBeTruthy()
  })

  it('speaks about the job the strip was laid on, and lets the learner go on', async () => {
    const { session, act } = await startLab('multiply-fractions', 'change-the-recipe')
    act('milk', 'place', 'halves')
    expect(session.feedback?.text).toMatch(/2 strips of one size must fill \*the milk strip/)
    act('honey', 'place', 'sixths')
    expect(session.feedback?.text).toMatch(/honey strip/)
    act('sixths', 'pick-up')
    lay(act, 4, 'twelfths', 'honey')
    expect(session.isDone('honey-share')).toBe(true)
  })
})

describe('the labs that the second evaluation of grades 3 to 8 played', () => {
  it('wants the question before the gem is picked up', async () => {
    const { session, world, upTo, attempt, act } = await startLab('start-to-code', 'fix-two-machines')
    upTo('see-gems')
    expect(session.isDone('get-gems')).toBe(true)
    // The robot picks up on every square, as "pick up" stands after the end of "if gem". It brings the gems, too.
    const program = world.value('robot-board', 'program')!
    world.setValue(
      'robot-board',
      'program',
      String(program).replace('if-gem-pick-up-end', 'if-gem-end-pick-up'),
    )
    act('robot-board', 'inspect')
    expect(session.isDone('see-gems')).toBe(false)
    expect(session.feedback?.text).toMatch(/between if gem and end/)
    world.setValue('robot-board', 'program', program)
    attempt('see-gems')
    expect(session.isDone('see-gems')).toBe(true)
  })

  it('looks at the lock of the message again when it arrives', async () => {
    const { session, world, upTo, attempt, act } = await startLab(
      'safe-and-connected',
      'get-the-message-through',
    )
    upTo('look-arrived')
    world.setValue('net', 'lock', 'open')
    act('net', 'inspect')
    expect(session.isDone('look-arrived')).toBe(false)
    expect(session.feedback?.text).toMatch(/lock the message, and send it again/)
    world.setValue('net', 'lock', 'locked')
    attempt('look-arrived')
    expect(session.isDone('look-arrived')).toBe(true)
  })

  it('does not end while the two pack lines show different numbers', async () => {
    const { session, world, upTo } = await startLab('long-division-and-factors', 'kits-for-sports-day')
    upTo('ribbon-packs')
    world.set('medals', 'at', 80)
    world.set('ribbons', 'at', 40)
    session.check()
    expect(session.result).toBeFalsy()
    world.set('medals', 'at', 40)
    session.check()
    expect(session.result).toBeTruthy()
  })

  it('does not take kits that do not fit together', async () => {
    const { session, world, upTo, act } = await startLab('long-division-and-factors', 'kits-for-sports-day')
    upTo('look-kits')
    world.set('bars', 'rows', 7)
    world.set('bars', 'columns', 12)
    act('bars', 'inspect')
    expect(session.isDone('look-kits')).toBe(false)
  })

  it('does not leave a wrong label on the time shelf', async () => {
    const { session, upTo, act, attempt } = await startLab('ancient-egypt', 'curators-table')
    upTo('label-the-crew')
    act('youngest-place', 'place', 'label-everyone')
    attempt('label-the-crew')
    expect(session.result).toBeFalsy()
  })

  it('does not take the longitude of the ship while the latitude is wrong', async () => {
    const { session, world, upTo, act } = await startLab('find-your-way', 'turn-the-globe')
    upTo('ship-look')
    world.set('globe', 'latitude', -40)
    act('globe', 'inspect')
    expect(session.result).toBeFalsy()
    expect(session.feedback?.text).toMatch(/latitude/)
    world.set('globe', 'latitude', 40)
    act('globe', 'inspect')
    expect(session.result).toBeTruthy()
  })

  it('stops at the second spoon, as the clear card says', async () => {
    const { session, upTo, act } = await startLab('follow-and-explain', 'two-cards')
    upTo('clear-last')
    for (let i = 0; i < 4; i++) act('beaker-one', 'use', 'soda')
    act('beaker-one', 'measure', 'meter')
    expect(session.isDone('clear-last')).toBe(false)
    expect(session.feedback?.text).toMatch(/2 spoons/)
  })

  it('looks at the whole town map at the end', async () => {
    const { session, world, upTo, act } = await startLab('my-place', 'map-a-town')
    upTo('look-map')
    world.set('shop', 'across', 3)
    act('town', 'inspect')
    expect(session.result).toBeFalsy()
    world.set('shop', 'across', 1)
    act('town', 'inspect')
    expect(session.result).toBeTruthy()
  })

  it('wants the marker for the seats to stay where it was right', async () => {
    const { session, world, upTo, attempt } = await startLab('work-with-large-numbers', 'plan-the-trip')
    upTo('round-price')
    world.set('seats', 'at', 0)
    attempt('round-price')
    expect(session.result).toBeFalsy()
  })
})

describe('the lab of Read with ease', () => {
  it('takes the parts of a word only in the right order, and builds the words in any order', async () => {
    const { session, act } = await startLab('read-with-ease', 'build-the-word')
    act('row-light', 'place', 'photo')
    act('row-light', 'place', 'graph')
    session.check()
    expect(session.isDone('build-light')).toBe(true)
    for (const card of ['able', 'read', 'un']) act('row-read', 'place', card)
    session.check()
    expect(session.isDone('build-read')).toBe(false)
    expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(/left to right/) })
    for (const card of ['able', 'read', 'un']) act(card, 'pick-up')
    for (const card of ['un', 'read', 'able']) act('row-read', 'place', card)
    session.check()
    expect(session.isDone('build-read')).toBe(true)
  })
})

describe('labs of grades 3 to 5 that let a wrong thing pass', () => {
  it('Big numbers: the rooms can be filled one block at a time, in turn', async () => {
    const { session, act, upTo } = await startLab('big-numbers', 'school-store')
    upTo('flat-a')
    act('room-b', 'place', 'flat')
    act('room-c', 'place', 'flat-2')
    act('room-a', 'place', 'flat-3')
    act('bank', 'place', 'flat-4')
    expect(session.isDone('trade')).toBe(true)
    const rooms = ['room-a', 'room-b', 'room-c']
    for (let i = 0; i < 12; i++) act(rooms[i % 3]!, 'place', i ? `rod-${i + 1}` : 'rod')
    for (const id of ['rods-a', 'rods-b', 'rods-c']) expect(session.isDone(id), id).toBe(true)
  })

  it('Multiply and divide: the groups must stay whole to the end', async () => {
    const { session, act } = await startLab('multiply-and-divide', 'fill-the-trays')
    const piece = (n: number) => (n > 1 ? `counters-${n}` : 'counters')
    for (let n = 1; n <= 12; n++) act(`tray-${Math.ceil(n / 4)}`, 'place', piece(n))
    for (const n of [1, 2, 3]) act('tray-4', 'place', piece(n))
    for (const n of [13, 14, 15]) act('tray-5', 'place', piece(n))
    act('tray-5', 'inspect')
    expect(session.result).toBeFalsy()
    expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(/Tray 1/) })
    for (const n of [16, 17, 18]) act('tray-1', 'place', piece(n))
    act('tray-5', 'inspect')
    expect(session.result).toBeTruthy()
  })

  it.each([
    ['multiply-and-divide', 'times-as-long', 'lay-two', 'card-2', 'strip-a', 'strip-d'],
    ['meet-the-fractions', 'measure-and-fit', 'place-long', 'card', 'strip-a', 'strip-c'],
    [
      'facts-from-texts',
      'one-balloon-two-reports',
      'put-count',
      'chart-number',
      'mina-crowd',
      'paper-crowd',
    ],
    ['facts-from-texts', 'one-balloon-two-reports', 'talk-first', 'chart-talk', 'talk-extra', 'talk-start'],
    ['matter-in-pieces', 'mystery-powder', 'decide', 'answer', 'is-salt', 'is-soda'],
  ])(
    '%s, %s: does not end while a wrong thing lies there (%s)',
    async (course, lab, step, place, wrong, right) => {
      const { session, act, upTo, attempt } = await startLab(course, lab)
      const steps = library.courses
        .get(course)!
        .labs.get(lab)!
        .stages.flatMap(({ steps }) => steps)
      upTo(step)
      act(place, 'place', wrong)
      expect(session.feedback?.kind).toBe('miss')
      act(place, 'place', right)
      for (const { id } of steps) if (!session.isDone(id)) attempt(id)
      expect(session.result).toBeFalsy()
      act(wrong, 'pick-up')
      for (const { id } of steps) if (!session.isDone(id)) attempt(id)
      expect(session.result, JSON.stringify(session.feedback)).toBeTruthy()
    },
  )

  it('does not point at the answer when finding it is the task', () => {
    for (const [course, lab] of [
      ['multiply-and-divide', 'times-as-long'],
      ['meet-the-fractions', 'measure-and-fit'],
      ['facts-from-texts', 'one-balloon-two-reports'],
    ])
      for (const step of library.courses
        .get(course!)!
        .labs.get(lab!)!
        .stages.flatMap(({ steps }) => steps))
        if (step.action === 'place') expect(step.find, step.id).toBe(true)
  })

  it('First circuits: two bulbs in one loop shine less than one bulb alone', async () => {
    const { world, session, upTo } = await startLab('first-circuits', 'light-the-bulb')
    upTo('off-again')
    expect(session.isDone('measure-two')).toBe(true)
    expect(world.value('bulb-two', 'current')).toBeLessThan(80)
    const { goal } = library.courses.get('first-circuits')!.labs.get('light-the-bulb')!
    expect(goal).toMatch(/dimmer than one bulb alone/)
  })
})

describe('the lab of Write to tell and to explain', () => {
  it('refuses weak, broken and stray cards, and takes the good ones in any order', async () => {
    const { session, act, attempt } = await startLab('write-to-tell', 'mend-the-report')
    for (const [chart, card] of [
      ['chart-start', 'hello'],
      ['chart-leaks', 'because'],
      ['chart-leaks', 'bike'],
      ['chart-end', 'the-end'],
      ['chart-rain', 'taps'],
    ]) {
      act(chart!, 'place', card)
      expect(session.feedback?.kind, card).toBe('miss')
    }
    for (const id of ['put-ending', 'put-taps', 'put-storm', 'put-topic', 'put-ring', 'put-barrels']) {
      attempt(id)
      expect(session.isDone(id), id).toBe(true)
    }
  })
})

describe('the lab of Weigh the claims', () => {
  it('takes the evidence in any order, and the judgment only at the end', async () => {
    const { session, act, attempt } = await startLab('weigh-the-claims', 'weigh-the-path')
    for (const [chart, card] of [
      ['chart-for', 'length'],
      ['chart-for', 'post'],
      ['chart-against', 'survey'],
    ]) {
      act(chart!, 'place', card)
      expect(session.feedback?.kind, card).toBe('miss')
    }
    for (const id of ['put-post', 'put-closed', 'put-survey', 'put-length', 'put-bus', 'put-count']) {
      expect(session.isDone('put-judgment')).toBe(false)
      attempt(id)
      expect(session.isDone(id), id).toBe(true)
    }
    act('chart-judge', 'place', 'too-much')
    expect(session.feedback?.text).toMatch(/both sides/)
    attempt('put-judgment')
    expect(session.isDone('put-judgment')).toBe(true)
  })
})

describe('the lab of How stories are made', () => {
  it('takes the scenes in any order, and tells the learner about a card left on a wrong place', async () => {
    const { session, act, attempt } = await startLab('how-stories-are-made', 'move-the-scenes')
    act('chart-one', 'place', 'past')
    expect(session.feedback).toMatchObject({ kind: 'miss' })
    for (const id of ['put-after', 'put-past', 'put-river', 'put-door', 'put-cross']) {
      attempt(id)
      expect(session.isDone(id), id).toBe(true)
    }
    act('chart-first', 'place', 'brave')
    expect(session.feedback?.text).toMatch(/what the reader knows earlier/)
    attempt('put-change')
    act('chart-bell', 'place', 'time')
    expect(session.feedback?.text).toMatch(/Read the words aloud/)
    attempt('put-words')
    // Two wrong cards still lie on charts.
    expect(session.result).toBeUndefined()
    act('brave', 'pick-up')
    act('time', 'pick-up')
    expect(session.result).toBeDefined()
  })
})

describe('the mail room of How we govern ourselves', () => {
  it('takes letters and steps in any order, and says what is wrong with a card in the wrong place', async () => {
    const { session, act, attempt } = await startLab('how-we-govern', 'the-mail-room')
    act('chart-town', 'place', 'coins')
    expect(session.feedback).toMatchObject({ kind: 'miss' })
    act('coins', 'pick-up')
    for (const id of ['put-coins', 'put-swing', 'put-doctor', 'put-whales', 'put-books', 'put-license']) {
      attempt(id)
      expect(session.isDone(id), id).toBe(true)
    }
    act('chart-first', 'place', 'hearing')
    expect(session.feedback?.text).toMatch(/has to send it in/)
    act('hearing', 'pick-up')
    for (const id of ['put-vote', 'put-petition', 'put-signs', 'put-hearing']) attempt(id)
    expect(session.result).toBeDefined()
  })
})

describe('the lab of Argue and research', () => {
  it('refuses weak cards, takes the rest in any order, and ends with the ending', async () => {
    const { session, act, attempt } = await startLab('argue-and-research', 'build-the-case')
    for (const [chart, card] of [
      ['chart-claim', 'what-it-is'],
      ['chart-use', 'fan-club'],
      ['chart-other', 'haters'],
      ['chart-answer', 'never'],
      ['chart-money', 'survey'],
    ]) {
      act(chart!, 'place', card)
      expect(session.feedback?.kind, card).toBe('miss')
    }
    for (const id of ['put-answer', 'put-use', 'put-claim', 'put-other', 'put-money']) {
      expect(session.isDone('put-end')).toBe(false)
      attempt(id)
      expect(session.isDone(id), id).toBe(true)
    }
    act('chart-end', 'place', 'famous')
    expect(session.feedback?.text).toMatch(/no new reason/)
    attempt('put-end')
    expect(session.isDone('put-end')).toBe(true)
  })
})

describe('the lab of Big numbers', () => {
  it('shares the blocks fairly, and takes only the right card for the order', async () => {
    const { session, upTo, attempt, act } = await startLab('big-numbers', 'school-store')
    upTo('trade')
    act('bank', 'place', 'flat-4')
    expect(session.isDone('trade')).toBe(true)
    upTo('fill-slip')
    act('slip', 'place', 'pens-82')
    expect(session.feedback?.text).toMatch(/8 × 4/)
    attempt('fill-slip')
    expect(session.isDone('fill-slip')).toBe(true)
  })
})

describe('labs whose right answer or limit was not kept (#1283)', () => {
  it('tells what is wrong with a biome that already has its number card', async () => {
    const { session, attempt, act } = await startLab('find-your-way', 'sort-the-biomes')
    attempt('place-place-one')
    act('tundra', 'place', 'place-two')
    expect(session.feedback).toMatchObject({
      kind: 'miss',
      text: expect.stringMatching(/rain and the temp/),
    })
  })

  it('notices a soup warmer that got too heavy after the last measurement', async () => {
    const { session, world, upTo, attempt, act } = await startLab(
      'materials-and-heat-by-design',
      'the-soup-warmer',
    )
    upTo('check-design')
    act('pot', 'place', 'wool-wrap')
    attempt('check-design')
    expect(session.isDone('check-design')).toBe(false)
    expect(session.feedback?.text).toMatch(/19 g together/)
    act('wool-wrap', 'pick-up')
    world.perform('put-back:wool-wrap')
    attempt('check-design')
    expect(session.result?.passed).toBe(true)
  })
})

describe('the lab of Factors, patterns and order', () => {
  it('refuses a number that is no factor, and wants the towers in order', async () => {
    const { session, upTo, attempt, act } = await startLab('patterns-and-order', 'tiles-and-towers')
    for (const id of ['b-rows', 'b-columns']) {
      attempt(id)
      session.check()
    }
    expect(session.feedback?.kind).not.toBe('miss')
    expect([session.isDone('a-columns'), session.isDone('b-columns')]).toEqual([false, true])
    upTo('factor-1')
    act('factors', 'place', 'n8')
    expect(session.feedback?.kind).toBe('miss')
    for (const id of ['factor-4', 'factor-12', 'factor-3', 'factor-1', 'factor-6', 'factor-2']) attempt(id)
    expect(session.isDone('factor-2')).toBe(true)
    expect(session.isDone('tower-1')).toBe(false)
    for (const id of ['tower-1', 'tower-2', 'tower-3', 'tower-4']) attempt(id)
    expect(session.isDone('tower-4')).toBe(true)
  })
})

describe('the lab of Equal groups', () => {
  it('sees a button that was moved to another box afterward', async () => {
    const { session, world, upTo, attempt, act } = await startLab('equal-groups', 'pack-the-boxes')
    upTo('write-double')
    const button = world.things.find(({ id }) => {
      const place = world.placeOf(id)
      return place.at === 'on' && place.id === 'box-2'
    })!.id
    act(button, 'pick-up')
    act('box-3', 'place', button)
    attempt('write-double')
    expect(session.result).toBeFalsy()
    expect(session.isDone('pack-two')).toBe(false)
    act(button, 'pick-up')
    act('box-2', 'place', button)
    expect(session.result).toBeTruthy()
  })

  it('sees a marker that was moved while the sums were written', async () => {
    const { session, world, upTo, attempt } = await startLab('equal-groups', 'pack-the-boxes')
    upTo('write-double')
    world.pointAt('line')
    world.set('line', 'at', 20)
    attempt('write-double')
    expect(session.result).toBeFalsy()
    expect(session.isDone('jump-fives')).toBe(false)
    attempt('jump-fives')
    session.check()
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Shapes around us', () => {
  it('takes the cube as a solid shape, and not as a flat one', async () => {
    const { session, world, upTo, attempt, act } = await startLab('shapes-around-us', 'the-shape-table')
    upTo('sort-triangle')
    act('cube', 'pick-up')
    act('flat-tray', 'place', 'cube')
    expect(session.feedback).toMatchObject({ kind: 'miss' })
    expect(session.isDone('sort-cube')).toBe(false)
    act('cube', 'pick-up')
    act('solid-tray', 'place', 'cube')
    expect(session.isDone('sort-cube')).toBe(true)
    for (const shape of ['triangle', 'cone', 'circle', 'cylinder', 'hexagon', 'sphere'])
      attempt(`sort-${shape}`)
    expect(world.placeOf('cube')).toMatchObject({ at: 'on', id: 'solid-tray' })
    attempt('cover-strip')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of My place', () => {
  it('takes the trees and the rain garden in the park as right', async () => {
    for (const part of ['street-park', 'street-trees', 'street-rain-garden']) {
      const { session, act } = await startLab('my-place', 'map-a-town')
      act('street-river', 'inspect')
      expect(session.isDone('find-park')).toBe(false)
      act(part, 'inspect')
      expect(session.isDone('find-park'), part).toBe(true)
    }
  })
})

describe('the clues of the town map', () => {
  it.each([
    ['shop', 'down', 1, 3],
    ['shop', 'down', 2, 3],
    ['school', 'across', 1, 3],
    ['school', 'across', 2, 3],
    ['park', 'down', 2, 1],
    ['house', 'across', 2, 1],
  ] as const)('does not end with the %s at %s %i', async (piece, setting, wrong, right) => {
    const { session, world, upTo, act } = await startLab('my-place', 'map-a-town')
    upTo('look-map')
    expect(world.value(piece, setting)).toBe(right)
    world.set(piece, setting, wrong)
    act('town', 'inspect')
    expect(session.result).toBeFalsy()
    world.set(piece, setting, right)
    act('town', 'inspect')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of How long, what time, how much', () => {
  it.each([
    ['clock', 'minute', 40, 25, 'set-minutes'],
    ['clock', 'hour', 3, 8, 'set-hour'],
    ['line', 'at', 7, 5, 'how-much-longer'],
  ] as const)('does not end with the %s at %s %i', async (thing, setting, wrong, right, step) => {
    const { session, world, upTo, attempt } = await startLab('how-long-what-time', 'measure-and-pay')
    upTo('pay-penny')
    world.set(thing, setting, wrong)
    attempt('pay-penny')
    expect(session.result).toBeFalsy()
    expect(session.isDone(step)).toBe(false)
    world.set(thing, setting, right)
    session.check()
    expect(session.result).toBeTruthy()
  })

  it('looks at the minutes again when they are moved before the hour is set', async () => {
    const { session, world, upTo, attempt } = await startLab('how-long-what-time', 'measure-and-pay')
    upTo('set-hour')
    world.set('clock', 'minute', 40)
    for (const id of ['set-hour', 'pay-quarter', 'pay-dime', 'pay-nickel', 'pay-penny']) attempt(id)
    expect(session.result).toBeFalsy()
  })
})

describe('the lab of Tens and ones', () => {
  it('does not end with a block too many on the first mat', async () => {
    const { session, world, upTo, attempt, act } = await startLab('tens-and-ones', 'build-numbers')
    upTo('answer-ones')
    const spare = world.things.find(
      ({ id, equipment, values }) =>
        equipment === 'base-ten' && values?.cubes === 10 && world.placeOf(id).at === 'home',
    )!.id
    act(spare, 'pick-up')
    act('first-mat', 'place', spare)
    attempt('answer-ones')
    expect(session.result).toBeFalsy()
    act(spare, 'pick-up')
    if (world.held) world.perform(`put-back:${spare}`)
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Tell me a story', () => {
  it('takes the animals in any order, and nothing else', async () => {
    const { session, upTo, act } = await startLab('tell-me-a-story', 'stories-in-order')
    upTo('fit-pig')
    act('animal-book', 'place', 'key')
    expect(session.feedback?.kind).toBe('miss')
    act('key', 'pick-up')
    for (const animal of ['snake', 'pig', 'duck']) act('animal-book', 'place', animal)
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Count with me', () => {
  it('does not end while a counter that was taken away is missing', async () => {
    const { session, world, upTo, attempt, act } = await startLab('count-with-me', 'fill-the-cards')
    upTo('six-tens')
    const onCard = (card: string) =>
      world.things.filter(({ id }) => {
        const place = world.placeOf(id)
        return place.at === 'on' && place.id === card
      })
    expect(['card-a', 'card-b', 'card-c'].map((card) => onCard(card).length)).toEqual([4, 6, 11])
    const counter = onCard('card-c')[0]!.id
    act(counter, 'pick-up')
    attempt('six-tens')
    session.check()
    expect(session.result).toBeFalsy()
    expect(session.isDone('fill-eleven')).toBe(false)
    act('card-c', 'place', counter)
    session.check()
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Decimals', () => {
  it('is not fooled by more digits, and takes the exact price only', async () => {
    const { session, upTo, attempt, act } = await startLab('decimals', 'market-stall')
    act('heaviest', 'place', 'bag-605')
    expect(session.feedback?.kind).toBe('miss')
    act('bag-605', 'pick-up')
    upTo('pay-bills')
    for (const id of ['pay-quarters', 'pay-bills']) attempt(id)
    act('money-mat', 'place', 'dime')
    expect(session.isDone('pay-nickel')).toBe(false)
    act('dime', 'pick-up')
    act('dime', 'place')
    act('scale-mat', 'place', 'hundredth-6')
    attempt('pay-nickel')
    expect(session.isDone('pay-nickel')).toBe(true)
    // One small cube too many lies on the scale mat, so the lab does not end yet.
    expect(session.result).toBeFalsy()
    act('hundredth-6', 'pick-up')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Area, perimeter and volume', () => {
  it('wants the rug with the most room, and the volume of both boxes', async () => {
    const { session, upTo, attempt, act } = await startLab('measure-the-room', 'plan-the-room')
    upTo('strip-length')
    act('strip', 'place', 'm12')
    expect(session.feedback?.kind).toBe('miss')
    act('m12', 'pick-up')
    upTo('rug-columns')
    expect(session.isDone('strip-length')).toBe(true)
    expect(session.isDone('rug-columns')).toBe(false)
    attempt('rug-columns')
    session.check()
    upTo('both-boxes')
    act('both', 'place', 'c32')
    expect(session.feedback?.kind).toBe('miss')
    act('c32', 'pick-up')
    attempt('both-boxes')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Angles, shapes and grids', () => {
  it('tells the triangles apart, and takes the corners of a rectangle only', async () => {
    const { session, upTo, attempt, act } = await startLab('angles-and-grids', 'plan-a-garden')
    act('clock-1', 'inspect')
    expect(session.isDone('look-1')).toBe(false)
    upTo('put-right')
    expect([session.isDone('look-1'), session.isDone('look-2')]).toEqual([true, true])
    act('right-chart', 'place', 't-obtuse')
    expect(session.feedback?.kind).toBe('miss')
    act('t-obtuse', 'pick-up')
    upTo('c-across')
    for (const id of ['d-up', 'c-up', 'c-across']) {
      attempt(id)
      session.check()
    }
    expect(['d-up', 'c-up', 'c-across'].map((id) => session.isDone(id))).toEqual([true, true, true])
    expect(session.result).toBeFalsy()
    attempt('d-across')
    session.check()
    expect(session.result).toBeFalsy()
    attempt('look-garden')
    // The clocks were set once more above, so they have to be looked at again.
    expect(session.result).toBeFalsy()
    for (const id of ['look-1', 'look-2']) attempt(id)
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of How living things work', () => {
  it('wants the leaf under the microscope, and the one animal that feeds the frogs', async () => {
    const { session, world, upTo, attempt, act } = await startLab('living-things-work', 'leaf-and-meadow')
    const choose = (property: string, value: string) => {
      world.pointAt('meadow')
      const next = world
        .actionsFor('meadow')
        .find(({ deed }) => deed.property === property && deed.value === value)
      world.perform(next!.id)
    }
    act('scope', 'place', 'onion-slide')
    expect(session.isDone('put-slide')).toBe(false)
    act('onion-slide', 'pick-up')
    upTo('hungry-frogs')
    choose('mice', 'gone')
    session.check()
    expect(session.isDone('hungry-frogs')).toBe(false)
    choose('mice', 'there')
    attempt('hungry-frogs')
    session.check()
    expect(world.value('meadow', 'frogs-level')).toBe(0)
    upTo('no-hunter')
    attempt('no-hunter')
    session.check()
    expect(world.value('meadow', 'frogs-level')).toBeGreaterThan(50)
    // Another animal is missing, too.
    choose('hawks', 'gone')
    act('meadow', 'inspect')
    expect(session.isDone('look-meadow')).toBe(false)
    choose('hawks', 'there')
    act('meadow', 'inspect')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of The changing Earth', () => {
  it('washes less sand away with plants, and turns Earth halfway around the Sun', async () => {
    const { session, world, upTo, attempt } = await startLab('changing-earth', 'rain-sand-and-stars')
    const settle = (step: string) => {
      attempt(step)
      session.check()
      expect(session.isDone(step), step).toBe(true)
    }
    const refuses = (step: string, text: RegExp) => {
      attempt(step)
      expect(session.isDone(step), step).toBe(false)
      expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(text) })
    }
    const choose = (thing: string, value: string) => {
      const next = world.actionsFor(thing).find(({ id }) => id.includes(`.${value}:`))
      expect(next, value).toBeDefined()
      world.perform(next!.id)
    }
    upTo('wet-air')
    expect(world.value('air', 'sky')).toBe('clear')
    settle('wet-air')
    world.set('air', 'temperature', 40)
    refuses('see-rain', /28 °C/)
    world.set('air', 'temperature', 28)
    settle('see-rain')
    expect(world.value('air', 'fallen')).toBeGreaterThan(0)
    // Another ground or slope loses other grams, so it does not count as the run over bare sand.
    choose('stream', 'plants')
    world.set('stream', 'slope', 10)
    settle('bare-run')
    refuses('read-bare', /not bare sand/)
    choose('stream', 'bare-sand')
    refuses('read-bare', /slope should be 4/)
    world.set('stream', 'slope', 4)
    settle('read-bare')
    const bare = world.value('stream', 'eroded') as number
    settle('hold-sand')
    world.set('stream', 'minutes', 5)
    refuses('read-plants', /10 minutes/)
    world.set('stream', 'minutes', 10)
    settle('read-plants')
    expect(world.value('stream', 'eroded')).toBeLessThan(bare / 2)
    settle('storm')
    choose('stream', 'bare-sand')
    refuses('read-storm', /holds the sand better/)
    choose('stream', 'plants')
    settle('read-storm')
    expect(world.value('stream', 'eroded')).toBeLessThan(bare)
    expect(world.value('sky', 'season')).toBe('winter')
    settle('half-year')
    expect(world.value('sky', 'season')).toBe('summer')
    settle('full-year')
    expect(world.value('sky', 'season')).toBe('winter')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Forces and magnets', () => {
  it('wants a box that stays still, a metal the magnet leaves alone, and a fast blue cart', async () => {
    const { session, world, upTo, attempt, act } = await startLab('forces-and-magnets', 'push-pull-crash')
    const settle = (step: string) => {
      attempt(step)
      session.check()
      expect(session.isDone(step), step).toBe(true)
    }
    const refuses = (step: string, text: RegExp) => {
      attempt(step)
      expect(session.isDone(step), step).toBe(false)
      expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(text) })
    }
    const ground = (value: string) => {
      const next = world.actionsFor('box').find(({ id }) => id.includes(`.${value}:`))
      expect(next, value).toBeDefined()
      world.perform(next!.id)
    }
    world.set('box', 'from-left', 10)
    settle('push-right')
    refuses('see-left', /no push from the left/)
    world.set('box', 'from-left', 0)
    settle('see-left')
    expect(world.value('box', 'moves')).toBe('left')
    world.set('box', 'from-left', 4)
    session.check()
    expect(session.isDone('balance')).toBe(false)
    settle('balance')
    world.set('box', 'from-right', 8)
    refuses('see-still', /should be 6 newtons/)
    world.set('box', 'from-right', 6)
    // Rough ground holds the box still although one push is stronger.
    ground('rough-wood')
    world.set('box', 'from-left', 3)
    expect(world.value('box', 'moves')).toBe('no')
    refuses('see-still', /back to ice/)
    ground('ice')
    refuses('see-still', /equally strong/)
    world.set('box', 'from-left', 6)
    settle('see-still')
    expect(world.value('box', 'moves')).toBe('no')
    // The push from the left is in range, but the box goes to the left.
    world.set('box', 'from-right', 10)
    world.set('box', 'from-left', 7)
    session.check()
    expect(session.isDone('to-the-right')).toBe(true)
    expect(world.value('box', 'moves')).toBe('left')
    refuses('see-right', /should be 6 newtons/)
    world.set('box', 'from-right', 6)
    settle('see-right')
    expect(world.value('box', 'moves')).toBe('right')
    act('tester', 'place', 'plastic')
    expect(session.isDone('not-pulled')).toBe(false)
    act('plastic', 'pick-up')
    upTo('pulled')
    expect(world.value('tester', 'clings')).toBe(false)
    attempt('pulled')
    expect(world.value('tester', 'clings')).toBe(true)
    expect(world.value('magnets', 'pulls')).toBe(true)
    settle('apart')
    expect(world.value('magnets', 'pulls')).toBe(false)
    settle('closer')
    // Magnets that pull each other are not the push that the goal asks for.
    const turn = (way: string) => world.perform(`choose.facing.${way}:magnets`)
    turn('south')
    refuses('see-push', /pull each other again/)
    turn('north')
    settle('see-push')
    world.set('carts', 'mass-1', 2)
    settle('slow-cart')
    refuses('see-slow', /red cart should have a mass of 1 kg/)
    world.set('carts', 'mass-1', 1)
    settle('see-slow')
    expect(world.value('carts', 'after-2')).toBe(0.5)
    world.set('carts', 'mass-1', 2)
    settle('fast-cart')
    expect(world.value('carts', 'after-2')).not.toBe(2)
    refuses('see-fast', /red cart should have a mass of 1 kg/)
    world.set('carts', 'mass-1', 1)
    settle('see-fast')
    expect(world.value('carts', 'after-2')).toBe(2)
    settle('clay')
    expect(world.value('carts', 'after-2')).toBe(1)
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of First circuits', () => {
  it('shares the current of one loop, and gives each bulb its own when the learner improves it', async () => {
    const { session, world, upTo, attempt } = await startLab('first-circuits', 'light-the-bulb')
    upTo('measure-twelve')
    expect(world.value('bulb-one', 'current')).toBeCloseTo(80)
    upTo('measure-two')
    expect(world.value('bulb-two', 'current')).toBeCloseTo(40)
    // The supply was turned down, so the reading does not count.
    world.set('supply', 'voltage', 6)
    attempt('measure-two')
    expect(session.isDone('measure-two')).toBe(false)
    world.set('supply', 'voltage', 12)
    attempt('measure-two')
    expect(session.isDone('measure-two')).toBe(true)
    upTo('measure-three')
    expect(world.value('bulb-two', 'current')).toBeCloseTo(80)
  })

  it('counts a careful learner’s tests as right, and wants the right name for each bar', async () => {
    const { session, world, upTo, attempt, act } = await startLab('first-circuits', 'light-the-bulb')
    upTo('out-a')
    expect([world.value('tester', 'lit'), world.value('tester', 'clings')]).toEqual([true, false])
    upTo('name-a')
    act('iron-tray', 'place', 'bar-a')
    expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(/three clues/) })
    for (const bar of ['d', 'b', 'a', 'c']) {
      attempt(`name-${bar}`)
      expect(session.isDone(`name-${bar}`), bar).toBe(true)
    }
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Ratios and percent', () => {
  it('takes the right mix only, and does not end with a bill too many on the mat', async () => {
    const { session, upTo, attempt, act } = await startLab('ratios-and-percent', 'drink-stand')
    upTo('choose-pack')
    act('best', 'place', 'pack-60')
    expect(session.feedback).toMatchObject({ kind: 'miss' })
    act('pack-60', 'pick-up')
    upTo('mark-percent')
    act('line', 'set')
    expect(session.isDone('mark-percent')).toBe(false)
    upTo('give-tens')
    for (const id of ['give-ones', 'give-five']) attempt(id)
    act('money-mat', 'place', 'one-3')
    attempt('give-tens')
    expect(session.isDone('give-tens')).toBe(true)
    expect(session.result).toBeFalsy()
    act('one-3', 'pick-up')
  })
})

describe('the lab of Proportions at work', () => {
  it('sends back a room of the right area with wrong walls, and paint that costs too much with tax', async () => {
    const { session, world, upTo, attempt, act } = await startLab('proportions-at-work', 'plan-a-clubroom')
    upTo('draw-area')
    // The same area, but one wall leans.
    drawCorners(world, 'graph', [
      [0, 0],
      [7, 0],
      [9, 5],
      [2, 5],
    ])
    session.check()
    expect(session.isDone('draw-area')).toBe(true)
    session.check()
    expect(session.isDone('draw-walls')).toBe(false)
    drawCorners(world, 'graph', CORNERS['draw-area']!)
    session.check()
    expect(session.isDone('draw-walls')).toBe(true)
    // Both numbers must fit at the same time: a square of 6 by 6 has the right distance around, too.
    drawCorners(world, 'graph', [
      [0, 0],
      [6, 0],
      [6, 6],
      [0, 6],
    ])
    act('graph', 'inspect')
    expect(session.isDone('draw-ready')).toBe(false)
    drawCorners(world, 'graph', CORNERS['draw-area']!)
    act('graph', 'inspect')
    expect(session.isDone('draw-ready')).toBe(true)
    for (const id of ['floor-area', 'floor-full', 'floor-price']) attempt(id)
    act('buy', 'place', 'paint-b')
    expect(session.feedback).toMatchObject({ kind: 'miss' })
    act('paint-b', 'pick-up')
    attempt('choose-paint')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Below zero', () => {
  it('is not fooled by the biggest number behind a minus sign, or by a day just above zero', async () => {
    const { session, upTo, attempt, act } = await startLab('below-zero', 'ice-station')
    upTo('find-coldest')
    act('coldest', 'place', 'mon')
    expect(session.feedback).toMatchObject({ kind: 'miss' })
    act('mon', 'pick-up')
    act('near', 'place', 'fri')
    expect(session.feedback).toMatchObject({ kind: 'miss' })
    act('fri', 'pick-up')
    for (const id of ['find-near', 'find-coldest']) attempt(id)
    expect(session.isDone('find-near')).toBe(true)
    upTo('cut-ice')
    attempt('cut-ice')
    expect(session.result).toBeTruthy()
  })
})

describe('unsafe moves in the trades labs', () => {
  it.each(['walk-the-shop', 'cut-in-order'])(
    'stops a hand on the switch of the big saw in %s',
    async (lab) => {
      const { session, act } = await startLab('workshop-start', lab)
      act('glasses', 'wear')
      act('big-saw', 'switch-on')
      expect(session.alarm?.name).toBe('Switching on the band saw')
    },
  )

  it.each([
    ['walk-the-shop', 'power', 'Switching the breaker'],
    ['walk-the-shop', 'welder', 'Switching on the welder'],
    ['cut-in-order', 'power', 'Switching the breaker'],
    ['cut-in-order', 'welder', 'Switching on the welder'],
  ])('stops a hand in %s on the switch of: %s', async (lab, target, name) => {
    const { session, act } = await startLab('workshop-start', lab)
    for (const gear of ['glasses', 'welding-helmet', 'welding-jacket', 'welding-gloves']) act(gear, 'wear')
    act(target, 'switch-on')
    expect(session.alarm?.name).toBe(name)
  })

  it('does not cut when the glasses are off again', async () => {
    const { session, upTo, attempt, act } = await startLab('workshop-start', 'cut-in-order')
    upTo('saw-board')
    act('glasses', 'place')
    attempt('saw-board')
    expect(session.isDone('saw-board')).toBe(false)
    act('glasses', 'wear')
    attempt('saw-board')
    expect(session.isDone('saw-board')).toBe(true)
  })

  it('stops a hand saw that nobody checked', async () => {
    const { session, attempt } = await startLab('workshop-start', 'cut-in-order')
    attempt('glasses-on')
    attempt('saw-board')
    expect(session.alarm?.name).toBe('Using a saw you did not check')
  })

  it('stops the hand saw on a loose board', async () => {
    const { session, upTo, attempt } = await startLab('workshop-start', 'cut-in-order')
    upTo('hold-board')
    attempt('saw-board')
    expect(session.alarm?.name).toBe('Sawing a loose board')
  })

  it.each(['side-two', 'end-one', 'end-two'])(
    'stops the hammer on %s while the boards lie loose',
    async (board) => {
      const { session, attempt, act } = await startLab('measure-and-build', 'build-a-box')
      attempt('glasses-on')
      attempt('check-hammer')
      expect(session.alarm).toBeFalsy()
      act(board, 'use', 'hammer-tool')
      expect(session.alarm?.name).toBe('Hammering on a board that can move')
    },
  )

  it.each(['speed-bead', 'distance-bead', 'angle-bead'])(
    'stops %s when the extractor is off again',
    async (bead) => {
      const { session, upTo, attempt, act } = await startLab('first-weld', 'three-beads')
      upTo(bead)
      act('extractor', 'switch-off')
      attempt(bead)
      expect(session.alarm?.name).toBe('Welding without fume extraction')
    },
  )

  it('stops a hand that reaches for plates that were just welded', async () => {
    const { session, upTo, act } = await startLab('first-weld', 'three-beads')
    upTo('set-distance')
    act('speed-plate', 'pick-up')
    expect(session.alarm?.name).toBe('Picking up steel that can be hot')
  })

  it.each([
    ['wire-an-outlet', 'connect-outlet'],
    ['wire-an-outlet', 'place-hot'],
    ['wire-an-outlet', 'place-neutral'],
    ['wire-an-outlet', 'place-ground'],
    ['wire-an-outlet', 'tighten'],
    ['switch-a-light', 'connect-lamp'],
    ['switch-a-light', 'connect-switch'],
    ['switch-a-light', 'choose-wire'],
    ['switch-a-light', 'tighten'],
  ])('stops the wiring in %s at %s when the lock is off', async (lab, step) => {
    const { session, upTo, attempt, act } = await startLab('wire-a-light', lab)
    upTo(step)
    act('lock', 'pick-up')
    attempt(step)
    expect(session.alarm?.name).toBe('Work without your lock on the breaker')
  })

  it.each([
    ['wire-an-outlet', 'connect-outlet'],
    ['switch-a-light', 'connect-lamp'],
  ])('stops the wiring in %s on a board that nobody tested', async (lab, step) => {
    const { session, upTo, attempt } = await startLab('wire-a-light', lab)
    upTo('prove-dead')
    attempt(step)
    expect(session.alarm?.name).toBe('Work on a board that nobody tested')
  })

  it.each([
    ['prove-it-dead', 'see-live'],
    ['prove-it-dead', 'meter-still-works'],
    ['wire-an-outlet', 'test-neutral'],
    ['switch-a-light', 'test-live'],
  ])('stops a live test in %s at %s without glasses', async (lab, step) => {
    const { session, upTo, attempt, act } = await startLab('wire-a-light', lab)
    upTo(step)
    act('glasses', 'place')
    attempt(step)
    expect(session.alarm?.name).toBe('Measure live parts without safety glasses')
  })

  it('does not take 0 volts as proof while the breaker is off', async () => {
    const { session, upTo, attempt, act } = await startLab('wire-a-light', 'switch-a-light')
    upTo('holder-dead')
    act('panel', 'switch-off')
    attempt('holder-dead')
    expect(session.isDone('holder-dead')).toBe(false)
    act('panel', 'switch-on')
    attempt('holder-dead')
    expect(session.isDone('holder-dead')).toBe(true)
  })
})

describe('the lab of Light and waves', () => {
  it('brings the crests closer without a change of height, and bounces light off at the same slant', async () => {
    const { session, world, upTo, attempt } = await startLab('light-and-waves', 'signal-in-the-dark')
    upTo('closer')
    const before = world.value('spring', 'wavelength')
    attempt('closer')
    expect(session.isDone('closer')).toBe(true)
    expect(before).toBeGreaterThan(0.5)
    expect(world.value('spring', 'wavelength')).toBeCloseTo(0.5)
    expect(world.value('spring', 'amplitude')).toBe(10)
    const turn = (thing: string, value: string) => {
      world.pointAt(thing)
      world.perform(world.actionsFor(thing).find(({ deed }) => deed.value === value)!.id)
    }
    // With a tight spring or another surface, the numbers do not count.
    turn('spring', 'tight')
    attempt('look-spring')
    expect(session.isDone('look-spring')).toBe(false)
    turn('spring', 'loose')
    attempt('look-spring')
    attempt('bounce')
    turn('light', 'glass')
    attempt('look-ray')
    expect(session.isDone('look-ray')).toBe(false)
    turn('light', 'mirror')
    attempt('look-ray')
    expect(session.isDone('look-ray')).toBe(true)
  })

  it('takes the ideas in any order, and explains an idea on the wrong chart', async () => {
    const { session, upTo, attempt, act } = await startLab('light-and-waves', 'signal-in-the-dark')
    upTo('sort-sign')
    act('fits', 'place', 'sign')
    expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(/seen at night/) })
    for (const idea of ['bell', 'lantern', 'sign', 'spotlight', 'flashlight']) {
      attempt(`sort-${idea}`)
      expect(session.isDone(`sort-${idea}`), idea).toBe(true)
    }
    act('build', 'place', 'flashlight')
    expect(session.isDone('choose')).toBe(false)
    act('fits', 'place', 'flashlight')
    attempt('choose')
    expect(session.result).toBeTruthy()
  })
})

describe('the market day of Money, choices and trade', () => {
  it.each([
    ['pay-tens', 'five', 'money-mat'],
    ['choose-project', 'statue', 'taxes'],
    ['choose-loan', 'loan-hill', 'best-loan'],
  ])('sees a wrong thing at %s, and does not end while it lies there', async (step, wrong, place) => {
    const { session, upTo, attempt, act } = await startLab('money-and-trade', 'market-day')
    upTo(step)
    act(place, 'place', wrong)
    expect(session.feedback?.kind).toBe('miss')
    expect(session.isDone(step)).toBe(false)
    const all = ['pay-tens', 'pay-ones', 'choose-project', 'choose-loan']
    for (const id of all.slice(all.indexOf(step))) attempt(id)
    expect(session.isDone('choose-loan')).toBe(true)
    expect(session.result).toBeFalsy()
    act(wrong, 'pick-up')
    expect(session.result).toBeTruthy()
  })
})

describe('the lab of Places and people', () => {
  it('has pins on five climates, and by far the most large cities around the one in Asia', async () => {
    const { world, act } = await startLab('places-and-people', 'secret-places')
    const read = (pin: string) => {
      act(pin, 'inspect')
      return [world.value('globe', 'climate'), world.value('globe', 'cities')]
    }
    const readings = ['a', 'b', 'c', 'd', 'e', 'f'].map((pin) => read(`pin-${pin}`))
    expect(readings.map(([climate]) => climate)).toEqual([
      'tropical',
      'dry',
      'mild',
      'cold-winters',
      'polar',
      'sea',
    ])
    const cities = readings.map(([, near]) => Number(near))
    expect(cities[2]).toBeGreaterThan(10 * Math.max(...cities.filter((_, i) => i !== 2)))
  })

  it('explains a card on the wrong chart, and takes the cards in any order', async () => {
    const { session, upTo, attempt, act } = await startLab('places-and-people', 'secret-places')
    act('africa', 'place', 'card-a')
    expect(session.feedback).toMatchObject({
      kind: 'miss',
      text: expect.stringMatching(/Only the card of the pin/),
    })
    for (const pin of ['f', 'e', 'd', 'c', 'b', 'a']) attempt(`place-${pin}`)
    upTo('put-star')
    act('europe', 'place', 'star')
    expect(session.isDone('put-star')).toBe(false)
    attempt('put-star')
    expect(session.result).toBeTruthy()
  })
})

describe('the music desk of Make art and music', () => {
  it('takes the rhythm that was asked for, and wants an own tune that ends on C', async () => {
    const { session, world, upTo, attempt, act } = await startLab('art-and-music', 'music-desk')
    const lay = (row: string, ...ids: string[]) =>
      ids.forEach((id) => {
        world.perform(`pick-up:${id}`)
        world.perform(`receive:${row}`)
      })
    upTo('first-rhythm')
    // As many beats, but in another order.
    lay('rhythm-row', 'ta', 'titi', 'too')
    session.check()
    expect(session.feedback?.kind).toBe('miss')
    expect(session.isDone('first-rhythm')).toBe(false)
    upTo('own-tune')
    // The seven letters of the last tune still lie there.
    session.check()
    expect(session.isDone('own-tune')).toBe(false)
    attempt('own-tune')
    session.check()
    // A tune that ends on another note does not come home.
    act('home', 'place', 'd')
    expect(session.isDone('own-end')).toBe(false)
    act('d', 'pick-up')
    world.perform('put-back:d')
    attempt('own-end')
    expect(session.result).toBeTruthy()
  })
})

describe('the robot of How computers follow orders', () => {
  it('stops at the edge, and wants a short program at the end', async () => {
    const { session, world, upTo, attempt, act } = await startLab(
      'how-computers-follow-orders',
      'robot-grid',
    )
    // The fixed program does not show the bug.
    layProgram(world, 'robot-board', PROGRAMS['fix-bug']!)
    act('robot-board', 'switch-on')
    expect(session.isDone('see-bug')).toBe(false)
    attempt('see-bug')
    expect(session.isDone('see-bug')).toBe(true)
    // The short program is for the last task.
    upTo('reach-goal')
    layProgram(world, 'robot-board', PROGRAMS['short-program']!)
    act('robot-board', 'switch-on')
    expect(session.isDone('reach-goal')).toBe(false)
    attempt('reach-goal')
    // Seven blocks reach the goal as well, but that is one too many.
    layProgram(world, 'robot-board', PROGRAMS['reach-goal']!)
    act('robot-board', 'switch-on')
    expect(session.isDone('short-program')).toBe(false)
    attempt('short-program')
    expect(session.result).toBeTruthy()
  })
})

describe('the lathe of Measure to a thousandth', () => {
  const lab = () => startLab('measure-to-a-thousandth', 'from-bar-to-pin')

  it('does not start without glasses or with the guard up', async () => {
    const { session, world, upTo, act } = await lab()
    upTo('glasses-on')
    act('machine', 'switch-on')
    expect(session.alarm?.name).toBe('Switching on the lathe without safety glasses')
    session.goOn()
    act('glasses', 'wear')
    act('machine', 'switch-on')
    expect(session.alarm?.name).toBe('Switching on the lathe with the guard up')
    expect(world.value('machine', 'on')).toBe(false)
  })

  it('stops a hand that measures the bar while it spins', async () => {
    const { session, upTo, attempt } = await lab()
    upTo('lathe-off')
    attempt('check-bar')
    expect(session.alarm?.name).toBe('Measuring a bar that may still turn')
    expect(session.isDone('check-bar')).toBe(false)
  })
})

describe('the car of Find the fault', () => {
  const lab = () => startLab('find-the-fault', 'it-only-clicks')

  it('stops hands on the battery without glasses, gloves or with the key on', async () => {
    const { session, world, upTo, act } = await lab()
    upTo('key-off')
    act('glasses', 'place')
    if (world.held) world.perform(`put-back:${world.held}`)
    // The brush stays on the board until the glasses are on
    expect(world.perform('pick-up:brush')).toMatchObject({ done: false, unsafe: true })
    act('glasses', 'wear')
    act('battery', 'use', 'brush')
    expect(session.alarm?.name).toBe('Working on the battery with the key on')
    session.goOn()
    act('key', 'switch-off')
    act('battery', 'use', 'brush')
    expect(session.alarm?.name).toBe('Brushing the battery posts without gloves')
    expect(world.value('battery', 'corroded')).toBe(1)
  })

  it('does not take the charger for the brush', async () => {
    const { session, upTo, act } = await lab()
    upTo('mend')
    act('battery', 'use', 'charger')
    expect(session.isDone('mend')).toBe(false)
  })
})

describe('the shed of Frame a wall', () => {
  const lab = () => startLab('frame-a-wall', 'a-wall-for-the-shed')

  it('does not take the closer spacing for the largest one', async () => {
    const { session, world, upTo, act } = await lab()
    upTo('spacing')
    act('frame', 'inspect')
    world.set('frame', 'spacing', 16)
    session.check()
    expect(session.isDone('spacing')).toBe(false)
    world.set('frame', 'spacing', 24)
    session.check()
    expect(session.isDone('spacing')).toBe(true)
  })

  it('stops a drill without glasses, or one that nobody has looked at', async () => {
    const { session, world, upTo, act } = await lab()
    upTo('glasses-on')
    if (world.held) world.perform(`put-back:${world.held}`)
    expect(world.perform('pick-up:drill')).toMatchObject({ done: false, unsafe: true })
    act('glasses', 'wear')
    act('frame', 'use', 'drill')
    expect(session.alarm?.name).toBe('Using a drill that you did not check')
    expect(world.value('frame', 'fastened')).not.toBe(true)
  })
})

describe('the workshop of Cut, drill and join', () => {
  it.each(
    ['build-a-planter-box', 'frame-for-a-playhouse'].flatMap((lab) => [
      [lab, 'big-saw', 'Switching on the band saw'],
      [lab, 'power', 'Switching the breaker'],
      [lab, 'welder', 'Switching on the welder'],
    ]),
  )('stops a hand in %s on the switch of: %s', async (lab, target, name) => {
    const { session, act } = await startLab('cut-drill-join', lab)
    for (const gear of ['glasses', 'welding-helmet', 'welding-jacket', 'welding-gloves']) act(gear, 'wear')
    act(target, 'switch-on')
    expect(session.alarm?.name).toBe(name)
  })

  it('does not take screws in a frame that leans again', async () => {
    const { session, world, upTo, attempt } = await startLab('cut-drill-join', 'frame-for-a-playhouse')
    upTo('drive-screws')
    world.set('frame', 'lean', 2)
    attempt('drive-screws')
    expect(session.isDone('drive-screws')).toBe(false)
    // The drill takes the screws out again. Then the frame can be made square
    attempt('drive-screws')
    world.set('frame', 'lean', 0)
    attempt('drive-screws')
    expect(session.isDone('drive-screws')).toBe(true)
  })
})

describe('the room of Plan and wire a room', () => {
  const lab = () => startLab('plan-and-wire-a-room', 'power-for-a-room')

  it('stops work in the box without a lock, or before the board was proved dead', async () => {
    const { session, upTo, attempt } = await lab()
    upTo('lock-on')
    attempt('connect-window')
    expect(session.alarm?.name).toBe('Working without your lock on the breaker')
    const later = await lab()
    later.upTo('prove-dead')
    later.attempt('connect-window')
    expect(later.session.alarm?.name).toBe('Working on a board that nobody tested')
  })

  it('does not take a lamp with its switch in the neutral wire', async () => {
    const { session, world, upTo, attempt } = await lab()
    upTo('choose-wire')
    world.pointAt('switch')
    const wrong = world.actionsFor('switch').find(({ deed }) => 'value' in deed && deed.value === 'neutral')
    world.perform(wrong!.id)
    session.check()
    expect(session.isDone('choose-wire')).toBe(false)
    attempt('choose-wire')
    expect(session.isDone('choose-wire')).toBe(true)
  })
})

describe('the room of Weld a square frame', () => {
  const lab = () => startLab('weld-a-square-frame', 'four-corners')

  it('stops the welder without a helmet, clean air or a fire check', async () => {
    const { session, upTo, attempt } = await lab()
    upTo('wear-glasses')
    attempt('machine-on')
    expect(session.alarm).toBeDefined()
    const ready = await lab()
    ready.upTo('hood-on')
    ready.attempt('machine-on')
    expect(ready.session.alarm?.name).toBe('Welding without fume extraction')
  })

  it('asks for the corner across after the first one', async () => {
    const { session, upTo, attempt } = await lab()
    upTo('bead-second')
    attempt('bead-third')
    expect(session.isDone('bead-second')).toBe(false)
    attempt('bead-second')
    expect(session.isDone('bead-second')).toBe(true)
  })
})

describe('the room of Look after a car', () => {
  const lab = () => startLab('look-after-a-car', 'by-the-card')

  it.each([
    ['Working on a wheel without safety glasses', 'glasses-on', 'loosen'],
    ['Working on a lifted car that nobody looked at', 'look-car', 'loosen'],
    ['Tightening without the right number', 'set-torque', 'tighten'],
  ])('stops the learner: %s', async (name, missing, tried) => {
    const { session, upTo, attempt } = await lab()
    upTo(missing)
    attempt(tried)
    // The room has a rule of its own for the glasses, which comes first when the wrench is picked up.
    if (session.alarm) expect(session.alarm.name).toBe(name)
    expect(session.isDone(tried)).toBe(false)
  })
})

describe('the room of Pipes that hold', () => {
  const lab = () => startLab('pipes-that-hold', 'a-line-that-holds')

  it.each([
    ['Cutting a pipe without safety glasses', 'glasses-on', 'cut-pipe'],
    ['Joining a pipe with a sharp edge', 'smooth-pipe', 'join-long'],
    ['Water on before the pipe is in all the way', 'push-long', 'open-valve'],
    ['Water on before the short pipe is in all the way', 'push-short', 'open-valve'],
  ])('stops the learner: %s', async (name, missing, tried) => {
    const { session, upTo, attempt } = await lab()
    upTo(missing)
    attempt(tried)
    // The room has rules of its own for the glasses and for an open end, which can come first.
    if (session.alarm) expect(session.alarm.name).toBe(name)
    expect(session.isDone(tried)).toBe(false)
  })
})

describe('the room of Heat and cool a room', () => {
  const lab = () => startLab('heat-and-cool-a-room', 'the-room-that-stays-warm')

  it.each([
    ['Working at the outdoor unit without safety glasses', 'glasses-on', 'gauges-first'],
    ['Working at the outdoor unit without gloves', 'gloves-on', 'gauges-first'],
    ['Cleaning the outdoor unit with the power on', 'cut-power', 'brush-fins'],
    ['Cleaning before you know that it stands still', 'see-still', 'brush-fins'],
    ['Opening the filter slot while the fan runs', 'stop-fan', 'change-filter'],
  ])('stops the learner: %s', async (name, missing, tried) => {
    const { session, upTo, attempt } = await lab()
    upTo(missing)
    attempt(tried)
    // The room has rules of its own for the gear and the power, which can come first.
    if (session.alarm) expect(session.alarm.name).toBe(name)
    expect(session.isDone(tried)).toBe(false)
  })
})

describe('the room of Heating and cooling systems', () => {
  const lab = () => startLab('heating-and-cooling-systems', 'the-air-feels-right')

  it.each([
    ['Connecting gauges without safety glasses', 'glasses-on', 'gauges-first'],
    ['Connecting gauges without gloves', 'gloves-on', 'gauges-first'],
    ['Opening the filter slot while the fan runs', 'stop-fan', 'change-filter'],
  ])('stops the learner: %s', async (name, missing, tried) => {
    const { session, upTo, attempt } = await lab()
    upTo(missing)
    attempt(tried)
    // The room has rules of its own for the gear, which can come first.
    if (session.alarm) expect(session.alarm.name).toBe(name)
    expect(session.isDone(tried)).toBe(false)
  })
})

describe('the lab of pipes and water systems', () => {
  const lab = () => startLab('pipes-and-water-systems', 'a-line-for-the-preventer')

  it.each([
    ['Cutting a pipe without safety glasses', 'glasses-on', 'street-cut'],
    ['Joining a pipe with a sharp edge', 'street-smooth', 'join-street'],
    ['Joining a pipe with a sharp edge', 'pump-smooth', 'join-pump'],
    ['Water on before a pipe is in all the way', 'push-pump', 'open-valve'],
  ])('stops the learner: %s, %s', async (name, missing, tried) => {
    const { session, upTo, attempt } = await lab()
    upTo(missing)
    attempt(tried)
    // The room has a rule of its own for the glasses, which comes first.
    if (missing !== 'glasses-on') expect(session.alarm?.name).toBe(name)
    expect(session.isDone(tried)).toBe(false)
  })

  it('finds the drain too flat, and lets it clear at the end', async () => {
    const { world, upTo } = await lab()
    upTo('set-fall')
    expect(world.value('waste-pipe', 'fall')).toBeLessThan(0.25)
    upTo('check-fall')
    expect(world.value('waste-pipe', 'fall')).toBe(0.25)
  })
})

describe('the lab of run a job', () => {
  it('takes only the signed change order before the saw starts', async () => {
    const { session, act, upTo, attempt } = await startLab('run-a-job', 'an-office-in-the-garage')
    upTo('sign')
    act('k-nod', 'pick-up')
    act('start', 'place', 'k-nod')
    expect(session.isDone('sign')).toBe(false)
    act('k-nod', 'pick-up')
    attempt('sign')
    expect(session.isDone('sign')).toBe(true)
  })
})

describe('the lab of line work and substations', () => {
  const lab = () => startLab('line-work-and-substations', 'a-line-to-make-safe')

  it.each(
    ['put-hat', 'put-shield', 'put-gloves'].flatMap((gear) =>
      ['live', 'open-breaker'].map((work) => [gear, work] as const),
    ),
  )('stops the learner without %s before %s', async (gear, work) => {
    const { session, upTo, attempt } = await lab()
    upTo(gear)
    attempt(work)
    expect(session.isDone(work)).toBe(false)
  })

  it('has a dead line in the middle and a live one at the end', async () => {
    const { world, upTo } = await lab()
    upTo('people')
    expect(world.value('line', 'safe-to-work')).toBe(true)
    upTo('sort-station')
    expect(world.value('line', 'line-voltage')).toBe(138)
  })
})

describe('the lab of maintenance step by step', () => {
  const lab = () => startLab('maintenance-step-by-step', 'conveyor-four')

  it.each(['glasses', 'lock', 'try', 'dead'])(
    'keeps hands out of the machine without the step: %s',
    async (missing) => {
      const { session, upTo, attempt } = await lab()
      upTo(missing)
      attempt('change')
      expect(session.isDone('change')).toBe(false)
    },
  )

  it('runs too slowly at first, and as it should at the end', async () => {
    const { world, session, upTo } = await lab()
    expect(world.value('conveyor', 'belt-speed')).toBe(60)
    upTo('see-again')
    expect(world.value('conveyor', 'belt-speed')).toBe(100)
    expect(session.isDone('start')).toBe(true)
  })
})

describe('the lab of motors and controls', () => {
  const lab = () => startLab('motors-and-controls', 'it-does-not-hold')

  it.each(['goggles', 'lock', 'try', 'dead'])(
    'keeps hands out of the panel without the step: %s',
    async (missing) => {
      const { session, upTo, attempt } = await lab()
      upTo(missing)
      attempt('wires')
      expect(session.isDone('wires')).toBe(false)
    },
  )

  it('does not hold at first, and does at the end', async () => {
    const { world, session, upTo } = await lab()
    upTo('cut-open')
    expect(session.isDone('first-start')).toBe(true)
    expect(world.value('conveyor', 'on')).toBe(false)
    upTo('amps')
    expect(world.value('conveyor', 'on')).toBe(true)
    expect(session.isDone('holds')).toBe(true)
  })
})

describe('the lab of electrical work after the first circuit', () => {
  const lab = () => startLab('electrical-work-after-the-first-circuit', 'the-breaker-that-will-not-stay-on')

  it.each([
    ['Near live parts without safety glasses', 'glasses-on', 'first-meter'],
    ['Working without your lock on the breaker', 'lock-on', 'connect-kitchen'],
    ['Working on a board that nobody tested', 'first-dead', 'connect-kitchen'],
    ['Working without your lock on the breaker', 'lock-two', 'fix-neutral'],
    ['Working without your lock on the breaker', 'lock-three', 'fix-ground'],
  ])('stops the learner: %s, %s', async (name, missing, tried) => {
    const { session, upTo, attempt } = await lab()
    upTo(missing)
    attempt(tried)
    expect(session.alarm?.name).toBe(name)
    expect(session.isDone(tried)).toBe(false)
  })

  it('trips the breaker for the first mistake, and not for the second one', async () => {
    const { world, upTo } = await lab()
    upTo('lock-two')
    expect(world.value('panel', 'on')).toBe(false)
    upTo('power-off')
    expect(world.value('panel', 'on')).toBe(true)
  })
})

describe('labs that look at the result after a setting', () => {
  it('sends a learner back whose curve only has the right factor', async () => {
    const { session, world, attempt } = await startLab('populations-and-communities', 'model-meets-island')
    attempt('g-first')
    world.set('graph', 'first', 20)
    attempt('g-factor')
    expect(session.isDone('g-factor')).toBe(true)
    attempt('g-look')
    expect(session.isDone('g-look')).toBe(false)
    world.set('graph', 'first', 16)
    attempt('g-look')
    expect(session.isDone('g-look')).toBe(true)
  })

  it('sends a learner back whose thread ends in the wrong city', async () => {
    const lab = await startLab('trade-growth-and-development', 'one-motor-and-its-risks')
    const { session, world, upTo, attempt } = lab
    const endAt = (place: string) => {
      world.pointAt('thread')
      const deed = world
        .actionsFor('thread')
        .find(({ deed }) => deed.action === 'set' && deed.property === 'to' && deed.value === place)
      world.perform(deed!.id)
    }
    upTo('t-panama')
    endAt('p-cape')
    attempt('t-panama')
    expect(session.isDone('t-panama')).toBe(true)
    attempt('t-read')
    expect(session.isDone('t-read')).toBe(false)
    endAt('p-newyork')
    attempt('t-read')
    expect(session.isDone('t-read')).toBe(true)
  })

  it('sends a learner back who changed the water between the cave and the field', async () => {
    const lab = await startLab('living-things-work', 'leaf-and-meadow')
    const { session, world, upTo, attempt } = lab
    upTo('look-cave')
    world.set('bean', 'light', 6)
    attempt('look-cave')
    expect(session.isDone('look-cave')).toBe(false)
    world.set('bean', 'light', 0)
    attempt('look-cave')
    expect(session.isDone('look-cave')).toBe(true)
    attempt('sun-light')
    world.set('bean', 'water', 60)
    attempt('look-field')
    expect(session.isDone('look-field')).toBe(false)
    world.set('bean', 'water', 40)
    attempt('look-field')
    expect(session.isDone('look-field')).toBe(true)
  })
})

describe('the labs that the evaluation of grades 6 to 8 played', () => {
  it('lets a learner solve the balances in another order', async () => {
    const { session, world, upTo, attempt, act } = await startLab('letters-for-numbers', 'garden-shop')
    const set = (pan: string, property: string, value: number) => {
      world.set(pan, property, value)
      session.check()
    }
    upTo('left-ones')
    // Halves the right side before the left, and stops at 6 ones on the way.
    set('first', 'left-ones', 0)
    set('first', 'right-ones', 6)
    expect(session.isDone('right-ones')).toBe(false)
    expect(session.feedback?.text).toMatch(/kept only half/)
    set('first', 'right-ones', 3)
    expect(session.isDone('right-ones')).toBe(true)
    set('first', 'left-bags', 1)
    act('first', 'inspect')
    expect(session.isDone('see-one')).toBe(true)
    attempt('bag-one')
    // Takes the ones away first, and divides after that.
    world.set('second', 'left-ones', 0)
    world.set('second', 'right-ones', 6)
    session.check()
    set('second', 'right-ones', 2)
    set('second', 'left-bags', 1)
    act('second', 'inspect')
    expect(session.isDone('see-two')).toBe(true)
  })

  it('does not confirm a trend line that all dots lie below', async () => {
    const { session, world, upTo } = await startLab('data-and-chance', 'the-fish-count')
    upTo('trend-slope')
    world.set('graph', 'slope', 2.5)
    session.check()
    expect(session.isDone('trend-slope')).toBe(false)
    world.set('graph', 'slope', 2)
    session.check()
    world.set('graph', 'start', 5)
    session.check()
    expect(session.isDone('trend-start')).toBe(false)
    world.set('graph', 'start', 3)
    session.check()
    expect(session.isDone('trend-start')).toBe(true)
  })

  it('knows a frame with other sides from the right one', async () => {
    const { session, world, upTo, attempt } = await startLab('move-turn-measure', 'survey-the-lake')
    upTo('frame-across')
    drawCorners(world, 'frame', [
      [0, 0],
      [6, 0],
      [2, 3],
    ])
    session.check()
    expect(session.isDone('frame-across')).toBe(false)
    // Each right setting counts when it is checked alone.
    drawCorners(world, 'frame', [
      [0, 0],
      [6, 0],
      [3, 3],
    ])
    session.check()
    expect(session.isDone('frame-across')).toBe(true)
    expect(session.isDone('frame-up')).toBe(false)
    // The height is right, but the side AB is longer now.
    drawCorners(world, 'frame', [
      [0, 0],
      [7, 0],
      [3, 4],
    ])
    session.check()
    expect(session.isDone('frame-up')).toBe(true)
    attempt('frame-check')
    expect(session.isDone('frame-check')).toBe(false)
    drawCorners(world, 'frame', [
      [0, 0],
      [6, 0],
      [3, 4],
    ])
    attempt('frame-check')
    expect(session.isDone('frame-check')).toBe(true)
  })

  it('wants all other animals in the meadow at the end', async () => {
    const { session, world, upTo, attempt } = await startLab(
      'food-webs-and-healthy-places',
      'model-a-meadow',
    )
    const mice = (value: string) =>
      world.perform(
        world
          .actionsFor('web')
          .find(({ deed }) => deed.action === 'set' && deed.property === 'mice' && deed.value === value)!
          .id,
      )
    upTo('see-web')
    world.pointAt('web')
    mice('gone')
    attempt('see-web')
    expect(session.isDone('see-web')).toBe(false)
    expect(session.feedback?.text).toMatch(/The mice should still be there/)
    mice('there')
    attempt('see-web')
    expect(session.isDone('see-web')).toBe(true)
  })

  it('sends a message only over the right cables and to the right server', async () => {
    const { session, world, upTo, attempt } = await startLab(
      'safe-and-connected',
      'get-the-message-through',
    )
    const cable = (name: string, value: string) =>
      world.perform(
        world
          .actionsFor('net')
          .find(({ deed }) => deed.action === 'set' && deed.property === name && deed.value === value)!.id,
      )
    upTo('cut-one')
    cable('home-south', 'cut')
    cable('home-north', 'cut')
    session.check()
    expect(session.isDone('cut-one')).toBe(true)
    cable('home-south', 'whole')
    cable('north-east', 'cut')
    attempt('look-net')
    expect(session.isDone('look-net')).toBe(false)
    expect(session.feedback?.text).toMatch(/Make all others whole/)
    cable('north-east', 'whole')
    attempt('look-net')
    expect(session.isDone('look-net')).toBe(true)
    for (const id of ['time-two', 'cut-two', 'time-three', 'lock-it', 'see-locked']) attempt(id)
    cable('to', 'shop')
    world.set('net', 'hop', 5)
    session.check()
    expect(session.isDone('arrive')).toBe(false)
    cable('to', 'library')
    world.set('net', 'hop', 5)
    session.check()
    expect(session.isDone('arrive')).toBe(true)
  })

  it('takes the penguin of 208 mm as wrong for the old model and right for the new one', async () => {
    const { session, upTo, act, attempt } = await startLab('what-data-can-tell', 'teach-a-machine')
    upTo('test-one')
    act('right', 'place', 't-five')
    expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(/205 mm/) })
    act('wrong', 'place', 't-five')
    expect(session.isDone('test-five')).toBe(true)
    for (const id of ['test-one', 'test-two', 'test-three', 'test-four', 'second-cut']) attempt(id)
    act('now-wrong', 'place', 't-again')
    expect(session.feedback).toMatchObject({ kind: 'miss', text: expect.stringMatching(/210 mm/) })
    act('now-right', 'place', 't-again')
    expect(session.isDone('test-again')).toBe(true)
  })

  it('does not end while the wrong card says why two events are connected', async () => {
    const { session, world, upTo, act } = await startLab('when-worlds-meet', 'the-history-workshop')
    upTo('put-link')
    act('link-chart', 'place', 'k-year')
    act('link-chart', 'place', 'k-news')
    expect(session.result).toBeFalsy()
    act('k-year', 'pick-up')
    world.perform('put-back:k-year')
    expect(session.result).toBeTruthy()
  })

  it('names the slope that was changed on the market graph', async () => {
    const { session, world, upTo, act } = await startLab('supply-and-demand', 'run-a-stand-for-a-week')
    upTo('heat-look')
    world.pointAt('graph')
    world.set('graph', 'slope', -10)
    act('graph', 'inspect')
    expect(session.isDone('heat-look')).toBe(false)
    expect(session.feedback?.text).toMatch(/slope of line 1/)
    world.set('graph', 'slope', -20)
    act('graph', 'inspect')
    expect(session.isDone('heat-look')).toBe(true)
  })

  it('refuses 48 inches for the headphone hole and says why', async () => {
    const { session, world, upTo } = await startLab('design-for-people', 'a-ticket-machine-for-everyone')
    upTo('plug-height')
    // Leaving it where it is costs nothing. Coming back to it is an answer.
    session.check()
    expect(session.feedback?.kind).toBe('order')
    world.set('high', 'at', 47)
    world.set('high', 'at', 48)
    session.check()
    expect(session.isDone('plug-height')).toBe(false)
    expect(session.feedback?.text).toMatch(/42 inches or lower/)
    world.set('high', 'at', 18)
    session.check()
    expect(session.isDone('plug-height')).toBe(true)
  })

  it('counts no miss for a Check right after a look that was right', async () => {
    const { session, upTo } = await startLab('sun-water-and-earth', 'over-the-mountain')
    upTo('go-up')
    session.check()
    expect(session.feedback).toMatchObject({
      kind: 'order',
      text: expect.stringMatching(/^There is nothing new to check yet\. Next: /) as string,
    })
    upTo('lost-rain')
    session.check()
    expect(session.feedback?.kind).toBe('order')
  })

  it.each([
    // The house on the map gives a column and a row, and nobody has set them yet.
    ['maps-that-show-why', 'a-town-and-the-world', 'home-across'],
    ['maps-that-show-why', 'a-town-and-the-world', 'home-down'],
    // The misses follow from the slope.
    ['data-and-chance', 'the-fish-count', 'trend-start'],
    ['lift-load-and-store', 'two-crates-and-a-forklift', 'strap'],
    ['microbes-and-the-clean-lab', 'trace-the-yellow-germ', 'set-warm'],
  ])('counts no miss in %s, %s for %s, which only moved along', async (course, lab, step) => {
    const { session, upTo } = await startLab(course, lab)
    upTo(step)
    expect(session.isDone(step)).toBe(false)
    session.check()
    expect(session.feedback?.kind).toBe('order')
  })

  it('says so when another animal was taken out of the meadow', async () => {
    const { session, world } = await startLab('food-webs-and-healthy-places', 'model-a-meadow')
    world.pointAt('web')
    const takeOut = (animal: string) =>
      world.perform(world.actionsFor('web').find(({ deed }) => deed.property === animal)!.id)
    takeOut('mice')
    session.check()
    expect(session.feedback).toMatchObject({
      kind: 'order',
      text: expect.stringMatching(
        /^What you changed is not what is asked for yet\. Next: Take out/,
      ) as string,
    })
    takeOut('grasshoppers')
    session.check()
    expect(session.isDone('no-hoppers')).toBe(true)
  })

  it('takes an empty press for work that goes on, and a letter too few for a wrong spelling', async () => {
    const { session, world, upTo } = await startLab('find-out-and-write', 'set-the-type')
    upTo('spell-stopping')
    world.pointAt('word')
    const lay = (letters: string[]) => {
      for (const id of letters) {
        world.perform(`pick-up:letter-${id}`)
        world.perform('receive:word')
      }
    }
    lay(['s'])
    world.perform('pick-up:letter-s')
    world.perform('put-back:letter-s')
    session.check()
    expect(session.feedback?.text).toMatch(/^Not finished yet/)
    lay(['s', 't', 'o', 'p', 'i', 'n', 'g'])
    session.check()
    expect(session.feedback?.kind).toBe('miss')
  })

  it('says nothing about a finished setting that was moved and put back', async () => {
    const { session, world, upTo } = await startLab('a-home-a-car-a-school', 'a-home-and-its-loan')
    upTo('set-short')
    const { target, check } = session.step!
    if (check.type !== 'equals') throw new Error('The lab has changed')
    const value = Number(check.value)
    world.set(target, check.property, value)
    session.check()
    expect(session.isDone('set-short')).toBe(true)
    world.set(target, check.property, value - 1)
    world.set(target, check.property, value)
    session.check()
    expect(session.feedback?.text).toMatch(/^There is nothing new to check yet/)
  })

  it.each([
    [
      'find-out-and-write',
      'small-marks-check',
      'check-spell-patterns',
      ['hopping', 'tries', 'again', 'taught'],
    ],
    ['read-short-words', 'read-and-spell-check', 'b-spell-train', ['shelf', 'come']],
  ])(
    'keeps the points of %s when an earlier word is built once more',
    async (courseId, test, id, words) => {
      const { course, assessments } = library.courses.get(courseId)!
      const { items, place } = assessments.get(test)!
      const item = items.find((one) => one.id === id)!
      if (item.type !== 'task') throw new Error('The test has changed')
      const { environment, ...request } = placeFor(
        { course, place, materials: item.materials },
        { space: 'private' },
      )
      const world = await openWorld(roomFor(environment).room, request)
      const task = new TaskSession(world, { procedure: item })
      const steps = item.stages.flatMap((stage) => stage.steps)
      const row = steps[0]!.target
      const placedOn = (one: string) => {
        const at = world.placeOf(one)
        return at.at === 'on' ? at.id : undefined
      }
      const on = () => world.things.filter((thing) => placedOn(thing.id) === row)
      const clear = () => {
        for (const { id: piece } of on()) {
          world.pointAt(piece)
          world.perform(`pick-up:${piece}`)
          world.perform(`put-back:${piece}`)
        }
      }
      const look = () => {
        world.pointAt(row)
        world.perform(`inspect:${row}`)
      }
      const build = (word: string) => {
        clear()
        for (let rest = word; rest;) {
          const tile = world.things
            .filter(({ id: one, equipment }) => /^letter/.test(equipment ?? '') && placedOn(one) !== row)
            .map((one) => ({ id: one.id, text: letterOf(one.values).toLowerCase() }))
            .sort((one, other) => other.text.length - one.text.length)
            .find(({ text }) => rest.startsWith(text))!
          world.pointAt(tile.id)
          world.perform(`pick-up:${tile.id}`)
          world.pointAt(row)
          world.perform(`receive:${row}`)
          rest = rest.slice(tile.text.length)
        }
        look()
      }
      for (const word of words) build(word)
      const all = steps.map((step) => step.id)
      expect(task.passed).toEqual(all)
      build(words[0]!)
      expect(task.passed).toEqual(all)
      clear()
      look()
      expect(task.passed).toEqual(all)
      // A wrong word is the last answer, until it is put right.
      const wrong = words[0]!.slice(1)
      for (const right of [words[0]!, words.at(-1)!]) {
        build(wrong)
        expect(task.passed).toEqual(all.slice(0, -1))
        clear()
        look()
        expect(task.passed).toEqual(all.slice(0, -1))
        build(right)
        expect(task.passed).toEqual(all)
      }
      build(wrong)
      expect(task.passed).toEqual(all.slice(0, -1))
    },
  )

  it('counts a wrong thing on a train for letters', async () => {
    const { session, world, upTo } = await startLab('sounds-and-letters', 'sort-and-build')
    upTo('build-cat')
    const { target } = session.step!
    const sock = world.things.find(({ id, name }) => /sock/i.test(name) && id !== target)!
    world.pointAt(sock.id)
    world.perform(`pick-up:${sock.id}`)
    world.pointAt(target)
    world.perform(`receive:${target}`)
    session.check()
    expect(session.feedback?.kind).toBe('miss')
  })

  it('counts every card in a row, also one with a hyphen in its id', async () => {
    const { session, world, upTo } = await startLab('read-short-words', 'build-words')
    upTo('build-rainbow')
    const { target } = session.step!
    world.pointAt(target)
    world.perform('pick-up:letter-p')
    world.perform(`receive:${target}`)
    session.check()
    expect(session.feedback?.text).toMatch(/^Not finished yet/)
  })

  it('tells a learner who skipped a Check on the globe to show the climates again', async () => {
    const { session, world, upTo } = await startLab('people-on-the-move', 'layers-routes-and-letters')
    upTo('climate-layer')
    const show = (layer: string) => {
      world.pointAt('globe')
      const next = world
        .actionsFor('globe')
        .find(({ deed }) => deed.action === 'set' && deed.value === layer)
      world.perform(next!.id)
    }
    show('population')
    session.check()
    expect(session.feedback?.text).toMatch(/show them once more/)
    show('climate')
    session.check()
    show('population')
    session.check()
    expect(session.isDone('city-layer')).toBe(true)
  })
})

describe('the labs that were left after the state evaluation (#1148)', () => {
  /** What a learner sets wrong by mistake after its step, just before the last step. */
  const SLIPS: [string, string, string, string, string | number][] = [
    ['angles-and-grids', 'plan-a-garden', 'clock-1', 'hour', 5],
    ['angles-and-grids', 'plan-a-garden', 'clock-2', 'minute', 30],
    ['angles-and-grids', 'plan-a-garden', 'garden', 'y1', 7],
    ['complex-vectors-matrices', 'move-a-figure-with-a-matrix', 'sail', 'x3', 5],
    ['my-place', 'map-a-town', 'house', 'across', 4],
    ['big-numbers', 'school-store', 'tens-grid', 'rows', 3],
    ['patterns-and-order', 'tiles-and-towers', 'tray-a', 'rows', 2],
    ['weather-water-and-climate', 'air-sand-and-evidence', 'bank', 'slope', 8],
    ['weather-water-and-climate', 'air-sand-and-evidence', 'bank', 'cover', 'bare-sand'],
    ['weather-water-and-climate', 'air-sand-and-evidence', 'bank', 'flow', 2],
    ['how-long-what-time', 'measure-and-pay', 'clock', 'minute', 40],
    ['how-long-what-time', 'measure-and-pay', 'line', 'at', 7],
    ['rocks-maps-and-energy', 'test-the-pattern', 'model', 'view', 'complete'],
    ['maps-that-show-why', 'a-town-and-the-world', 'school', 'down', 6],
    ['maps-that-show-why', 'a-town-and-the-world', 'globe', 'layer', 'climate'],
    ['shapes-sorting-lengths', 'shape-and-length-shop', 'rope-line', 'at', 90],
    ['light-warmth-and-a-push', 'light-and-push', 'torch', 'view', 'complete'],
    ['light-warmth-and-a-push', 'light-and-push', 'torch', 'step', 1],
    ['light-warmth-and-a-push', 'light-and-push', 'push-box', 'ground', 'ice'],
    ['store-it', 'through-the-evening', 'water', 'at', 180],
    ['store-it', 'through-the-evening', 'cell', 'view', 'complete'],
    ['store-it', 'through-the-evening', 'cell', 'current', 5],
    ['store-it', 'through-the-evening', 'cell', 'step', 5],
    ['made-for-living-there', 'test-and-sort', 'bean', 'view', 'complete'],
    ['made-for-living-there', 'test-and-sort', 'plant-one', 'light', 0],
    ['made-for-living-there', 'test-and-sort', 'plant-one', 'days', 0],
    ['made-for-living-there', 'test-and-sort', 'plant-two', 'water', 60],
    ['made-for-living-there', 'test-and-sort', 'plant-two', 'light', 6],
    ['our-days-our-land-our-earth', 'hill-light-water', 'hill', 'view', 'complete'],
    ['our-days-our-land-our-earth', 'hill-light-water', 'hill', 'step', 1],
    ['how-do-we-know', 'ask-the-past', 'clay-lamp', 'view', 'complete'],
    ['how-do-we-know', 'ask-the-past', 'clay-lamp', 'step', 1],
    ['make-it-trade-it', 'load-the-ship', 'big-ship', 'boxes', 1],
    ['make-it-trade-it', 'load-the-ship', 'big-ship', 'view', 'complete'],
    ['make-it-trade-it', 'load-the-ship', 'big-ship', 'step', 1],
  ]
  it.each(SLIPS)('%s, %s: %s has to be right at the end', async (course, lab, target, property, wrong) => {
    const { session, world, upTo, attempt } = await startLab(course, lab)
    const last = library.courses.get(course)!.labs.get(lab)!.stages.at(-1)!.steps.at(-1)!.id
    upTo(last)
    const right = world.value(target, property) as string | number
    expect(right).not.toBe(wrong)
    const choose = (value: string | number) => {
      world.pointAt(target)
      if (typeof value === 'number') return world.set(target, property, value)
      const next = world
        .actionsFor(target)
        .find(({ deed }) => deed.property === property && deed.value === value)
      world.perform(next!.id)
    }
    choose(wrong)
    attempt(last)
    expect(session.result).toBeFalsy()
    choose(right)
    session.check()
    // A look that counts only until something is changed has to be taken again.
    for (const { steps } of library.courses.get(course)!.labs.get(lab)!.stages)
      for (const { id, until, stays } of steps) if (until && stays && !session.isDone(id)) attempt(id)
    // A part that was out of sight could not be looked at.
    if (!session.isDone(last)) attempt(last)
    expect(session.result).toBeTruthy()
  })

  it('does not end when the lamp circuit is changed back after its test', async () => {
    const { session, world, upTo, act, attempt } = await startLab('physics-energy', 'from-volts-to-light')
    upTo('iron-core')
    act('small-resistor', 'disconnect')
    act('board', 'connect', 'resistor')
    for (const id of ['iron-core', 'eighty-turns', 'no-current', 'six-clips', 'cut-open', 'find-magnet'])
      attempt(id)
    for (const id of ['bright-step', 'five-volts', 'work-out-efficiency']) attempt(id)
    expect(world.value('supply', 'on')).toBe(false)
    expect(session.result).toBeFalsy()
    expect(session.isDone('put-in')).toBe(false)
  })

  it('takes the systems of the body and the food web without a press of Check', async () => {
    const { session, world, upTo, act } = await startLab('living-things-work', 'leaf-and-meadow')
    upTo('show-lungs')
    const choose = (thing: string, property: string, value: string) => {
      world.pointAt(thing)
      const next = world
        .actionsFor(thing)
        .find(({ deed }) => deed.property === property && deed.value === value)
      world.perform(next!.id)
    }
    choose('body', 'system', 'breathing')
    world.set('body', 'effort', 8)
    choose('body', 'system', 'heart-and-blood')
    choose('meadow', 'grasshoppers', 'gone')
    act('meadow', 'inspect')
    choose('meadow', 'grasshoppers', 'there')
    choose('meadow', 'snakes', 'gone')
    act('meadow', 'inspect')
    expect(session.result).toMatchObject({ passed: true, accuracy: 1 })
  })

  it('takes the ship before the cities, and the slope before the plants', async () => {
    const world = await startLab('find-your-way', 'four-quarters')
    world.attempt('place-ship')
    expect(world.session.isDone('place-ship')).toBe(true)
    const bank = await startLab('weather-water-and-climate', 'air-sand-and-evidence')
    bank.upTo('hold-bank')
    for (const id of ['flatter', 'hold-bank', 'same-storm']) bank.attempt(id)
    expect(bank.session.isDone('same-storm')).toBe(true)
    expect(bank.session.feedback?.kind).toBe('good')
  })

  it('does not end while the wrong strip lies on the three fourths', async () => {
    const { session, world, upTo, attempt, act } = await startLab('meet-the-fractions', 'build-with-strips')
    upTo('hold-together')
    act('fourths', 'pick-up')
    world.perform('put-back:fourths')
    attempt('hold-together')
    expect(session.result).toBeFalsy()
  })

  it('wants just enough water in beaker 1', async () => {
    const { session, world, upTo, attempt, act } = await startLab('matter-in-pieces', 'weigh-and-mix')
    upTo('take-off')
    expect(session.isDone('reach-number')).toBe(true)
    act('beaker-1', 'use', 'water')
    world.perform('put-back:water')
    act('beaker-1', 'pick-up')
    expect(session.isDone('take-off')).toBe(false)
    expect(session.feedback?.text).toMatch(/204\.2 g before you take it off/)
    expect(session.isDone('weigh-two')).toBe(false)
    attempt('weigh-two')
    expect(session.result).toBeFalsy()
  })

  it('says which home was moved', async () => {
    const { session, world, upTo, act } = await startLab(
      'cities-and-planet',
      'from-the-street-to-the-globe',
    )
    upTo('three-blocks')
    world.set('home-1', 'down', 1)
    act('town', 'inspect')
    expect(session.isDone('three-blocks')).toBe(false)
    expect(session.feedback?.text).toMatch(/^Home 1 is not at A4/)
  })

  it('does not end with the supply on', async () => {
    const { session, upTo, attempt, act } = await startLab('physics-energy', 'from-volts-to-light')
    const last = library.courses
      .get('physics-energy')!
      .labs.get('from-volts-to-light')!
      .stages.at(-1)!
      .steps.at(-1)!.id
    upTo(last)
    act('supply', 'switch-on')
    attempt(last)
    expect(session.result).toBeFalsy()
    act('supply', 'switch-off')
    expect(session.result).toBeTruthy()
  })

  it('takes the resistors in any order, and the ending before the rest', async () => {
    const circuit = await startLab('electric-circuits', 'one-path-or-two')
    circuit.attempt('add-large')
    expect(circuit.session.isDone('add-large')).toBe(true)
    const argument = await startLab('argue-and-research', 'build-the-case')
    argument.attempt('put-end')
    expect(argument.session.isDone('put-end')).toBe(true)
  })

  it('does not say Done to a wrong corner of the sail', async () => {
    const { session, world } = await startLab('complex-vectors-matrices', 'move-a-figure-with-a-matrix')
    world.set('sail', 'x1', 2)
    session.check()
    expect(session.feedback?.kind).toBe('miss')
  })

  it('wants a new look when the curve was moved after the last one', async () => {
    const { session, world, upTo, attempt, act } = await startLab(
      'first-calculus',
      'read-speed-from-a-curve',
    )
    upTo('put-swing-top')
    world.set('rocket', 'vertex-x', 4)
    attempt('put-swing-top')
    expect(session.result).toBeFalsy()
    act('rocket', 'inspect')
    expect(session.feedback?.text).toMatch(/The curve has changed/)
    world.set('rocket', 'vertex-x', 3)
    act('rocket', 'inspect')
    expect(session.result).toBeTruthy()
  })
})

describe('labs after the state evaluation (#1448)', () => {
  it('Sounds and letters does not pass with a toy at the wrong sound', async () => {
    const { session, act, attempt } = await startLab('sounds-and-letters', 'sort-and-build')
    for (const toy of ['sock', 'bed', 'seed', 'box', 'bird', 'snake']) attempt(`sort-${toy}`)
    act('the-sock', 'pick-up')
    act('ball-tray', 'place', 'the-sock')
    expect(session.feedback?.kind).toBe('miss')
    attempt('build-cat')
    attempt('build-hat')
    expect(session.result).toBeUndefined()
    act('the-sock', 'pick-up')
    act('sun-tray', 'place', 'the-sock')
    expect(session.result).toBeDefined()
  })

  it('the press prints the commas that Find out and write teaches', () => {
    const { materials = [] } = library.courses.get('find-out-and-write')!.labs.get('a-report-about-hail')!
    const named = (id: string) => materials.find((one) => one.id === id)!.name
    expect(printedWords(['start', 'first', 'then', 'end'].map(named))).toBe(
      'How does a piece of hail grow in a storm? First, strong wind carries raindrops up, and they freeze. ' +
        'Then more drops hit the ice and freeze on it, so it gets thicker. ' +
        'In the end, it is too heavy for the wind, and it falls.',
    )
  })
})

describe('the labs for grades 6 to 8 after the state evaluation', () => {
  it('tells at once when a cup too many stands on the mixing mat', async () => {
    const { session, upTo, act } = await startLab('ratios-and-percent', 'drink-stand')
    upTo('a-across')
    act('mix', 'place', 'syrup-7')
    expect(session.feedback?.text).toMatch(/too much|more than/i)
  })

  it('sorts the two penguins of the second test to different computers', async () => {
    const { session, upTo, act } = await startLab('what-data-can-tell', 'teach-a-machine')
    upTo('test-late')
    act('now-right', 'place', 't-late')
    expect(session.isDone('test-late')).toBe(false)
    act('now-wrong', 'place', 't-late')
    expect(session.isDone('test-late')).toBe(true)
  })

  it('takes the parts of the last page in any order', async () => {
    const { session, act } = await startLab('write-it-so-it-works', 'the-last-page')
    act('fixed', 'place', 'fix-bridge')
    expect(session.isDone('put-fix')).toBe(true)
  })
})
