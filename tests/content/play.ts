import { readContentFolder } from '../../scripts/content-files'
import { letterOf } from '../../src/env/equipment/arranging'
import type { World } from '../../src/env/interaction/world'
import { StepChecks } from '../../src/env/procedure/checks'
import { ProcedureSession } from '../../src/env/procedure/session'
import { TaskSession } from '../../src/env/procedure/task'
import { openWorld, placeFor, roomFor } from '../../src/env/registry'
import { shownAs, STUDY_MODEL } from '../../src/env/study/model'
import type { StudyRequest } from '../../src/env/study/world'
import type { Course, Lab, ProcedureStep } from '../../src/schema/content'
import { validateContent } from '../../src/schema/validate'

// Plays the labs of courses, and labs that only tests have, the way a learner would.

export const { library } = validateContent(readContentFolder('content'))

/**
 * Readings that a course asks for and its room does not give yet. The steps are still done. When a room learns to
 * give one, this list has to be changed, and the reading is checked from then on.
 */
export const NOT_SIMULATED: Record<string, string[]> = {}

/** What keeps the heat in a beaker of the science lab. */
const COVERS_OF_A_BEAKER = new Set(['beaker-lid', 'foam-wrap', 'wool-wrap', 'foil-wrap'])

/** A program for each step that asks for one. The check looks at what the robot does, so others are right as well. */
export const PROGRAMS: Record<string, string> = {
  'see-bug': 'forward right forward',
  'fix-bug': 'forward left forward',
  'reach-goal': 'repeat:4 forward end left repeat:7 forward end',
  'short-program': 'repeat-until-goal if-wall left end forward end',
  // The spiral of Start to code. The first one adds to the number too late.
  'run-spiral': 'set-number:1 repeat:4 repeat-number forward end right end add-number:1',
  'repair-spiral': 'set-number:1 repeat:4 repeat-number forward end right add-number:1 end',
  'get-gems': 'set-number:1 repeat:4 repeat-number forward if-gem pick-up end end right add-number:1 end',
  // The tool library of Build an app: along the wall, the short way, and the task of the test.
  'run-wall-way': 'repeat-until-goal forward if-wall left end end',
  'run-short-way': 'repeat:2 forward end left repeat:4 forward end',
  'task-robot': 'repeat-until-goal forward if-gem pick-up end end',
  // The cart robot of Build it together. The first one of each pair has the mistake.
  'run-team': 'repeat:3 forward end right repeat:3 forward end',
  'fix-team': 'repeat:2 forward end right repeat:3 forward end',
  'get-box': 'repeat:2 forward end if-gem pick-up end right repeat:3 forward end',
  't-run': 'repeat:4 forward end left repeat:3 forward end',
  't-fix': 'repeat:4 forward end right repeat:3 forward end',
  // Steps in the right order, for kindergarten to grade 2
  'make-five': 'set-number:2 add-number:3',
  'run-steps': 'forward forward forward',
  'run-repeat': 'repeat:3 forward end',
  'run-dance': 'repeat:4 forward left end',
  'run-short': 'repeat:2 forward end',
  'fix-short': 'repeat:4 forward end',
  'run-turn': 'forward right forward',
  'fix-turn': 'forward left forward',
  'run-test-way': 'repeat:5 forward end',
}

/** Clears a program board and lays a program such as "repeat:4 forward end". */
export function layProgram(world: World, board: string, program: string) {
  if (world.held) world.perform(`put-back:${world.held}`)
  const isOn = (id: string) => {
    const place = world.placeOf(id)
    return place.at === 'on' && place.id === board
  }
  for (const { id } of world.things.filter(({ id }) => isOn(id))) {
    world.perform(`pick-up:${id}`)
    world.perform(`put-back:${id}`)
  }
  for (const part of program.split(' ')) {
    const [block, amount] = part.split(':')
    const { id } = world.things.find((thing) => thing.equipment === `block-${block}` && !isOn(thing.id))!
    world.perform(`pick-up:${id}`)
    world.perform(`receive:${board}`)
    if (amount) world.set(id, 'amount', Number(amount))
  }
}

