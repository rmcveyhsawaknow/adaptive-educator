import type { Equipment } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { number, runModels } from '../lab/model-table'
import { within } from './logger'

// Logic gates and flip-flops on a board. Each chip says where its inputs come from, so no wire has to be drawn by hand.
// No three.js here.

export const PLACES = 8
/** Switches of the board, from A on */
const SWITCHES = 4
export const letterOf = (i: number) => 'ABCD'[i]!
/** What an input can be joined to: nothing, a switch, or the output of the chip in a place */
export type Source = number
export const sourceName = (source: Source) =>
  source === 0 ? 'nothing' : source <= SWITCHES ? letterOf(source - 1) : `chip ${source - SWITCHES}`
export const sourceOfChip = (place: number) => SWITCHES + place

interface Kind {
  about: string
  inputs: 1 | 2
  /** The output for its inputs. A flip-flop only changes on a clock pulse. */
  out?(a: boolean, b: boolean): boolean
}
export const KINDS = {
  'chip-and': { about: 'Its output is 1 when both inputs are 1.', inputs: 2, out: (a, b) => a && b },
  'chip-or': { about: 'Its output is 1 when at least one input is 1.', inputs: 2, out: (a, b) => a || b },
  'chip-not': { about: 'Its output is 1 when its input is 0.', inputs: 1, out: (a) => !a },
  'chip-nand': {
    about: 'Its output is 0 only when both inputs are 1.',
    inputs: 2,
    out: (a, b) => !(a && b),
  },
  'chip-nor': {
    about: 'Its output is 1 only when both inputs are 0.',
    inputs: 2,
    out: (a, b) => !(a || b),
  },
  'chip-xor': { about: 'Its output is 1 when its inputs differ.', inputs: 2, out: (a, b) => a !== b },
  'chip-flip-flop': {
    about:
      'It remembers one bit. On each clock pulse its output takes the value that its input had just before.',
    inputs: 1,
  },
} satisfies Record<string, Kind> as Record<string, Kind>

export interface Chip {
  kind: string
  inputs: readonly [Source, Source]
}
export type Chips = readonly (Chip | undefined)[]

/** Undefined is an output that never settles. */
export type Bit = boolean | undefined
const BITS = [false, true]

const reader = (switches: readonly boolean[], outputs: readonly Bit[]) => (source: Source) =>
  source === 0 ? false : source <= SWITCHES ? switches[source - 1] === true : outputs[source - SWITCHES - 1]
/** The output of a gate, also when it does not matter what an unsettled input is */
function outOf(out: NonNullable<Kind['out']>, a: Bit, b: Bit): Bit {
  const found = new Set(
    (a === undefined ? BITS : [a]).flatMap((x) => (b === undefined ? BITS : [b]).map((y) => out(x, y))),
  )
  return found.size === 1 ? [...found][0] : undefined
}

/** Lets the signals run through the chips until nothing changes, from the outputs they had before. */
export function settle(chips: Chips, switches: readonly boolean[], before: readonly Bit[]): Bit[] {
  // A gate that flickered may settle now. A flip-flop keeps what it has.
  const outputs = chips.map((chip, i) => (chip?.kind === 'chip-flip-flop' ? before[i] : before[i] === true))
  const read = reader(switches, outputs)
  /** Goes through all chips once, and gives back which outputs changed. */
  const round = () =>
    chips.flatMap((chip, i) => {
      const out = chip && KINDS[chip.kind]?.out
      if (!out) return []
      const next = outOf(out, read(chip.inputs[0]), read(chip.inputs[1]))
      if (next === outputs[i]) return []
      outputs[i] = next
      return [i]
    })
  const most = 2 * chips.length + 2
  for (let n = 0; n < most; n++) if (!round().length) return outputs
  // Some chase each other in a ring. Those are unknown, and so is what hangs on them alone.
  const restless = new Set(Array.from({ length: most }, round).flat())
  for (const i of restless) outputs[i] = undefined
  for (let isStill = false; !isStill;) {
    isStill = true
    chips.forEach((chip, i) => {
      const out = chip && KINDS[chip.kind]?.out
      if (!out || outputs[i] === undefined) return
      if (outOf(out, read(chip.inputs[0]), read(chip.inputs[1])) !== undefined) return
      outputs[i] = undefined
      isStill = false
    })
  }
  return outputs
}
/** All flip-flops take their inputs at the same moment. */
export function pulse(chips: Chips, switches: readonly boolean[], outputs: readonly Bit[]): Bit[] {
  const read = reader(switches, outputs)
  return settle(
    chips,
    switches,
    chips.map((chip, i) => (chip?.kind === 'chip-flip-flop' ? read(chip.inputs[0]) : outputs[i])),
  )
}
/** The outputs at the start, when all were 0, and after each pulse */
export function run(chips: Chips, switches: readonly boolean[], pulses: number): Bit[][] {
  const states = [
    settle(
      chips,
      switches,
      chips.map(() => false),
    ),
  ]
  for (let n = 0; n < pulses; n++) states.push(pulse(chips, switches, states.at(-1)!))
  return states
}
/** Whether a flip-flop has a say in the output of the chip in a place */
export function hasMemory(chips: Chips, place: number, seen = new Set<number>()): boolean {
  const chip = chips[place - 1]
  if (!chip || seen.has(place)) return false
  seen.add(place)
  return (
    chip.kind === 'chip-flip-flop' ||
    chip.inputs.some((source) => source > SWITCHES && hasMemory(chips, source - SWITCHES, seen))
  )
}
const digitOf = (bit: Bit) => (bit === undefined ? '?' : bit ? '1' : '0')
/**
 * One digit for each row of the truth table, from all inputs at 0 on. A is the leftmost input of a row.
 * It is "?" where the output never settles, or depends on what came before.
 */
