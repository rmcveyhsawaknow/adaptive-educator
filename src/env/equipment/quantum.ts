import type { Consequence, Thing, World } from '../interaction/world'
import { number, tidy, tidyList } from './numbers'
import { arrange } from './order'
import type { Catalog, Values } from './outfit'

// A small quantum computer that works out every state exactly. No three.js here. `quantum-models.ts` draws it.
//
// The state is a density matrix, because noise turns one state into a mix of several. With 5 qubits it has 32 by 32
// entries, which is little work for any phone. Qubit 1 is the first digit of a result, so "10" means that qubit 1
// gave 1 and qubit 2 gave 0.

export const MOST_QUBITS = 5
export const MOST_GATES = 16
const SHOTS = [1, 10, 100, 1000, 4000]
const BASES = ['z', 'x', 'y'] as const
type Basis = (typeof BASES)[number]

const between = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))
export const qubitsOf = (values: Values = {}): number =>
  between(Math.round(values.qubits ?? 2), 1, MOST_QUBITS)
const each = (count: number) => Array.from({ length: count }, (_, i) => i + 1)

const wire = (property: string, name: string, value: number) =>
  number(property, name, {
    min: 1,
    max: MOST_QUBITS,
    value,
    moves: ['Move it to the next qubit', 'Move it to the qubit before'],
  })
const place = number('position', 'place in the circuit', {
  min: 1,
  max: MOST_GATES,
  value: 0,
  on: ['quantum-board'],
  among: true,
  moves: ['Move it later', 'Move it earlier'],
})
const gate = (name: string, about: string) => ({
  name,
  about,
  movable: true,
  controls: (values: Values = {}) => [wire('qubit', 'qubit', values.qubit ?? 1), place],
})
const turning = (name: string, about: string) => ({
  name,
  about,
  movable: true,
  controls: (values: Values = {}) => [
    wire('qubit', 'qubit', values.qubit ?? 1),
    number('angle', 'angle', {
      min: -180,
      max: 180,
      step: values['angle-step'] ?? 15,
      value: values.angle ?? 90,
      unit: '°',
    }),
    place,
  ],
})
const controlled = (name: string, about: string) => ({
  name,
  about,
  movable: true,
  controls: (values: Values = {}) => [
    wire('control', 'control qubit', values.control ?? 1),
    wire('qubit', 'target qubit', values.qubit ?? 2),
    place,
  ],
})