/** A circuit for each step that asks for one, with the gates from left to right. Others can be right as well. */
export const CIRCUITS: Record<string, string> = {
  // The sample lab in room-labs.test.ts
  'run-bell': 'h:1 cnot:1,2',
  // What a qubit is
  'run-quarter': 'ry:1@60',
  'run-three-quarters': 'ry:1@120',
  // Gates and circuits
  'run-quarter-phase': 'h:1 s:1',
  'run-opposite': 'h:1 x:2 cnot:1,2',
  'run-three': 'h:1 cnot:1,2 cnot:1,3',
  'run-test-pair': 'h:1 z:1 cnot:1,2',
  // The math behind the qubit
  'run-hsh': 'h:1 s:1 h:1',
  'run-hth': 'h:1 t:1 h:1',
  // Linked qubits
  'run-pair': 'h:1 cnot:1,2',
  'run-no-repair': 'ry:1@60 h:2 cnot:2,3 cnot:1,2 h:1',
  'run-repair': 'ry:1@60 h:2 cnot:2,3 cnot:1,2 h:1 cnot:2,3 cz:1,3',
  'run-singlet': 'h:1 z:1 x:2 cnot:1,2',
  // Quantum algorithms
  'run-box': 'h:1 h:2 z:1 z:2 h:1 h:2',
  'run-one': 'h:1 h:2 h:3 mark spread',
  'run-two': 'h:1 h:2 h:3 mark spread mark spread',
  'run-too-far': 'h:1 h:2 h:3 mark spread mark spread mark spread',
  'run-best': 'h:1 h:2 h:3 h:4 mark spread mark spread mark spread',
  // Noise and repair
  'run-wait': 'x:1 wait:1',
  'run-waits': 'x:1 wait:1 wait:1 wait:1 wait:1',
  'run-code': 'x:1 cnot:1,2 cnot:1,3 wait:1 wait:2 wait:3 cnot:1,2 cnot:1,3 toffoli:2,3,1',
  'run-protect': 'x:3 cnot:3,1 cnot:3,2 wait:1 wait:2 wait:3 cnot:3,1 cnot:3,2 toffoli:1,2,3',
  // Quantum in industry: three cases
  'run-no-cost': 'h:1 h:2 cnot:1,2 phase:2@0 cnot:1,2 h:1 phase:1@-45 h:1 h:2 phase:2@-45 h:2',
  'run-cost': 'h:1 h:2 cnot:1,2 phase:2@90 cnot:1,2 h:1 phase:1@-45 h:1 h:2 phase:2@-45 h:2',
  'run-angle': 'ry:1@60',
  'run-lowest': 'ry:1@-30',
}

/** Clears a quantum board and lays a circuit such as "h:1 cnot:1,2 ry:1@45 mark@5 spread". */
export function layCircuit(world: World, board: string, circuit: string) {
  if (world.held) world.perform(`put-back:${world.held}`)
  const isOn = (id: string) => {
    const place = world.placeOf(id)
    return place.at === 'on' && place.id === board
  }
  for (const { id } of world.things.filter(({ id }) => isOn(id))) {
    world.perform(`pick-up:${id}`)
    world.perform(`put-back:${id}`)
  }
  for (const part of circuit.split(' ')) {
    const [, kind, wires = '', setting] = /^([a-z]+)(?::([\d,]+))?(?:@(-?\d+))?$/.exec(part)!
    const { id } = world.things.find((thing) => thing.equipment === `gate-${kind}` && !isOn(thing.id))!
    world.perform(`pick-up:${id}`)
    const used = wires.split(',').filter(Boolean).map(Number)
    const names = ['control', 'second-control'].slice(0, used.length - 1)
    // A tile for a board with one qubit has no setting for the qubit.
    for (const [i, wire] of used.entries())
      if (world.value(id, names[i] ?? 'qubit') !== wire) world.set(id, names[i] ?? 'qubit', wire)
    if (setting) world.set(id, kind === 'mark' ? 'result' : 'angle', Number(setting))
    world.perform(`receive:${board}`)
  }
}