export function table(chips: Chips, inputs: number, place: number): string {
  const starts = [
    () => false,
    () => true,
    (_: unknown, i: number) => i % 2 === 0,
    (_: unknown, i: number) => i % 2 === 1,
  ]
  return Array.from({ length: 2 ** inputs }, (_, row) => {
    const switches = Array.from({ length: inputs }, (_, i) => ((row >> (inputs - 1 - i)) & 1) === 1)
    const found = new Set(starts.map((start) => settle(chips, switches, chips.map(start))[place - 1]))
    return found.size === 1 ? digitOf([...found][0]) : '?'
  }).join('')
}

const STEPS = 8
const lampOf = (name: 'x' | 'y') =>
  number(name, `chip for lamp ${name.toUpperCase()}`, {
    min: 0,
    max: PLACES,
    step: 1,
    value: 0,
    show: (value) => (value ? `chip ${value}` : 'none'),
  })
const switchOf = (i: number) =>
  number(`switch-${letterOf(i).toLowerCase()}`, `switch ${letterOf(i)}`, {
    min: 0,
    max: 1,
    step: 1,
    value: 0,
    show: (value) => (value ? 'on' : 'off'),
  })
export const inputsOf = (values: Record<string, number> = {}) =>
  Math.round(within(values.inputs, 2, 1, SWITCHES))

const chip = (id: string, name: string): Equipment => ({
  name,
  about: `A small black chip with silver legs. ${KINDS[id]!.about}`,
  movable: true,
  controls: ['in-1', 'in-2'].slice(0, KINDS[id]!.inputs).map((property, i) =>
    number(property, KINDS[id]!.inputs === 1 ? 'input' : i ? 'second input' : 'first input', {
      min: 0,
      max: SWITCHES + PLACES,
      step: 1,
      value: 0,
      show: sourceName,
    }),
  ),
})
export const LOGIC = {
  'logic-board': {
    name: 'logic board',
    about: (values) =>
      `A board with ${PLACES} places for chips, ${inputsOf(values)} ${inputsOf(values) === 1 ? 'switch' : 'switches'}, a button for the clock, and two lamps, X and Y. A chip gets its number from its place: the first free one. You choose on each chip where its inputs come from, and on the board which chip lights which lamp.`,
    holds: {
      action: 'connect',
      only: Object.keys(KINDS),
      capacity: PLACES,
    },
    controls: (values) => [
      lampOf('x'),
      lampOf('y'),
      ...Array.from({ length: inputsOf(values) }, (_, i) => switchOf(i)),
      number('pulses', 'clock pulses since the start', {
        min: 0,
        max: 16,
        step: 1,
        value: 0,
        show: (value) => `${value} ${value === 1 ? 'pulse' : 'pulses'}`,
        moves: ['Give one more clock pulse', 'Start again and stop one clock pulse earlier'],
      }),
    ],
  },
  'chip-and': chip('chip-and', 'AND chip'),
  'chip-or': chip('chip-or', 'OR chip'),
  'chip-not': chip('chip-not', 'NOT chip'),
  'chip-nand': chip('chip-nand', 'NAND chip'),
  'chip-nor': chip('chip-nor', 'NOR chip'),
  'chip-xor': chip('chip-xor', 'XOR chip'),
  'chip-flip-flop': chip('chip-flip-flop', 'flip-flop'),
} satisfies Record<string, Equipment>