export const QUANTUM = {
  'quantum-board': {
    name: 'quantum board',
    about: (values) => {
      const count = qubitsOf(values)
      return `A board with ${count === 1 ? 'one line for one qubit' : `${count} lines, one for each qubit, with qubit 1 at the top`}. Every qubit starts as 0. Gates go on the lines and work from left to right. At the right end each qubit is measured. Below are a bar for each result${count > 4 ? ', but only for 16 of them at a time,' : ''} and a sphere for each qubit, with an arrow that points up for 0 and down for 1.${values?.['flip-noise'] || values?.['phase-noise'] ? ' The machine is noisy, as real ones are.' : ''}`
    },
    holds: {
      action: 'place',
      only: [
        'gate-x',
        'gate-z',
        'gate-h',
        'gate-s',
        'gate-t',
        'gate-ry',
        'gate-phase',
        'gate-cnot',
        'gate-cz',
        'gate-toffoli',
        'gate-mark',
        'gate-spread',
        'gate-wait',
      ],
      capacity: MOST_GATES,
    },
    controls: (values = {}) => {
      const asked = values.shots ?? 1000
      const shots = SHOTS.reduce((best, one) =>
        Math.abs(one - asked) < Math.abs(best - asked) ? one : best,
      )
      const noise = (property: string, name: string) =>
        number(property, name, { min: 0, max: 50, value: between(values[property] ?? 0, 0, 50), unit: '%' })
      return [
        { type: 'switch', property: 'on', name: 'machine', on: false },
        {
          type: 'choice',
          property: 'shots',
          name: 'number of shots',
          options: SHOTS.map((many) => ({ value: `${many}`, label: `${many}` })),
          value: `${shots}`,
        },
        ...each(values['read-controls'] ? qubitsOf(values) : 0).map((qubit) => ({
          type: 'choice' as const,
          property: `read-${qubit}`,
          name: `measurement of qubit ${qubit}`,
          options: BASES.map((basis) => ({ value: basis, label: `the ${basis.toUpperCase()} direction` })),
          value: 'z',
        })),
        ...(values['noise-controls']
          ? [noise('flip-noise', 'chance of a bit flip'), noise('phase-noise', 'chance of a phase flip')]
          : []),
      ]
    },
  },
  'gate-x': gate('X gate', 'It swaps 0 and 1. On the sphere it is half a turn around the X direction.'),
  'gate-z': gate(
    'Z gate',
    'It keeps 0 and turns the phase of 1 by 180 degrees. On the sphere it is half a turn around the upright line.',
  ),
  'gate-h': gate(
    'H gate',
    'The Hadamard gate. It turns 0 into an equal mix of 0 and 1 with a fixed phase, called a superposition. A second one turns it back.',
  ),
  'gate-s': gate('S gate', 'It turns the phase of 1 by 90 degrees. Two of them make a Z gate.'),
  'gate-t': gate('T gate', 'It turns the phase of 1 by 45 degrees. Two of them make an S gate.'),
  'gate-ry': turning(
    'RY gate',
    'It tips the arrow on the sphere from 0 toward 1 by the angle you set. This changes the chances.',
  ),
  'gate-phase': turning(
    'phase gate',
    'It turns the phase of 1 by the angle you set. On the sphere it is a turn around the upright line, which some books call RZ.',
  ),
  'gate-cnot': controlled('CNOT gate', 'It flips the target qubit when the control qubit is 1.'),
  'gate-cz': controlled(
    'CZ gate',
    'It turns the phase by 180 degrees when both of its qubits are 1. Control and target can swap places.',
  ),
  'gate-toffoli': {
    name: 'Toffoli gate',
    about: 'It has two control qubits, and flips the target qubit when both of them are 1.',
    movable: true,
    controls: (values: Values = {}) => [
      wire('control', 'first control qubit', values.control ?? 1),
      wire('second-control', 'second control qubit', values['second-control'] ?? 2),
      wire('qubit', 'target qubit', values.qubit ?? 3),
      place,
    ],
  },
  'gate-mark': {
    name: 'mark tile',
    about: ({ hidden, result } = {}) =>
      `It works on all qubits at once and turns the phase of one result by 180 degrees, which changes no chance yet. ${hidden ? 'Which result it marks is a secret.' : result === undefined ? 'You set which result it marks.' : `It marks result number ${result}, counted from 0.`}`,
    movable: true,
    controls: ({ result }: Values = {}) => [
      ...(result === undefined
        ? [
            number('result', 'marked result', {
              min: 0,
              max: 2 ** MOST_QUBITS - 1,
              value: 0,
              show: (row) => `number ${row}, in digits ${row.toString(2).padStart(MOST_QUBITS, '0')}`,
            }),
          ]
        : []),
      place,
    ],
  },
  'gate-spread': {
    name: 'spread tile',
    about:
      'It works on all qubits at once and is the second half of a search. It mirrors the amount of each result at the average of all of them, so a marked result grows.',
    movable: true,
    controls: [place],
  },
  'gate-wait': gate(
    'wait tile',
    'The qubit does nothing for one step. A perfect qubit stays as it is, and noise can change it.',
  ),
} satisfies Catalog

export const isQuantum = (equipment = ''): boolean => Object.hasOwn(QUANTUM, equipment)
export type GateKind = Exclude<keyof typeof QUANTUM, 'quantum-board'>
export interface Gate {
  kind: GateKind
  /** The target, or 0 for a tile that works on all qubits */
  qubit: number
  controls: number[]
  /** Which result a mark tile marks */
  result?: number
  /** The learner must not hear which one it is. */
  hidden?: boolean
  /** In degrees */
  angle: number
}

export const worksOnAll = ({ kind }: { kind: GateKind }) => kind === 'gate-mark' || kind === 'gate-spread'
const usedBy = (gate: Gate, qubits: number) =>
  worksOnAll(gate) ? each(qubits) : [gate.qubit, ...gate.controls]

// --- The state ---

/** A square of complex numbers, row by row. */
export interface State {
  qubits: number
  size: number
  re: Float64Array
  im: Float64Array
}