/** Clears a row or a timeline and lays what the check asks for: letters that spell a word, materials in order, or so many pieces. */
function layRow(world: World, row: string, check: ProcedureStep['check']) {
  const take = (id: string) => {
    if (world.held && world.held !== id) world.perform(`put-back:${world.held}`)
    if (world.held !== id) world.perform(`pick-up:${id}`)
  }
  const onRow = (id: string) => {
    const place = world.placeOf(id)
    return place.at === 'on' && place.id === row
  }
  const lay = world.things.filter(({ id }) => onRow(id))
  for (const { id } of lay) {
    take(id)
    world.perform(`put-back:${id}`)
  }
  if (!('property' in check) || !('value' in check)) return
  const { property, value } = check
  const fits = world.things.filter(({ equipment = '' }) =>
    /^(letter-tile|tone-bar|word-card|beat-block|event-card|picture-.+|toy-.+|museum-.+|art-.+)$/.test(
      equipment,
    ),
  )
  const wanted =
    property === 'pieces'
      ? Array<string>(Number(value)).fill('')
      : `${value}`.split(property === 'spells' ? '' : '-')
  for (const part of wanted) {
    // The kind that lay here comes first, and what lies on another row stays there.
    const free = fits.filter(({ id }) => world.placeOf(id).at !== 'on')
    const alike = free.filter(({ equipment }) => lay.some((piece) => piece.equipment === equipment))
    // Any tone will do, so the ones from the end are taken: a later step needs the first one.
    const next = [...(part || row !== 'tune-row' ? alike : alike.toReversed()), ...free, ...fits].find(
      ({ id, equipment, values, material }) =>
        !onRow(id) &&
        (part === '' ||
          (property === 'spells'
            ? ['letter-tile', 'tone-bar'].includes(equipment ?? '') &&
              letterOf(values).toLowerCase() === part
            : (material ?? id) === part)),
    )
    if (!next) return
    take(next.id)
    world.perform(`receive:${row}`)
  }
}

/** Lays as many counters on a number card as the check asks for. Those on other cards stay there. */
function layCounters(world: World, card: string, check: ProcedureStep['check']) {
  if (!('property' in check) || !('value' in check)) return
  const wanted =
    check.property === 'matches' ? (world.thing(card).values?.number ?? 1) : Number(check.value)
  const pieces = () => Number(world.value(card, 'pieces'))
  for (const { id } of world.things) {
    const place = world.placeOf(id)
    if (pieces() <= wanted || place.at !== 'on' || place.id !== card) continue
    world.perform(`pick-up:${id}`)
    world.perform(`put-back:${id}`)
  }
  for (const { id, equipment } of world.things) {
    if (pieces() >= wanted) break
    if ((equipment !== 'counter' && equipment !== 'duck') || world.placeOf(id).at === 'on') continue
    world.perform(`pick-up:${id}`)
    world.perform(`receive:${card}`)
  }
}

/** Hangs all pictures one after the other, in an order that gives both halves of the wall the same weight. */
function hangBalanced(world: World, wall: string) {
  const pictures = world.things.filter(({ equipment = '' }) => equipment.startsWith('art-'))
  const orders = (hung: typeof pictures): typeof pictures | undefined => {
    if (hung.length === pictures.length) {
      const lean = hung.reduce(
        (sum, { values }, i) => sum + (values?.weight ?? 1) * (i % 4 < 2 ? 1 : -1),
        0,
      )
      return lean === 0 ? hung : undefined
    }
    for (const next of pictures.filter((one) => !hung.includes(one))) {
      const found = orders([...hung, next])
      if (found) return found
    }
    return undefined
  }
  for (const { id } of orders([]) ?? []) {
    world.perform(`pick-up:${id}`)
    world.perform(`receive:${wall}`)
  }
}