/** The chips on a board, by place */
export function chipsOn(world: World, board: string): Chips {
  const chips: (Chip | undefined)[] = Array.from({ length: PLACES }, () => undefined)
  for (const { id, equipment = '' } of world.things) {
    const place = world.placeOf(id)
    if (place.at !== 'on' || place.id !== board) continue
    const read = (property: string) => Number(world.value(id, property) ?? 0)
    chips[place.slot] = { kind: equipment, inputs: [read('in-1'), read('in-2')] }
  }
  return chips
}
export const switchesOn = (world: World, board: string) =>
  Array.from(
    { length: SWITCHES },
    (_, i) => world.value(board, `switch-${letterOf(i).toLowerCase()}`) === 1,
  )

interface Live {
  pulses: number
  kinds: (string | undefined)[]
  outputs: Bit[]
}
const LIVE = new WeakMap<World, Map<string, Live>>()
/**
 * What the outputs on a board are now. They follow from what came before, so a flip-flop and a ring of gates keep
 * their bit. With fewer pulses than before, everything starts again.
 */
export function outputsOn(world: World, board: string): Bit[] {
  const [chips, switches, pulses] = [
    chipsOn(world, board),
    switchesOn(world, board),
    Number(world.value(board, 'pulses')),
  ]
  const boards = LIVE.get(world) ?? new Map<string, Live>()
  LIVE.set(world, boards)
  const kinds = chips.map((chip) => chip?.kind)
  const last = boards.get(board)
  let outputs: Bit[]
  if (!last || pulses < last.pulses) outputs = run(chips, switches, pulses).at(-1)!
  else {
    // A chip that was just put in starts at 0.
    const before = last.outputs.map((bit, i) => (kinds[i] === last.kinds[i] ? bit : false))
    outputs = settle(chips, switches, before)
    for (let n = last.pulses; n < pulses; n++) outputs = pulse(chips, switches, outputs)
  }
  boards.set(board, { pulses, kinds, outputs })
  return outputs
}

export function simulateLogic(world: World): void {
  runModels(world, LOGIC, ({ id, equipment, read, show, say }) => {
    if (equipment !== 'logic-board') {
      const place = world.placeOf(id)
      const isOn = place.at === 'on'
      const inputs = isOn ? inputsOf(world.thing(place.id).values) : SWITCHES
      const name = (property: string) => {
        const source = read(property)
        const isMissing = source > inputs && source <= SWITCHES
        return `${sourceName(source)}${isMissing ? ', a switch that this board does not have' : ''}`
      }
      return say(
        `${isOn ? `it is chip ${place.slot + 1}, and ` : ''}${
          KINDS[equipment]!.inputs === 2
            ? `its inputs are joined to ${name('in-1')} and ${name('in-2')}`
            : `its input is joined to ${name('in-1')}`
        }`,
      )
    }
    const chips = chipsOn(world, id)
    const inputs = inputsOf(world.thing(id).values)
    const now = outputsOn(world, id)
    const steps = run(chips, switchesOn(world, id), STEPS - 1)
    const told = (['x', 'y'] as const).flatMap((lamp) => {
      const place = read(lamp)
      const isJoined = place > 0 && chips[place - 1] !== undefined
      const isTimed = isJoined && hasMemory(chips, place)
      const lit = isJoined ? now[place - 1] : undefined
      const rows = isJoined && !isTimed ? table(chips, inputs, place) : 'none'
      show({
        [`${lamp}-lit`]: lit ?? 'none',
        [`${lamp}-table`]: rows,
        [`${lamp}-steps`]: isTimed ? steps.map((state) => digitOf(state[place - 1])).join('') : 'none',
      })
      if (!isJoined) return []
      const state =
        lit === undefined
          ? 'flickers, because the signals chase each other in a ring'
          : lit
            ? 'is lit'
            : 'is dark'
      return [
        `lamp ${lamp.toUpperCase()} ${state}${
          isTimed
            ? ', and a flip-flop has a say in it, so there is no truth table'
            : `, and its truth table is ${told01(rows, inputs)}${rows.includes('?') ? ', where ? is a lamp that flickers or depends on what came before' : ''}`
        }`,
      ]
    })
    const list = chips.flatMap((chip, i) => {
      const words = chip && LOGIC[chip.kind as keyof typeof LOGIC].name.replace(' chip', '')
      return words ? [`chip ${i + 1} is ${/^[AOX]/.test(words) ? 'an' : 'a'} ${words}`] : []
    })
    show({ chips: list.length })
    say(
      [
        ...told,
        ...(told.length ? [] : ['no lamp is joined to a chip']),
        list.length ? list.join(', ') : 'there is no chip on it',
      ]
        .map((words, i) => (i ? words[0]!.toUpperCase() + words.slice(1) : words))
        .join('. '),
    )
  })
}
/** Such as "0 for 00, 1 for 01" */
const told01 = (rows: string, inputs: number) =>
  [...rows].map((digit, row) => `${digit} for ${row.toString(2).padStart(inputs, '0')}`).join(', ')
