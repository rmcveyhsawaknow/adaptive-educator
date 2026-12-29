import type { Catalog, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { soundOf } from '../sound/pitch'
import { choice, number, runModels } from './model-table'

// Magnets, light, waves, collisions and heat at the physics table. docs/environments/science-lab.md says what each
// model leaves out. No three.js here. `forces-models.ts` draws them.

const tidy = (value: number, digits = 2) => Number(value.toFixed(digits)) + 0
const DEGREES = 180 / Math.PI

// --- Magnets and materials ---

/** Newtons between two bar magnets, by the gap in centimeters. It falls off fast. */
export const magnetForce = (gap: number) => 8 / (gap + 1) ** 2

export interface Material {
  name: string
  about: string
  conducts: boolean
  magnetic: boolean
}
const material = (name: string, about: string, conducts: boolean, magnetic: boolean): Material => ({
  name,
  about,
  conducts,
  magnetic,
})
export const MATERIALS: Record<number, Material> = {
  1: material('iron', 'A dark gray, heavy bar of metal.', true, true),
  2: material('aluminum', 'A pale gray, light bar of metal.', true, false),
  3: material('copper', 'A shiny, reddish bar of metal.', true, false),
  4: material('wood', 'A light brown bar with a grain.', false, false),
  5: material(
    'plastic',
    'A smooth, bright bar that is light and a little warm to the touch.',
    false,
    false,
  ),
  6: material('glass', 'A clear, hard, smooth bar.', false, false),
  7: material('rubber', 'A black bar that bends.', false, false),
}
export const materialOf = ({ material = 1 }: Values = {}) =>
  Object.hasOwn(MATERIALS, material) ? material : 1

/** Millitesla in the middle of a coil that is 10 cm long. An iron core makes it about 20 times as strong. */
export const coilStrength = (turns: number, amps: number, iron: boolean) =>
  4 * Math.PI * 1e-7 * (turns / 0.1) * amps * 1000 * (iron ? 20 : 1)

// --- Light ---

const INDEX: Record<string, number> = { glass: 1.5, water: 1.33 }
/** Where a ray goes at a surface. Angles are from the line that stands straight on it. */
export function bend(piece: string, angle: number, from: string) {
  const index = INDEX[piece]
  if (index === undefined) return { 'out-angle': angle, path: 'reflected' }
  const sine = Math.sin(angle / DEGREES) * (from === 'inside' ? index : 1 / index)
  // From inside, a flat ray does not get out at all.
  if (sine > 1) return { 'out-angle': angle, path: 'reflected' }
  return { 'out-angle': tidy(Math.asin(sine) * DEGREES, 1), path: 'refracted' }
}

export const focalOf = ({ focal = 10 }: Values = {}) => focal || 10
/** How far the screen can go behind the lens, in centimeters. */
export const RAIL = 60
/** The thin lens formula, in centimeters. */
export function image(distance: number, focal: number) {
  const inverse = 1 / focal - 1 / distance
  if (Math.abs(inverse) < 1e-9) return { image: 'none', 'image-distance': 'none', size: 'none' }
  const at = 1 / inverse
  return {
    image: at > 0 ? 'real' : 'virtual',
    'image-distance': tidy(Math.abs(at), 1),
    size: tidy(Math.abs(at / distance)),
  }
}

// --- Waves and sound ---

/** Meters a second along the spring. */
export const SPEEDS: Record<string, number> = { loose: 2, tight: 4 }
/** Turns a second of a string, by its length in centimeters. Four times the pull gives twice the pitch. */
export const pitch = (length: number, pull: number) => (80 * Math.sqrt(pull)) / (2 * (length / 100))

// --- Motion and heat ---

/** Two carts on a track without friction. Springs lose no energy, and clay makes the carts stick together. */
export function collide(mass1: number, speed1: number, mass2: number, speed2: number, sticky: boolean) {
  const energy = (a: number, b: number) => tidy((mass1 * a * a + mass2 * b * b) / 2, 3)
  const momentum = mass1 * speed1 + mass2 * speed2
  const total = mass1 + mass2
  // The left one has to be the faster one to reach the other.
  const meet = speed1 > speed2
  const together = momentum / total
  const [after1, after2] = !meet
    ? [speed1, speed2]
    : sticky
      ? [together, together]
      : [2 * together - speed1, 2 * together - speed2]
  return {
    meet,
    'after-1': tidy(after1),
    'after-2': tidy(after2),
    momentum: tidy(momentum, 3),
    'energy-before': energy(speed1, speed2),
    'energy-after': energy(after1, after2),
  }
}

/** The speed of the blue cart, less than 0 to the left. */
export const bluePace = (speed: number, way: string) => (way === 'left' ? -speed : speed) + 0

/** How much of the difference to the room is lost each minute. */
export const LOSS: Record<string, number> = { none: 0.05, foam: 0.02, 'foam-and-a-lid': 0.008 }
export const cooled = (minutes: number, wrap: string) => 20 + 60 * Math.exp(-LOSS[wrap]! * minutes)

const BOX_MASS = 2
/** Newtons that rough ground can hold back. */
const GRIP: Record<string, number> = { ice: 0, 'rough-wood': 3 }
/** Pushes to the right count as more than 0. */
export function push(fromLeft: number, fromRight: number, ground: string) {
  const pushes = fromLeft - fromRight
  const net = Math.sign(pushes) * Math.max(0, Math.abs(pushes) - GRIP[ground]!)
  return {
    net: tidy(net),
    acceleration: tidy(net / BOX_MASS),
    moves: net > 0 ? 'right' : net < 0 ? 'left' : 'no',
  }
}

// --- Equipment ---

const speed = (value: number) =>
  value === 0 ? 'still' : `${Math.abs(value)} m/s to the ${value > 0 ? 'right' : 'left'}`
const paper = (value: number) => (value === 1 ? '1 paper clip' : `${value || 'no'} paper clips`)

export const FORCES = {
  'magnet-pair': {
    name: 'two magnets',
    about:
      'Two bar magnets on a track, with a meter that shows the force between them. Each has a red north end and a blue south end. The left one is fixed, with its north end toward the other.',
    controls: [
      number('gap', 'gap', { min: 1, max: 10, step: 1, value: 5, unit: 'cm' }),
      choice('facing', 'end that faces the left magnet', ['south', 'north']),
    ],
  },
  'material-sample': {
    name: 'sample',
    about: (values) => MATERIALS[materialOf(values)]!.about,
    movable: true,
  },
  'sample-tester': {
    name: 'sample tester',
    about:
      'A board with a lamp, a battery and a gap in the wire. A sample closes the gap. A magnet on a thread hangs next to it.',
    holds: { action: 'place', only: ['material-sample'], capacity: 1 },
  },
  coil: {
    name: 'coil',
    about: 'Copper wire wound around a tube and joined to a power supply, over a tray of paper clips.',
    controls: [
      number('turns', 'turns of wire', { min: 40, max: 200, step: 40, value: 40 }),
      number('current', 'current', { min: 0, max: 3, step: 0.5, value: 0, unit: 'A' }),
      choice('core', 'core', ['air', 'iron']),
    ],
  },
  'light-box': {
    name: 'light box',
    about:
      'A box that sends one thin ray of light onto a surface, over a round scale with degrees. The angles are measured from the line that stands straight on the surface.',
    controls: [
      choice('piece', 'surface', ['mirror', 'glass', 'water']),
      number('angle', 'angle of the ray', { min: 0, max: 80, step: 5, value: 30, unit: 'degrees' }),
      choice('from', 'side the ray comes from', ['air', 'inside']),
    ],
  },
  'lens-bench': {
    name: 'lens bench',
    about: (values) =>
      `A rail with a candle, a lens that is ${focalOf(values) > 0 ? 'thick' : 'thin'} in the middle, and a screen. The screen moves by itself to where the picture is sharp.`,
    controls: [
      number('distance', 'distance from the candle to the lens', {
        min: 5,
        max: 60,
        step: 5,
        value: 30,
        unit: 'cm',
      }),
    ],
  },
  'wave-spring': {
    name: 'long spring',
    about: 'A long spring on the floor. A motor shakes one end from side to side, and waves run along it.',
    controls: [
      number('frequency', 'shakes each second', { min: 1, max: 4, step: 0.5, value: 1 }),
      number('amplitude', 'height of the shake', { min: 2, max: 10, step: 2, value: 6, unit: 'cm' }),
      choice('spring', 'spring', ['loose', 'tight']),
    ],
  },
  'string-box': {
    name: 'string box',
    about:
      'A wooden box with one string over it, like a guitar. A meter shows how many times it shakes in a second. After each change, the string is plucked. In the 3D room it moves much slower than in life.',
    controls: [
      number('length', 'length of the string', { min: 20, max: 60, step: 5, value: 40, unit: 'cm' }),
      number('pull', 'pull on the string', {
        min: 1,
        max: 9,
        step: 1,
        value: 4,
        show: (value) => `${value} of 9`,
      }),
    ],
  },
  'collision-track': {
    name: 'collision track',
    about:
      'A smooth track with a red cart on the left and a blue one on the right. The red one goes to the right. You set how heavy and how fast each one is.',
    controls: [
      number('mass-1', 'mass of the red cart', { min: 0.5, max: 2, step: 0.5, value: 1, unit: 'kg' }),
      number('speed-1', 'speed of the red cart', { min: 0, max: 2, step: 0.5, value: 1, unit: 'm/s' }),
      number('mass-2', 'mass of the blue cart', { min: 0.5, max: 2, step: 0.5, value: 1, unit: 'kg' }),
      number('speed-2', 'speed of the blue cart', { min: 0, max: 2, step: 0.5, value: 0, unit: 'm/s' }),
      choice('way-2', 'way the blue cart goes', ['left', 'right']),
      choice('bumpers', 'bumpers', ['springs', 'clay']),
    ],
  },
  'insulated-cup': {
    name: 'cup of hot water',
    about:
      'A cup of water that starts at 80 °C, in a room at 20 °C, with a thermometer. A model lets the time pass at once.',
    controls: [
      choice('wrap', 'wrapping', ['none', 'foam', 'foam and a lid']),
      number('minutes', 'time', { min: 0, max: 60, step: 5, value: 0, unit: 'minutes' }),
    ],
  },
  'push-box': {
    name: 'box to push',
    about: 'A box of 2 kg that can be pushed from the left and from the right.',
    controls: [
      number('from-left', 'push from the left', { min: 0, max: 10, step: 1, value: 0, unit: 'newtons' }),
      number('from-right', 'push from the right', { min: 0, max: 10, step: 1, value: 0, unit: 'newtons' }),
      choice('ground', 'ground', ['ice', 'rough wood']),
    ],
  },
} satisfies Catalog

/** Keeps the results in line with the settings, and says what a person would see. */
export const simulateForces = (world: World): void =>
  runModels(world, FORCES, ({ id, equipment, read, show, say, on }) => {
    const chosen = (property: string) => String(world.value(id, property))
    switch (equipment) {
      case 'magnet-pair': {
        const pulls = chosen('facing') === 'south'
        const force = tidy(magnetForce(read('gap')))
        show({ force, pulls })
        return say(
          `the magnets ${pulls ? 'pull each other together' : 'push each other apart'} with ${force} ${force === 1 ? 'newton' : 'newtons'}`,
        )
      }
      case 'material-sample': {
        const { conducts, magnetic } = MATERIALS[materialOf(world.thing(id).values)]!
        return show({ conducts, magnetic })
      }
      case 'sample-tester': {
        const sample = on()
        const { conducts, magnetic } = MATERIALS[materialOf(sample?.values)]!
        show({ lit: Boolean(sample) && conducts, clings: Boolean(sample) && magnetic })
        return say(
          sample
            ? `the lamp ${conducts ? 'is lit' : 'stays dark'}, and the magnet ${magnetic ? 'swings to the sample and clings to it' : 'hangs still'}`
            : 'the gap is open and the lamp is dark',
        )
      }
      case 'coil': {
        const strength = tidy(coilStrength(read('turns'), read('current'), chosen('core') === 'iron'), 1)
        const clips = Math.round(strength / 5)
        show({ strength, clips })
        return say(`it holds ${paper(clips)}`)
      }
      case 'light-box': {
        const now = bend(chosen('piece'), read('angle'), chosen('from'))
        show(now)
        const piece = chosen('piece')
        const inside = chosen('from') === 'inside'
        return say(
          now.path === 'reflected'
            ? `the ray bounces off at ${now['out-angle']} degrees${piece !== 'mirror' ? `, and none of it leaves the ${piece}` : inside ? '. A mirror has no inside, so the ray still comes from the air' : ''}`
            : `the ray goes ${inside ? `out of the ${piece}` : `into the ${piece}`} at ${now['out-angle']} degrees`,
        )
      }
      case 'lens-bench': {
        const now = image(read('distance'), focalOf(world.thing(id).values))
        show(now)
        if (now.image === 'none') return say('there is no sharp picture anywhere')
        if (now.image === 'real' && Number(now['image-distance']) > RAIL)
          return say('nothing is sharp on the screen, not even at the far end of the rail')
        const size = Number(now.size)
        const large = size === 1 ? 'as large as' : `${size} times the size of`
        return say(
          now.image === 'real'
            ? `an upside-down picture, ${large} the candle, is sharp on the screen ${now['image-distance']} cm behind the lens`
            : `nothing is sharp on the screen, but through the lens the candle looks upright and ${size} times its size`,
        )
      }
      case 'wave-spring': {
        const pace = SPEEDS[chosen('spring')]!
        const wavelength = tidy(pace / read('frequency'))
        show({ speed: pace, wavelength })
        return say(
          `the waves run along at ${pace} m/s, and it is ${wavelength} m from one crest to the next`,
        )
      }
      case 'string-box': {
        const now = Math.round(pitch(read('length'), read('pull')))
        show({ pitch: now })
        return say(`it shakes ${now} times a second, which is a ${soundOf(now)} sound`)
      }
      case 'collision-track': {
        const { meet, ...now } = collide(
          read('mass-1'),
          read('speed-1'),
          read('mass-2'),
          bluePace(read('speed-2'), chosen('way-2')),
          chosen('bumpers') === 'clay',
        )
        show({ ...now, meet })
        const [red, blue] = [speed(now['after-1']), speed(now['after-2'])]
        const go = (value: string) => (value === 'still' ? 'stands still' : `goes ${value}`)
        if (!meet) return say('the carts do not meet')
        return say(
          chosen('bumpers') === 'clay'
            ? `after they meet, the carts stick together, and the pair ${go(red)}`
            : `after they meet, the red cart ${go(red)} and the blue cart ${go(blue)}`,
        )
      }
      case 'insulated-cup': {
        const temperature = tidy(cooled(read('minutes'), chosen('wrap')), 1)
        show({ temperature })
        return say(`the water is at ${temperature} °C`)
      }
      case 'push-box': {
        const now = push(read('from-left'), read('from-right'), chosen('ground'))
        show(now)
        return say(now.moves === 'no' ? 'the box stays still' : `the box speeds up to the ${now.moves}`)
      }
    }
  })