export function zeros(qubits: number): State {
  const size = 1 << qubits
  const state = { qubits, size, re: new Float64Array(size * size), im: new Float64Array(size * size) }
  state.re[0] = 1
  return state
}

/** The place of a qubit's digit in the number of a row. */
const bitOf = ({ qubits }: State, qubit: number) => 1 << (qubits - qubit)

type Complex = readonly [re: number, im: number]
/** What a gate does to one qubit: from 0 to 0, from 1 to 0, from 0 to 1 and from 1 to 1. */
type Matrix = readonly [Complex, Complex, Complex, Complex]
const [NONE, ONE]: Complex[] = [
  [0, 0],
  [1, 0],
]
const HALF: Complex = [Math.SQRT1_2, 0]
const turned = (degrees: number): Matrix => {
  const angle = (degrees * Math.PI) / 180
  return [ONE!, NONE!, NONE!, [Math.cos(angle), Math.sin(angle)]]
}
const FLIP: Matrix = [NONE!, ONE!, ONE!, NONE!]
const HADAMARD: Matrix = [HALF, HALF, HALF, [-Math.SQRT1_2, 0]]

function matrixOf({ kind, angle }: Gate): Matrix | null {
  switch (kind) {
    case 'gate-x':
    case 'gate-cnot':
    case 'gate-toffoli':
      return FLIP
    case 'gate-z':
    case 'gate-cz':
      return turned(180)
    case 'gate-h':
      return HADAMARD
    case 'gate-s':
      return turned(90)
    case 'gate-t':
      return turned(45)
    case 'gate-phase':
      return turned(angle)
    case 'gate-ry': {
      const half = (angle * Math.PI) / 360
      const [c, s] = [Math.cos(half), Math.sin(half)]
      return [
        [c, 0],
        [-s, 0],
        [s, 0],
        [c, 0],
      ]
    }
    default:
      return null
  }
}

/** Turns the phase of one result by 180 degrees. */
function mark({ size, re, im }: State, result: number) {
  for (let other = 0; other < size; other++) {
    if (other === result) continue
    for (const at of [result * size + other, other * size + result]) {
      re[at]! *= -1
      im[at]! *= -1
    }
  }
}

/** Mirrors each column, and then each row, at its average. */
function spread({ size, re, im }: State) {
  for (const part of [re, im])
    for (const [along, across] of [
      [size, 1],
      [1, size],
    ] as const)
      for (let line = 0; line < size; line++) {
        let sum = 0
        for (let i = 0; i < size; i++) sum += part[line * across + i * along]!
        for (let i = 0; i < size; i++) {
          const at = line * across + i * along
          part[at] = (2 * sum) / size - part[at]!
        }
      }
}

/** Works on the rows, and then on the columns with the opposite phases. */
function turn(state: State, matrix: Matrix, qubit: number, controls: readonly number[] = []) {
  const { size, re, im } = state
  const bit = bitOf(state, qubit)
  const needed = controls.reduce((mask, control) => mask | bitOf(state, control), 0)
  for (const [side, sign] of [
    [0, 1],
    [1, -1],
  ] as const)
    for (let from = 0; from < size; from++) {
      if (from & bit || (from & needed) !== needed) continue
      for (let other = 0; other < size; other++) {
        const a = side ? other * size + from : from * size + other
        const b = side ? other * size + (from | bit) : (from | bit) * size + other
        const [ar, ai, br, bi] = [re[a]!, im[a]!, re[b]!, im[b]!]
        const mix = ([pr, pi]: Complex, [qr, qi]: Complex): Complex => [
          pr * ar - sign * pi * ai + qr * br - sign * qi * bi,
          pr * ai + sign * pi * ar + qr * bi + sign * qi * br,
        ]
        const [low, high] = [mix(matrix[0], matrix[1]), mix(matrix[2], matrix[3])]
        re[a] = low[0]
        im[a] = low[1]
        re[b] = high[0]
        im[b] = high[1]
      }
    }
}

export interface Noise {
  /** Chances from 0 to 1 */
  flip: number
  phase: number
  /** Only waiting is noisy, and the gates are perfect. */
  quietGates: boolean
}
const QUIET: Noise = { flip: 0, phase: 0, quietGates: false }