const ROOM_7_BY_5: [number, number][] = [
  [0, 0],
  [7, 0],
  [7, 5],
  [0, 5],
]
/** Where the corners of a drawing go, for steps that ask for its area or perimeter. */
export const CORNERS: Record<string, [number, number][]> = {
  'draw-area': ROOM_7_BY_5,
  'draw-walls': ROOM_7_BY_5,
  'frame-draw': [
    [0, 0],
    [6, 0],
    [3, 4],
  ],
}

/** The setting that brings a reading of a graph to its value, by step. */
const SETTINGS: Record<string, Record<string, number>> = {
  'trend-start': { start: 3 },
  'six-clips': { current: 1.5 },
  // The grid board and the relay panel of "A day at the control desk": plants in MW, and the time dial of relay A.
  'hold-60': { hydro: 300, steam: 400, gas: 240 },
  'hold-n1': { hydro: 240, steam: 300, gas: 400 },
  'no-overload': { hydro: 200 },
  'freq-again': { hydro: 200, steam: 250, gas: 400 },
  'a-margin': { 'dial-a': 0.2 },
  // Simulation boards run after they are set: a lake that keeps its fish, and a house that keeps its heat.
  'own-share': { lose: 15 },
  'hold-old': { add: 2 },
  'hold-new': { add: 1 },
}

/** Parts of a test's model that lie inside. The goal asks to cut it open first, and no step gives a point for that. */
const INSIDE = new Set([
  'test-laptop-memory',
  'test-pump-piston',
  'test-light-batteries',
  'test-eye-pupil',
  'test-plant-root-hairs',
  'test-garden-roots',
])

/** What a step asks for before the deed that ends it, as settings of the same thing in this order. */
const DRILL: [string, string][] = [
  ['lever', 'down'],
  ['lever', 'up'],
]
const SINK: [string, string][] = [
  ['stopper', 'closed'],
  ['supply', 'on'],
  ['stopper', 'open'],
]
const FIRST: Record<string, [string, string | number][]> = {
  'thread-other': [['mark-x', 3.25]],
  'drill-right': DRILL,
  'drill-left': DRILL,
  't-drill-a': DRILL,
  't-drill-b': DRILL,
  'test-sink': SINK,
  't-test-sink': SINK,
}

/** Looks at a town map that come after every piece has been moved to its square, which no step before asks for. */
const MOVED_FIRST = new Set(['see-map', 't-see'])

/** Moves the points of a graph board, one after the other. */
export function drawCorners(world: World, board: string, corners: [number, number][]) {
  corners.forEach(([x, y], index) => {
    world.set(board, `x${index + 1}`, x)
    world.set(board, `y${index + 1}`, y)
  })
}