function disturb(state: State, qubit: number, { flip, phase }: Noise) {
  const { size, re, im } = state
  const bit = bitOf(state, qubit)
  if (flip > 0)
    for (let row = 0; row < size; row++) {
      if (row & bit) continue
      for (let column = 0; column < size; column++) {
        const [a, b] = [row * size + column, (row | bit) * size + (column ^ bit)]
        for (const part of [re, im]) {
          const [x, y] = [part[a]!, part[b]!]
          part[a] = (1 - flip) * x + flip * y
          part[b] = (1 - flip) * y + flip * x
        }
      }
    }
  if (phase > 0)
    for (let i = 0; i < re.length; i++) {
      if (!((Math.floor(i / size) ^ (i % size)) & bit)) continue
      re[i]! *= 1 - 2 * phase
      im[i]! *= 1 - 2 * phase
    }
}

export function runCircuit(qubits: number, gates: readonly Gate[], noise: Noise = QUIET): State {
  const state = zeros(qubits)
  for (const one of gates) {
    const matrix = matrixOf(one)
    if (matrix) turn(state, matrix, one.qubit, one.controls)
    else if (one.kind === 'gate-mark') mark(state, one.result ?? 0)
    else if (one.kind === 'gate-spread') spread(state)
    if (one.kind === 'gate-wait' || !noise.quietGates)
      for (const qubit of usedBy(one, qubits)) disturb(state, qubit, noise)
  }
  return state
}

/** "10" for the third row of two qubits */
export const nameOf = (row: number, qubits: number) => row.toString(2).padStart(qubits, '0')

/** The chance of each result, when each qubit is measured in its direction. */
export function chancesOf(state: State, bases: readonly Basis[]): number[] {
  const copy = { ...state, re: state.re.slice(), im: state.im.slice() }
  for (const [i, basis] of bases.entries()) {
    if (basis === 'y') turn(copy, turned(-90), i + 1)
    if (basis !== 'z') turn(copy, HADAMARD, i + 1)
  }
  return Array.from({ length: copy.size }, (_, row) => Math.max(0, copy.re[row * (copy.size + 1)]!))
}

/** The part of the state that two qubits, or one, have alone. */
function partOf(state: State, kept: readonly number[]): State {
  const bits = kept.map((qubit) => bitOf(state, qubit))
  const all = bits.reduce((mask, bit) => mask | bit, 0)
  const small = zeros(kept.length)
  small.re[0] = 0
  const spread = (row: number) =>
    bits.reduce((sum, bit, i) => sum + (row & (1 << (bits.length - 1 - i)) ? bit : 0), 0)
  for (let row = 0; row < small.size; row++)
    for (let column = 0; column < small.size; column++)
      for (let rest = 0; rest < state.size; rest++) {
        if (rest & all) continue
        const from = (rest | spread(row)) * state.size + (rest | spread(column))
        small.re[row * small.size + column]! += state.re[from]!
        small.im[row * small.size + column]! += state.im[from]!
      }
  return small
}

/** Where the arrow of a qubit points: x, y and z, each from -1 to 1. It is short when the qubit is mixed. */
export function arrowOf(state: State, qubit: number): [x: number, y: number, z: number] {
  const { re, im } = partOf(state, [qubit])
  return [2 * re[1]!, -2 * im[1]!, re[0]! - re[3]!]
}

/**
 * Whether two qubits are entangled with each other. For two qubits the Peres-Horodecki test is exact, and it fails just
 * when the state with one side transposed has a determinant below zero (Augusiak, Demianowicz and Horodecki, 2008,
 * https://doi.org/10.1103/PhysRevA.77.030301).
 */
export function areEntangled(state: State, first: number, second: number): boolean {
  const { re, im } = partOf(state, [first, second])
  const rows = each(4).map((_, row) =>
    each(4).map((_, column): Complex => {
      const at = ((row & 2) | (column & 1)) * 4 + ((column & 2) | (row & 1))
      return [re[at]!, im[at]!]
    }),
  )
  const times = ([a, b]: Complex, [c, d]: Complex): Complex => [a * c - b * d, a * d + b * c]
  let determinant: Complex = [1, 0]
  for (let step = 0; step < 4; step++) {
    const size = ([a, b]: Complex) => Math.hypot(a, b)
    let best = step
    for (let row = step; row < 4; row++) if (size(rows[row]![step]!) > size(rows[best]![step]!)) best = row
    const pivot = rows[best]![step]!
    if (size(pivot) < 1e-12) return false
    if (best !== step) {
      ;[rows[best], rows[step]] = [rows[step]!, rows[best]!]
      determinant = [-determinant[0], -determinant[1]]
    }
    determinant = times(determinant, pivot)
    const [a, b] = pivot
    const inverse: Complex = [a / (a * a + b * b), -b / (a * a + b * b)]
    for (let row = step + 1; row < 4; row++) {
      const factor = times(rows[row]![step]!, inverse)
      rows[row] = rows[row]!.map(([c, d], column) => {
        const [e, f] = times(factor, rows[step]![column]!)
        return [c - e, d - f]
      })
    }
  }
  return determinant[0] < -1e-13
}

/** How close the state is to the one that a lab asks for, from 0 to 1. Nothing when the lab asks for none. */
export function matchOf({ qubits, size, re, im }: State, values: Values = {}): number | undefined {
  const target = Array.from({ length: size }, (_, row): Complex => {
    const amount = values[`target-${nameOf(row, qubits)}`] ?? 0
    const phase = ((values[`target-${nameOf(row, qubits)}-phase`] ?? 0) * Math.PI) / 180
    return [amount * Math.cos(phase), amount * Math.sin(phase)]
  })
  const whole = target.reduce((sum, [a, b]) => sum + a * a + b * b, 0)
  if (!whole) return undefined
  let match = 0
  for (const [row, [a, b]] of target.entries())
    for (const [column, [c, d]] of target.entries()) {
      const at = row * size + column
      match += (a * c + b * d) * re[at]! - (a * d - b * c) * im[at]!
    }
  return between(match / whole, 0, 1)
}

/** Draws results by chance. The same seed always gives the same ones. */
export function sample(chances: readonly number[], shots: number, seed: number): number[] {
  let state = Math.round(seed) | 0
  const next = () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
  const counts = chances.map(() => 0)
  const whole = chances.reduce((sum, chance) => sum + chance, 0)
  const last = chances.findLastIndex((chance) => chance > 1e-12)
  for (let shot = 0; shot < shots; shot++) {
    let left = next() * whole
    const found = chances.findIndex((chance) => chance > 1e-12 && (left -= chance) < 0)
    counts[found < 0 ? last : found]!++
  }
  return counts
}

// --- The board ---

const CONTROLS: Partial<Record<GateKind, string[]>> = {
  'gate-cnot': ['control'],
  'gate-cz': ['control'],
  'gate-toffoli': ['control', 'second-control'],
}
export const gateOf = (world: World, id: string): Gate => {
  const kind = world.thing(id).equipment as GateKind
  return {
    kind,
    qubit: Number(world.value(id, 'qubit') ?? 0),
    controls: (CONTROLS[kind] ?? []).map((property) => Number(world.value(id, property))),
    angle: Number(world.value(id, 'angle') ?? 0),
    ...(kind === 'gate-mark'
      ? { result: Number(world.value(id, 'result')), hidden: Boolean(world.thing(id).values?.hidden) }
      : {}),
  }
}
export const hasAngle = (kind: GateKind) => kind === 'gate-ry' || kind === 'gate-phase'

/** Such as "RY by 90° on qubit 1" */
function said({ kind, qubit, controls, angle, result, hidden }: Gate, qubits: number): string {
  const name = QUANTUM[kind].name.replace(/ (gate|tile)$/, '')
  if (kind === 'gate-spread') return `${name} on all`
  if (kind === 'gate-mark') return hidden ? 'mark on a secret result' : `mark on ${nameOf(result!, qubits)}`
  if (controls.length) return `${name} from ${tidyList(controls.map(String))} to ${qubit}`
  return `${name}${hasAngle(kind) ? ` by ${angle}°` : ''} on ${qubit}`
}
/** For checks, such as "h-1-cnot-1-2" */
const written = (gates: readonly Gate[]) =>
  gates
    .map(({ kind, qubit, controls, angle }) =>
      [
        kind.replace('gate-', ''),
        ...(hasAngle(kind) ? [angle] : []),
        ...controls,
        ...(qubit ? [qubit] : []),
      ].join('-'),
    )
    .join('-') || 'none'