/** Does one step the way a learner would, by the actions on offer. Returns why it could not be done. */
export function doStep(world: World, session: ProcedureSession, step: ProcedureStep, pieces: string[]) {
  const { action, target, with: tool, to, check } = step
  world.pointAt(to ?? target)
  for (const [property, value] of FIRST[step.id] ?? []) {
    if (typeof value === 'number') world.set(target, property, value)
    const next = world
      .actionsFor(target)
      .find(({ deed }) => deed.action === 'set' && deed.property === property && deed.value === value)
    if (next) world.perform(next.id)
  }
  if (INSIDE.has(target)) {
    const cut = world.things
      .filter(({ id, equipment }) => equipment === STUDY_MODEL && target.startsWith(`${id}-`))
      .flatMap(({ id }) => world.actionsFor(id))
      .find(({ deed }) => deed.property === 'view' && deed.value === 'cutaway')
    if (cut) world.perform(cut.id)
  }
  const inRange = (value: unknown) =>
    check.type === 'range' && Number(value) >= check.min && Number(value) <= check.max
  if (PROGRAMS[step.id] && world.thing(target).equipment === 'program-board')
    layProgram(world, target, PROGRAMS[step.id]!)
  if (CIRCUITS[step.id] && world.thing(target).equipment === 'quantum-board')
    layCircuit(world, target, CIRCUITS[step.id]!)
  if (action === 'set' && /^number-(card|pond)$/.test(world.thing(target).equipment ?? '')) {
    layCounters(world, target, check)
    if (session.step?.id === step.id) session.check()
    return
  }
  if (action === 'set' && world.thing(target).equipment === 'gallery-wall') {
    if ('property' in check && check.property === 'order') layRow(world, target, check)
    else hangBalanced(world, target)
    if (session.step?.id === step.id) session.check()
    return
  }
  // In a test, a look at the row or the pond hands it in, so what it asks for is laid first.
  if (action === 'inspect' && 'property' in check && ['order', 'spells'].includes(check.property))
    layRow(world, target, check)
  if (action === 'inspect' && 'property' in check && check.property === 'pieces' && check.type === 'equals')
    layCounters(world, target, check)
  if (action === 'set' && ['row', 'timeline'].includes(world.thing(target).equipment ?? '')) {
    layRow(world, target, check)
    if (session.step?.id === step.id) session.check()
    return
  }
  // Where a message is, or which way it takes, follows from the cables and from how far it is.
  if (
    action === 'set' &&
    world.thing(target).equipment === 'network-board' &&
    check.type === 'equals' &&
    ['path', 'at'].includes(check.property)
  ) {
    const fits = () => world.value(target, check.property) === check.value
    const cut = (cable: string) =>
      world
        .actionsFor(target)
        .find(({ deed }) => deed.action === 'set' && deed.property === cable && deed.value === 'cut')
    // The message takes the quickest way, so the way before the right one is closed first.
    if (check.property === 'path')
      for (const cable of ['home-north', 'south-east']) {
        const next = fits() ? undefined : cut(cable)
        if (next) world.perform(next.id)
      }
    if (check.property === 'at') for (let hop = 0; hop <= 5 && !fits(); hop++) world.set(target, 'hop', hop)
    if (session.step?.id === step.id) session.check()
    return
  }
  if (action === 'set') {
    const value = check.type === 'range' ? (check.min + check.max) / 2 : 'value' in check ? check.value : ''
    if (CORNERS[step.id]) drawCorners(world, target, CORNERS[step.id]!)
    else if (SETTINGS[step.id])
      for (const [property, at] of Object.entries(SETTINGS[step.id]!)) world.set(target, property, at)
    else if (typeof value === 'number' && 'property' in check) {
      const { controls = [] } = world.thing(target)
      if (controls.some(({ property }) => property === check.property))
        world.set(target, check.property, value)
      else {
        // A reading of a study model follows one of its settings, so the learner turns that until it fits.
        const fits = () => {
          const now = Number(world.value(target, check.property))
          return check.type === 'range' ? now >= check.min && now <= check.max : now === value
        }
        for (const control of controls)
          if (control.type === 'number' && control.property !== 'step')
            for (let at = control.min; at <= control.max && !fits(); at += control.step)
              world.set(target, control.property, at)
      }
    } else {
      const next = world
        .actionsFor(target)
        .find(
          ({ deed }) =>
            deed.action === 'set' &&
            'property' in check &&
            deed.property === check.property &&
            deed.value === value,
        )
      if (next) world.perform(next.id)
    }
    if (SETTINGS[step.id] && world.thing(target).equipment === 'simulation-board') {
      const run = world.actionsFor(target).find(({ deed }) => deed.action === 'switch-on')
      if (run) world.perform(run.id)
    }
    if (session.step?.id === step.id) session.check()
    return
  }
  if (MOVED_FIRST.has(step.id))
    for (const { target: piece, check } of step.given ?? [])
      if (check.type === 'equals' && typeof check.value === 'number') {
        world.pointAt(piece)
        world.set(piece, check.property, check.value)
      }
  // A corner that a lab makes crooked is tapped until it is square.
  if (
    action === 'measure' &&
    check.type === 'range' &&
    check.property === 'angle' &&
    world.thing(target).values?.['joint-angle'] !== undefined &&
    world.value(target, 'angle') !== 90
  ) {
    const hammer = world.things.find(({ equipment }) => equipment === 'hammer')!.id
    if (world.held !== hammer) {
      if (world.held) world.perform(`put-back:${world.held}`)
      world.pointAt(hammer)
      world.perform(`pick-up:${hammer}`)
    }
    world.pointAt(target)
    const tap = world.actionsFor(target).find(({ deed }) => deed.with === hammer)
    if (tap) world.perform(tap.id)
  }
  // Where the pencil draws is set on the board first.
  if (action === 'mark' && check.type === 'range')
    world.set(target, check.property, (check.min + check.max) / 2)
  // A beaker that has to weigh more is filled before it goes on the balance, and one is filled before a look at the amount.
  const water = world.things.find(({ equipment }) => equipment === 'water')?.id
  const fill =
    check.type !== 'range'
      ? undefined
      : action === 'place' && check.property === 'mass'
        ? 'mass'
        : action === 'inspect' && check.property === 'volume'
          ? 'volume'
          : undefined
  if (fill && water && check.type === 'range')
    while (Number(world.value(target, fill)) < check.min) {
      if (world.held !== water) {
        if (world.held) world.perform(`put-back:${world.held}`)
        world.perform(`pick-up:${water}`)
      }
      world.pointAt(target)
      const pour = world.actionsFor(target).find(({ deed }) => deed.with === water)
      if (!pour) return `nobody can fill ${target} now`
      world.perform(pour.id)
    }
  // A lid or a wrap goes on a beaker at the bench, and comes off before the beaker goes on the hot plate.
  if (action === 'place' && to && !COVERS_OF_A_BEAKER.has(world.thing(target).equipment ?? '')) {
    if (world.thing(to).equipment === 'hot-plate')
      for (const { id, equipment } of world.things) {
        const cover = world.placeOf(id)
        if (!COVERS_OF_A_BEAKER.has(equipment ?? '') || cover.at !== 'on' || cover.id !== target) continue
        if (world.held) world.perform(`put-back:${world.held}`)
        world.perform(`pick-up:${id}`)
      }
  } else if (action === 'place' && to) {
    const under = world.placeOf(to)
    if (under.at === 'on' && world.thing(under.id).equipment === 'hot-plate') {
      if (world.held) world.perform(`put-back:${world.held}`)
      world.perform(`pick-up:${to}`)
      world.perform(`put-back:${to}`)
    }
  }
  // The balance holds one thing, so what was weighed before comes off first.
  if (action === 'place' && to && world.thing(to).equipment === 'balance') {
    const last = world.things.find(({ id }) => {
      const place = world.placeOf(id)
      return id !== target && place.at === 'on' && place.id === to
    })
    if (last) {
      if (world.held) world.perform(`put-back:${world.held}`)
      world.perform(`pick-up:${last.id}`)
    }
  }
  // How much water ends at the right temperature is found by trying, always for two minutes on the plate.
  // One pour alone gets so hot that the beaker needs gloves.
  if (
    action === 'measure' &&
    check.type === 'range' &&
    check.property === 'temperature' &&
    world.things.some(({ equipment }) => equipment === 'hot-plate')
  )
    for (let pours = 2; pours <= 5 && !inRange(world.value(target, 'temperature')); pours++) {
      const find = (equipment: string) => world.things.find((thing) => thing.equipment === equipment)!.id
      const work = (thing: string, act: string, held: string) => {
        if (world.held !== held) {
          if (world.held) world.perform(`put-back:${world.held}`)
          world.perform(`pick-up:${held}`)
        }
        world.pointAt(thing)
        world.perform(
          world
            .actionsFor(thing)
            .find(({ deed }) => deed.action === act && [deed.with, deed.target].includes(held))!.id,
        )
      }
      work(find('sink'), 'use', target)
      for (let i = 0; i < pours; i++) work(target, 'use', find('water'))
      work(find('hot-plate'), 'place', target)
      for (let i = 0; i < 2; i++) work(target, 'use', find('timer'))
    }
  // Covering something can take many pieces of one material, and filling or heating can take many goes.
  // Pieces that lie on something already come last, so that nothing is taken from where an earlier step put it.
  const used = (id: string) => Number(world.placeOf(id).at === 'on')
  const goes =
    action === 'use' && check.type === 'range'
      ? Array<string>(6).fill(target)
      : action === 'place' && pieces.length > 1
        ? [...pieces].sort((a, b) => used(a) - used(b))
        : pieces
  for (const piece of goes) {
    if (session.isDone(step.id)) return
    // Gear is taken off where the learner stands, and then hangs at the gear wall again.
    const takesOff = action === 'place' && world.placeOf(piece).at === 'worn'
    const carried = tool ?? (action === 'connect' || (action === 'place' && !takesOff) ? piece : undefined)
    if (carried && world.held !== carried) {
      if (world.held) world.perform(`put-back:${world.held}`)
      world.pointAt(carried) // It can lie on another bench than the thing it is used on.
      world.perform(`pick-up:${carried}`)
    }
    const thing = to ?? target
    world.pointAt(thing)
    const next = world
      .actionsFor(thing)
      .find(({ deed }) => deed.action === action && deed.with === tool && deed.to === to)
    if (!next) return `nobody can ${action} ${target} now`
    world.perform(next.id)
  }
}