const problemOf = (gate: Gate, qubits: number): string | undefined => {
  if (worksOnAll(gate))
    return (gate.result ?? 0) >= 2 ** qubits
      ? `The mark tile is set to a result that the board does not have. The last one is ${2 ** qubits - 1}.`
      : undefined
  const used = [...gate.controls, gate.qubit]
  if (used.some((qubit) => qubit > qubits))
    return `The ${QUANTUM[gate.kind].name} is set to qubit ${Math.max(...used)}, and the board has ${qubits === 1 ? 'only one' : `only ${qubits}`}.`
  if (new Set(used).size < used.length)
    return `The ${QUANTUM[gate.kind].name} needs ${used.length} different qubits, and it has qubit ${used.find((qubit, i) => used.indexOf(qubit) !== i)} twice.`
  return undefined
}

/** How many steps it takes when gates on different qubits work at the same time */
function depthOf(gates: readonly Gate[], qubits: number): number {
  const busy = Array<number>(qubits + 1).fill(0)
  for (const gate of gates) {
    const used = usedBy(gate, qubits)
    const end = Math.max(...used.map((one) => busy[one]!)) + 1
    for (const one of used) busy[one] = end
  }
  return Math.max(...busy)
}

const percent = (chance: number) => `${Number((chance * 100).toFixed(1))} %`
/** The likely results, the most likely one first */
function top(numbers: readonly number[], qubits: number, tell: (value: number) => string): string {
  const all = numbers
    .map((value, row) => ({ value, name: nameOf(row, qubits) }))
    .filter(({ value }) => value > 0.0005)
    .sort((a, b) => b.value - a.value)
  const many = 8
  const told = all.slice(0, many).map(({ value, name }) => `${tell(value)} for ${name}`)
  if (all.length <= many) return tidyList(told)
  const [least, next, last] = [all[many - 1]!, all[many]!, all.at(-1)!].map(({ value }) => tell(value))
  const rest = least === last ? 'the same' : least === next ? 'as much or less' : 'less'
  return `${told.join(', ')} and ${rest} for ${all.length - many} others`
}

function pointing([x, y, z]: readonly number[]): { length: number; theta: number; phi: number } {
  const length = Math.hypot(x!, y!, z!)
  const flat = Math.hypot(x!, y!)
  const degrees = (angle: number) => Number(((angle * 180) / Math.PI).toFixed(3)) + 0
  const phi = flat < 1e-6 ? 0 : degrees(Math.atan2(y!, x!))
  return { length: tidy(length), theta: degrees(Math.atan2(flat, z!)), phi: phi === -180 ? 180 : phi }
}
/** For someone who cannot see the sphere */
function direction(arrow: readonly number[]): string {
  const { length, theta, phi } = pointing(arrow)
  if (length < 0.005) return 'no direction of its own'
  const where =
    theta < 0.05
      ? 'straight up, at 0'
      : theta > 179.95
        ? 'straight down, at 1'
        : `${Number(theta.toFixed(1))}° from the top with a phase of ${Number(phi.toFixed(1))}°`
  return length > 0.995 ? where : `${where}, with an arrow only ${percent(length)} long`
}

const isBoard = ({ equipment }: Thing) => equipment === 'quantum-board'
const lyingOn = (world: World, id: string) => {
  const at = world.placeOf(id)
  return at.at === 'on' ? at.id : undefined
}
/** The tiles on a board, from left to right */
export const tilesOn = (world: World, board: string): string[] =>
  world.things
    .filter(({ id }) => lyingOn(world, id) === board)
    .map(({ id }) => id)
    .sort((a, b) => Number(world.value(a, 'position')) - Number(world.value(b, 'position')))

export interface Shown {
  chances: number[]
  arrows: [number, number, number][]
}

export function readBoard(world: World, id: string, tiles: readonly string[]) {
  const { values } = world.thing(id)
  const qubits = qubitsOf(values)
  const read = (property: string) => world.value(id, property)
  const gates = tiles.map((tile) => gateOf(world, tile))
  const problem = gates.map((one) => problemOf(one, qubits)).find(Boolean)
  const state = runCircuit(
    qubits,
    // A gate that cannot work is left out until it is put right.
    gates.filter((one) => !problemOf(one, qubits)),
    {
      flip: between(Number(read('flip-noise') ?? 0), 0, 50) / 100,
      phase: between(Number(read('phase-noise') ?? 0), 0, 50) / 100,
      quietGates: Boolean(values?.['quiet-gates']),
    },
  )
  const bases = each(qubits).map((qubit) => (read(`read-${qubit}`) ?? 'z') as Basis)
  const chances = chancesOf(state, bases).map((chance) => (chance < 1e-9 ? 0 : tidy(chance)))
  const arrows = each(qubits).map((qubit) => arrowOf(state, qubit))
  return { qubits, gates, problem, state, bases, chances, arrows }
}

/** Whether the chances and the spheres are covered: until the machine has run, or with 2 for good */
export const isCovered = (world: World, id: string): boolean => {
  const hides = world.thing(id).values?.['hide-chances'] ?? 0
  return hides > 1 || (hides > 0 && world.value(id, 'on') !== true)
}

/** "50 %", when the board has a target and may show how close the circuit is to it */
export function shownMatch(world: World, id: string): string | undefined {
  const match = world.value(id, 'match')
  if (typeof match !== 'number' || world.isTest || isCovered(world, id)) return undefined
  // Only a circuit that is right may read as 100 %.
  return percent(match > 0.999 ? 1 : Math.min(match, 0.998))
}

/** No tile can be set to a qubit that no board has. */
function limitWires(world: World, most: number) {
  for (const thing of world.things) {
    if (!isQuantum(thing.equipment)) continue
    for (const control of thing.controls ?? []) {
      if (control.type !== 'number') continue
      const value = Number(world.value(thing.id, control.property))
      if (['qubit', 'control', 'second-control'].includes(control.property))
        control.max = Math.max(most, value)
      if (control.property === 'result') {
        control.max = Math.max(2 ** most - 1, value)
        control.show = (row) => `number ${row}, in digits ${nameOf(row, most)}`
      }
    }
    // With one qubit there is nothing to choose.
    thing.controls = thing.controls?.filter(
      ({ property }) => property !== 'qubit' || most > 1 || world.value(thing.id, 'qubit') !== 1,
    )
  }
}