export const piecesOf = (materials: Lab['materials'], target: string) =>
  Array.from({ length: materials.find(({ id }) => id === target)?.quantity ?? 1 }, (_, i) =>
    i ? `${target}-${i + 1}` : target,
  )

/** The study model that a lab brings, as the app gives it to the room. */
export function studyIn(materials: Lab['materials']): StudyRequest | undefined {
  const shown = materials.find(({ equipment }) => equipment === STUDY_MODEL)
  const model = library.models.get(shown?.model ?? '')
  return (
    shown &&
    model && { id: shown.id, name: shown.name, model: shownAs(model, shown), media: (file) => file }
  )
}

/** Sets what a step has set to something wrong. Returns how to put it right again. */
function slip(world: World, { target, check }: ProcedureStep): () => void {
  const { controls = [], equipment } = world.thing(target)
  if (['row', 'timeline', 'gallery-wall'].includes(equipment ?? '')) {
    const card = world.things.find(({ id }) => {
      const place = world.placeOf(id)
      return place.at === 'on' && place.id === target
    })!.id
    world.pointAt(target)
    if (world.held) world.perform(`put-back:${world.held}`)
    world.perform(`pick-up:${card}`)
    world.perform(`put-back:${card}`)
    return () => {
      world.pointAt(target)
      if (equipment !== 'gallery-wall' || ('property' in check && check.property === 'order'))
        layRow(world, target, check)
      else hangBalanced(world, target)
    }
  }
  const property = 'property' in check ? check.property : ''
  const before = world.value(target, property)
  const numbers = controls.filter((control) => control.type === 'number')
  const own = numbers.filter((control) => control.property === property)
  const set = (name: string, value: number) => {
    world.pointAt(target)
    world.set(target, name, value)
  }
  // Something else is chosen, such as a cable that is cut again.
  const choice = controls.find((control) => control.type === 'choice' && control.property === property)
  if (choice) {
    const choose = (wanted: (value: unknown) => boolean) => {
      world.pointAt(target)
      const next = world
        .actionsFor(target)
        .find(({ deed }) => deed.action === 'set' && deed.property === property && wanted(deed.value))
      if (!next) throw new Error(`nothing changes ${property} of ${target}`)
      world.perform(next.id)
    }
    choose((value) => value !== before)
    return () => choose((value) => value === before)
  }
  // An area, for example, follows from several settings, and not every one of them is free.
  for (const control of own.length ? own : numbers) {
    const right = world.value(target, control.property) as number
    set(control.property, right === control.min ? control.max : control.min)
    if (world.value(target, property) !== before) return () => set(control.property, right)
    set(control.property, right)
  }
  throw new Error(`nothing changes ${property} of ${target}`)
}