export function simulateQuantum(world: World): void {
  const boards = world.things
    .filter(isBoard)
    .map(({ id }) => ({ id, order: arrange(world, id, 'circuit'), seen: '', runs: 0 }))
  if (!boards.length) return
  limitWires(world, Math.max(...boards.map(({ id }) => qubitsOf(world.thing(id).values))))

  const settle = (board: (typeof boards)[number]): { gates: string; result: string } => {
    const { id, order } = board
    const { values } = world.thing(id)
    const { qubits, gates, problem, state, bases, chances, arrows } = readBoard(world, id, order())
    const running = world.value(id, 'on') === true
    const shots = running ? Number(world.value(id, 'shots')) : 0
    const counts = sample(chances, shots, (values?.seed ?? 1) * 1000 + board.runs)
    const match = matchOf(state, values)
    const real = gates.filter(({ kind }) => kind !== 'gate-wait')
    const results: Record<string, number | string | boolean> = {
      circuit: written(gates),
      gates: real.length,
      depth: problem ? 0 : depthOf(gates, qubits),
      taken: shots,
      match: problem || match === undefined ? 'none' : tidy(match),
    }
    for (const [row, chance] of chances.entries()) {
      results[`chance-${nameOf(row, qubits)}`] = chance
      results[`count-${nameOf(row, qubits)}`] = counts[row]!
    }
    for (const [i, arrow] of arrows.entries()) {
      const { length, theta, phi } = pointing(arrow)
      const own = length < 1e-6
      results[`length-${i + 1}`] = length
      results[`theta-${i + 1}`] = own ? 'none' : theta
      results[`phi-${i + 1}`] = own ? 'none' : phi
      for (let other = i + 2; other <= qubits; other++)
        results[`entangled-${i + 1}-${other}`] = areEntangled(state, i + 1, other)
    }
    for (const [property, value] of Object.entries(results)) world.setValue(id, property, value)

    const words = gates.length
      ? `the circuit is ${gates.map((one) => said(one, qubits)).join(', then ')}`
      : 'no gates yet'
    const other = bases.flatMap((basis, i) =>
      basis === 'z' ? [] : [`qubit ${i + 1} in the ${basis.toUpperCase()} direction`],
    )
    const measured = other.length ? `, measuring ${tidyList(other)}` : ''
    const covered = isCovered(world, id)
    const result = [
      shownMatch(world, id) ? `the match with the target is ${shownMatch(world, id)}` : '',
      covered ? '' : `the chances${measured} are ${top(chances, qubits, percent)}`,
      running ? `${shots} ${shots === 1 ? 'shot' : 'shots'} gave ${top(counts, qubits, String)}` : '',
    ]
      .filter(Boolean)
      .join('; ')
    const spheres = covered
      ? `the chances are covered${values!['hide-chances']! > 1 ? '' : ' until the machine runs'}`
      : `${qubits === 1 ? 'the arrow points' : 'the arrows point'}: ${arrows.map((arrow, i) => `qubit ${i + 1} ${direction(arrow)}`).join('; ')}`
    world.setNote(id, [words, problem?.replace(/\.$/, ''), result, spheres].filter(Boolean).join('; '))
    return {
      gates: problem ? `${words}. ${problem} It is left out until that is put right` : words,
      result,
    }
  }
  /** What the results depend on */
  const setting = ({ id, order }: (typeof boards)[number]) =>
    JSON.stringify([
      order().map((tile) => gateOf(world, tile)),
      world.thing(id).controls?.map(({ property }) => property !== 'on' && world.value(id, property)),
    ])
  const start = (board: (typeof boards)[number]) => {
    board.seen = setting(board)
    settle(board)
  }
  boards.forEach(start)
  world.subscribe((outcome) => {
    // A lesson can set things out without a deed.
    if (!outcome) boards.forEach(start)
  })

  world.addGuard(({ action, target, to, property, value }) => {
    if (action === 'place' && boards.some(({ id }) => id === to)) {
      if (!Object.hasOwn(QUANTUM, world.thing(target).equipment ?? '')) return null
      const qubits = qubitsOf(world.thing(to!).values)
      const placed = gateOf(world, target)
      const { controls, qubit } = placed
      if (worksOnAll(placed)) return problemOf(placed, qubits) ?? null
      if (controls.length >= qubits)
        return `The ${world.thing(target).name} works on ${controls.length + 1} qubits, and the board has only ${qubits === 1 ? 'one' : qubits}.`
      const far = Math.max(qubit, ...controls)
      return far > qubits
        ? `The ${world.thing(target).name} is set to qubit ${far}, and the board has only ${qubits === 1 ? 'one' : qubits}. Set another qubit first.`
        : null
    }
    if (action === 'set' && ['qubit', 'control', 'second-control'].includes(property ?? '')) {
      const board = lyingOn(world, target)
      if (!boards.some(({ id }) => id === board)) return null
      const qubits = qubitsOf(world.thing(board!).values)
      return Number(value) > qubits
        ? `The board has only ${qubits === 1 ? 'one qubit' : `${qubits} qubits`}.`
        : null
    }
    const board = boards.find(({ id }) => id === target)
    if (action !== 'switch-on' || !board) return null
    const { problem } = readBoard(world, target, board.order())
    return problem ? `The machine does not start. ${problem}` : null
  })

  world.addEffect(({ action, target }): Consequence | undefined => {
    if (action === 'travel' || action === 'inspect') return undefined
    const messages: string[] = []
    for (const board of boards) {
      const { id } = board
      const started = action === 'switch-on' && target === id
      const now = setting(board)
      const changed = now !== board.seen
      board.seen = now
      if (!started && !changed && target !== id) continue
      const stopped = changed && world.value(id, 'on') === true
      if (stopped) world.setValue(id, 'on', false)
      if (started) board.runs++
      const { gates, result } = settle(board)
      const sentence = (words: string) => `${words[0]!.toUpperCase()}${words.slice(1)}.`
      if (stopped) messages.push('The counts are cleared, because the board changed.')
      if (changed && target !== id) messages.push(sentence(gates))
      if (result) messages.push(sentence(result))
    }
    return messages.length ? { message: messages.join(' ') } : undefined
  })
}