/**
 * Plays a lab or a practical task from start to end, by its steps. Returns everything that went wrong. After the step
 * `slipAfter`, the learner changes what it has set by mistake, just before the last step.
 */
export async function play(
  course: Pick<Course, 'id' | 'environment'>,
  lab: Pick<Lab, 'goal' | 'materials' | 'stages' | 'hazards'>,
  place: Lab['place'],
  space: 'shared' | 'private',
  slipAfter?: string,
) {
  const journey = library.journeys.get(place?.journey ?? course.environment.journey ?? '')
  const { environment, ...request } = placeFor(
    { course, place, journey, materials: lab.materials, study: studyIn(lab.materials) },
    { space },
  )
  const world = await openWorld(roomFor(environment).room, request)
  const notYet = NOT_SIMULATED[course.id] ?? []
  const missing = new Set<string>()
  const problems: string[] = []
  const stages = lab.stages.map((stage) => ({
    ...stage,
    steps: stage.steps.map((step) => {
      const { check } = step
      return 'property' in check && notYet.includes(check.property)
        ? { ...step, check: { type: 'done' as const } }
        : step
    }),
  })) as typeof lab.stages
  const session = new ProcedureSession({
    procedure: { ...lab, stages },
    place: { course: course.id, type: 'lab', activity: 'lab' },
    skills: [],
    difficulty: 0,
    guidance: 'guided',
    now: () => 0,
  })
  session.attach(world)
  const task = new TaskSession(world, { procedure: { ...lab, stages } })
  session.begin()
  const asked = lab.stages.flatMap(({ steps }) => steps)
  // What is drawn has to be right at the end, although no step says so.
  const checks = new StepChecks(world, asked)
  const drawn = asked.filter((step) => step.stays === undefined && checks.stays(step)).map(({ id }) => id)
  const slipped = asked.find(({ id }) => id === slipAfter)
  let putRight = () => {}
  let isOver = false
  for (const [index, step] of stages.flatMap(({ steps }) => steps).entries()) {
    const problem = doStep(world, session, step, piecesOf(lab.materials, step.target))
    const { check } = asked[index]!
    if ('property' in check && notYet.includes(check.property)) missing.add(check.property)
    if (session.alarm) problems.push(`${step.id}: stopped by ${session.alarm.id}`)
    else if (problem || !session.isDone(step.id))
      problems.push(`${step.id}: ${problem ?? session.feedback?.text ?? 'not done'}`)
    if (problems.length) break
    if (!slipped || index !== Math.max(asked.indexOf(slipped), asked.length - 2)) continue
    // The Check of the last step ends a lab. A task goes on until the learner hands it in.
    isOver = session.result !== undefined
    putRight = slip(world, slipped)
  }
  if (slipped) {
    const passed = () => session.result?.passed === true
    // A look at the same drawing can be the last step, and notices it as well. Otherwise the step opens again.
    const last = asked.at(-1)!
    const isSeen = problems.length > 0 && last.action === 'inspect' && last.target === slipped.target
    const isOpen = !problems.length && !passed() && !session.isDone(slipped.id)
    const noticed = (isOver || isSeen || isOpen) && !task.passed.includes(slipped.id)
    if (!problems.length && !isOver) {
      putRight()
      // A look that the slip has undone has to be taken again.
      for (const step of stages.flatMap(({ steps }) => steps))
        if (step.until && step.stays && !session.isDone(step.id))
          doStep(world, session, step, piecesOf(lab.materials, step.target))
      session.check()
      // A look that counts only until the drawing is changed has to be taken again.
      for (const step of asked)
        if (step.until && !session.isDone(step.id))
          doStep(world, session, step, piecesOf(lab.materials, step.target))
      if (!passed()) problems.push('does not end after it was put right')
    }
    return { problems, missing, passed: task.passed, drawn, noticed }
  }
  if (!problems.length && !(session.result?.accuracy === 1 && session.result.safety === 1))
    problems.push(`ends with ${JSON.stringify(session.result)}`)
  // What an assessment would count, which gives no hints and takes a setting only once the learner goes on.
  return { problems, missing, passed: task.passed, drawn, noticed: false }
}
