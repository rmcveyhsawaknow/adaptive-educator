import type { World } from '../interaction/world'
import { number, runModels, useTools, type Model } from '../lab/model-table'
import { pick } from './building'
import { inches } from './inches'
import type { Catalog } from './outfit'

// Under the car, and conduit for wires. docs/environments/workshop.md has the source of each limit. No three.js
// here. `src/env/rooms/workshop-repair.ts` draws them.

/** What a car can tell. The code has four digits after a P, for the engine and the gears. */
export const codeName = (code: number) => `P${String(code).padStart(4, '0')}`
const CODES: Record<number, string> = {
  118: 'the signal of the coolant sensor is too high',
  128: 'the engine stays too cold for too long',
  171: 'the engine gets too much air for its fuel',
  300: 'the engine misses now and then, in more than one cylinder',
  420: 'the catalytic converter cleans less than it should',
  455: 'fuel vapor gets out through a large leak',
  500: 'the speed of the car is not reported well',
}
for (let cylinder = 1; cylinder <= 8; cylinder++)
  CODES[300 + cylinder] = `the engine misses in cylinder ${cylinder}`
const CODE = 301
/** The code that a loose plug of the coolant sensor leaves */
const PLUG = 118

/** A micrometer shows hundredths of a millimeter. Values are rounded to them, so what is read is what counts. */
const hundredths = (value: number) => Math.round(value * 100) / 100
/** Millimeters */
export const DISC = { thickness: 23.4, limit: 23 }
export const CONDUIT = { long: 120, apart: 3, first: 6 }
/** How many wires with the usual thin cover may go in a steel tube, by size of the tube and gauge of the wire. */
export const FILL: Record<string, Record<number, number>> = {
  'half-inch': { 14: 12, 12: 9, 10: 5 },
  'three-quarter-inch': { 14: 22, 12: 16, 10: 10 },
  'one-inch': { 14: 35, 12: 26, 10: 16 },
}
/** The marks of the bender, in degrees. */
const ANGLES = { ten: 10, 'twenty-two': 22.5, thirty: 30, 'forty-five': 45, sixty: 60 }

/** Short pages in our own words. The code itself belongs to its publisher. */
export const PAGES: readonly (readonly [name: string, text: string])[] = [
  [
    'contents',
    'Page 2: bends and supports. Page 3: wires in a conduit. Page 4: space in a box. Page 5: grounding. Page 6: long runs',
  ],
  [
    'bends and supports',
    'Between two places where wires are pulled, all bends together may turn 360 degrees at most. A steel tube is fastened within 3 feet of each box, and then at least every 10 feet',
  ],
  [
    'wires in a conduit',
    'The largest number of wires that may go in a steel tube, for wires with a thin cover (THHN). 1/2 inch: 12 of gauge 14, or 9 of gauge 12, or 5 of gauge 10. 3/4 inch: 22, 16 or 10. 1 inch: 35, 26 or 16. This is only about space. When more than three wires carry current, they heat each other, and each may carry less',
  ],
  [
    'space in a box',
    'Each wire that ends in a box or runs through it needs its share of the space: 2 cubic inches for gauge 14, 2 1/4 for gauge 12 and 2 1/2 for gauge 10. A switch or an outlet counts as two wires. Up to four ground wires count as one, and each one more adds a quarter. All clamps inside count as one',
  ],
  [
    'grounding',
    'All metal that could become live is joined to the ground: tubes, boxes and the cases of machines. The neutral wire and the ground are joined at one place only, where the power comes into the building. Then a fault trips the breaker at once',
  ],
  [
    'long runs',
    'A long wire uses up some of the voltage. On 1,000 feet, a copper wire has about 3 ohms with gauge 14, 2 ohms with gauge 12 and 1.2 ohms with gauge 10. Count the way there and the way back. Good practice is to lose no more than 3 of every 100 volts',
  ],
]

const PLACE = { min: 0, max: 108, step: 0.25, unit: 'in', show: inches }

export const REPAIR = {
  // Under the car
  'code-reader': {
    name: 'code reader',
    about:
      'A small screen with a cable. The cable goes into a socket under the dashboard, and the car tells what it has noticed. It does not tell which part is bad.',
    movable: true,
    controls: [pick('clear', 'code in the car', { no: 'as it is', yes: 'cleared' })],
  },
  'sensor-plug': {
    name: 'plug of the coolant sensor',
    about:
      'A small plug on two wires. It belongs on the coolant sensor of the engine, and it can shake loose. Then the engine gets no true signal.',
    controls: [pick('state', 'plug', { loose: 'loose', 'plugged-in': 'plugged in' })],
    isolatedBy: { source: 'ignition-key', why: 'The engine can start while your hands are near it.' },
  },
  'front-axle': {
    name: 'front axle',
    about: (values) =>
      'One front corner of a car on a stand, without its wheel. A coil spring carries the weight. It is squeezed hard, and it can kill when it jumps out, so nobody takes it apart without training and the right tool. The shock absorber inside it stops the car from bouncing. A ball joint at the bottom lets the wheel turn and move up and down, and a tie rod at the back steers it. ' +
      (values?.worn === 3
        ? 'The shock absorber is wet with oil from top to bottom.'
        : 'The shock absorber is dry.'),
    holds: { action: 'place', only: ['brake-disc'], capacity: 1 },
    controls: [
      pick('rock', 'place where you rock the hub', {
        'not-yet': 'nowhere yet',
        'top-and-bottom': 'the top and the bottom',
        'side-to-side': 'the two sides',
      }),
      pick('verdict', 'part you want to change', {
        none: 'not decided yet',
        nothing: 'nothing',
        'ball-joint': 'ball joint',
        'tie-rod-end': 'end of the tie rod',
        'shock-absorber': 'shock absorber',
      }),
    ],
  },
  'brake-disc': {
    name: 'brake disc',
    about: (values) =>
      `A heavy disc of cast iron that turns with the wheel. The brake squeezes it from both sides, so it gets thinner with the years. Its dust is bad for the lungs, so nobody blows it off. Letters on its edge say: MIN TH ${hundredths(values?.limit ?? DISC.limit).toFixed(2)} mm.`,
    movable: true,
    accepts: [{ with: 'micrometer', action: 'measure', label: 'Measure how thick the {thing} is' }],
    controls: [pick('verdict', 'decision', { none: 'open', keep: 'keep it', replace: 'change it' })],
  },

  // Conduit
  conduit: {
    name: 'conduit',
    about:
      'A thin steel tube, 10 feet long, that wires are pulled through. Two pencil marks on it say where the bends go. The picture is smaller than life, and the numbers are the real ones.',
    movable: true,
    accepts: [
      { with: 'conduit-bender', action: 'use', label: 'Bend the {thing} at the next mark' },
      {
        with: 'tape-measure',
        action: 'measure',
        label: 'Measure how far the two ends of the {thing} are apart, side by side',
      },
    ],
    controls: [
      number('mark-1', 'first mark from the left end', { ...PLACE, value: 0 }),
      number('mark-2', 'second mark from the left end', { ...PLACE, max: 114, value: 0 }),
      pick('roll', 'turn before the second bend', {
        none: 'none',
        'nearly-half': 'a bit less than half way round',
        half: 'exactly half way round',
      }),
      pick('size', 'size', { 'half-inch': '1/2 in', 'three-quarter-inch': '3/4 in', 'one-inch': '1 in' }),
      number('wires', 'wires to pull through it', { min: 0, max: 40, step: 1, value: 0 }),
      // It goes back to the first by itself, so a learner can start again as often as they need.
      pick('piece', 'conduit you work on', { 'this-one': 'the one you have', 'new-one': 'a new one' }),
    ],
  },
  'conduit-bender': {
    name: 'conduit bender',
    about:
      'A long handle with a curved foot. The foot holds the conduit at a mark. You step on it and pull the handle, until the line for the angle shows.',
    movable: true,
    controls: [
      pick('angle', 'angle of the bend', {
        ten: '10 degrees',
        'twenty-two': '22 1/2 degrees',
        thirty: '30 degrees',
        'forty-five': '45 degrees',
        sixty: '60 degrees',
      }),
    ],
  },
  'code-pages': {
    name: 'code pages',
    about:
      'Short pages about the electrical code, written for this workshop. The code itself is a thick book, it changes every three years, and each state says which one counts.',
    controls: [
      number('page', 'page', {
        min: 1,
        max: PAGES.length,
        step: 1,
        value: 1,
        show: (page) => `${page}, ${PAGES[page - 1]?.[0]}`,
        moves: ['Turn the pages forward', 'Turn the pages back'],
      }),
    ],
  },
} satisfies Catalog

const tidy = (value: number) => Number(value.toFixed(3))
const joined = (parts: string[]) =>
  parts.map((part, i) => (i ? part[0]!.toUpperCase() + part.slice(1) : part)).join('. ')
const radians = (degrees: number) => (degrees * Math.PI) / 180

/** What two bends make of a straight conduit. The angles are in degrees, and the marks in inches. */
export function bent(apart: number, first: number, second: number, roll: string) {
  // Turned by a bit less than half, the last part leaves the bench. Then the ends do not run the same way.
  const parallel = roll === 'half' && first === second
  return {
    /** How far the ends are apart, side by side. Only ends that run the same way have such a distance. */
    offset: parallel ? tidy(apart * Math.sin(radians(first))) : 0,
    parallel,
    flat: roll !== 'nearly-half',
  }
}

const look = (bends: number[], roll: string) => {
  const [first, second] = bends
  if (first === undefined) return 'it is straight'
  if (second === undefined) return 'it has one bend'
  if (roll === 'none') return 'both bends go the same way, so the conduit turns away and does not come back'
  if (roll === 'nearly-half')
    return 'one end sticks up from the bench, because the conduit was not turned exactly half way round'
  return first === second
    ? 'the two ends run the same way, and the conduit lies flat on the bench'
    : 'the two bends are not the same, so the ends do not run the same way'
}

export function simulateRepair(world: World): void {
  const kindOf = (id?: string) => world.things.find((thing) => thing.id === id)?.equipment

  /** The angles that are in each conduit. */
  const bends = new Map<string, number[]>()
  for (const { id, equipment, values } of world.things) {
    if (equipment === 'car') world.setValue(id, 'code', values?.code ?? CODE)
    if (equipment === 'conduit') world.setValue(id, 'needed-offset', values?.['needed-offset'] ?? 0)
    if (equipment === 'front-axle') world.setValue(id, 'worn', values?.worn ?? 0)
    if (equipment === 'conduit') bends.set(id, [])
    if (equipment === 'conduit') world.setValue(id, 'gauge', values?.gauge ?? 12)
    if (equipment === 'brake-disc') {
      world.setValue(id, 'thickness', hundredths(values?.thickness ?? DISC.thickness))
      world.setValue(id, 'limit', hundredths(values?.limit ?? DISC.limit))
    }
  }

  world.addGuard(({ action, target, property }) => {
    if (action !== 'set' || kindOf(target) !== 'conduit') return null
    const done = bends.get(target)!.length
    const fixed =
      ['mark-1', 'mark-2'].slice(0, done).includes(property!) || (property === 'roll' && done === 2)
    if (fixed)
      return 'That bend is made, and steel does not bend back well. Take a new conduit to start again.'
    if (property === 'size' && done)
      return 'This conduit is bent already. Take a new one to work with another size.'
    return null
  })
  // A loose plug is the only cause that can be put right here. Every other code comes back.
  const settle = (deed: (car: string, gone: boolean) => void) => {
    const plug = world.things.find(({ equipment }) => equipment === 'sensor-plug')
    const car = world.things.find(({ equipment }) => equipment === 'car')
    if (car) deed(car.id, !!plug && world.value(plug.id, 'state') === 'plugged-in')
  }
  world.addEffect(({ action, target, property, value }) => {
    if (action !== 'set' || property !== 'clear' || value !== 'yes') return undefined
    let message = 'There is no car to clear it in.'
    settle((car, gone) => {
      const code = Number(world.value(car, 'code'))
      if (gone && code === PLUG) world.setValue(car, 'code', 0)
      message = code
        ? 'The code is cleared. If the cause is still there, it comes back. Read the car again.'
        : 'There is no code to clear.'
    })
    return { message }
  })
  world.addEffect(({ target, property, value }) => {
    if (kindOf(target) !== 'conduit' || property !== 'piece' || value !== 'new-one') return undefined
    const straight = !bends.get(target)!.length
    bends.set(target, [])
    world.setValue(target, 'piece', 'this-one')
    world.setValue(target, 'roll', 'none')
    return {
      message: straight
        ? 'You put this conduit back, it is still good, and take another one.'
        : 'You put the bent conduit in the scrap box and take a new one.',
    }
  })

  // Only a lab with a job card has a pressure to compare.
  world.addEffect(({ target, with: tool }) => {
    const pressure = world.things.find(({ id }) => id === target)?.values?.pressure
    if (kindOf(target) !== 'car-wheel' || kindOf(tool) !== 'tire-gauge' || pressure === undefined)
      return undefined
    const text = `${pressure} psi`
    const { name } = world.thing(target)
    return {
      message: `The dial shows ${text}.`,
      readings: [{ property: 'pressure', of: target, name, value: pressure, text }],
    }
  })

  useTools(world, {
    'code-reader > car': {
      try({ read }, reader) {
        const code = read('code')
        // So that it can be cleared again
        world.setValue(reader.id, 'clear', 'no')
        if (!code)
          return {
            message: 'The screen shows no code. The car has not noticed a fault.',
            readings: [{ property: 'code', value: 0, text: 'no code' }],
          }
        return {
          message: `The screen shows ${codeName(code)}: ${CODES[code] ?? 'the book of the car says what it means'}. That is what the car noticed. Which part is bad takes a test.`,
          readings: [{ property: 'code', value: code, text: codeName(code) }],
        }
      },
    },
    'micrometer > brake-disc': {
      try({ read }) {
        const thickness = read('thickness')
        const text = `${thickness.toFixed(2)} mm`
        return {
          message: `You measure at eight places around the disc, inside the rusty rim. The thinnest is ${text}.`,
          readings: [{ property: 'thickness', value: thickness, text }],
        }
      },
    },
    'conduit-bender > conduit': {
      refuse({ id, read }) {
        const done = bends.get(id)!
        if (read('mark-1') < CONDUIT.first)
          return `Set the first mark. The bender needs at least ${CONDUIT.first} in of conduit to the left of it.`
        if (done.length === 2) return 'Both bends are made. Take a new conduit to start again.'
        if (read('mark-2') - read('mark-1') < CONDUIT.apart)
          return `The second mark has to be at least ${CONDUIT.apart} in to the right of the first. The foot of the bender does not fit between them.`
        return undefined
      },
      try({ id }, bender) {
        const done = bends.get(id)!
        done.push(ANGLES[String(world.value(bender.id, 'angle')) as keyof typeof ANGLES])
        return {
          message: `You make the bend. ${joined(['', look(done, String(world.value(id, 'roll')))]).slice(2)}.`,
        }
      },
    },
    'tape-measure > conduit': {
      refuse({ id }) {
        if (bends.get(id)!.length < 2)
          return 'The ends run in one line, or they point different ways. Make both bends first.'
        return world.value(id, 'parallel') === true
          ? undefined
          : 'The two ends do not run the same way, so there is no one distance between them.'
      },
      try({ read }) {
        // A tape shows sixteenths.
        const offset = Math.round(read('offset') * 16) / 16
        return {
          message: `The ends run side by side, ${inches(offset)} apart.`,
          readings: [{ property: 'offset', value: offset, text: inches(offset) }],
        }
      },
    },
  })

  const update: Record<string, (model: Model) => void> = {
    'front-axle'({ id, show, say, on }) {
      const [rock, disc, part] = [String(world.value(id, 'rock')), on(), world.value(id, 'worn')]
      const worn = (rock === 'top-and-bottom' && part === 1) || (rock === 'side-to-side' && part === 2)
      show({
        play: rock === 'not-yet' ? 'untested' : worn ? 'some' : 'none',
        disc: !disc
          ? 'none'
          : Number(world.value(disc.id, 'thickness')) < Number(world.value(disc.id, 'limit'))
            ? 'too-thin'
            : 'good',
      })
      say(
        joined([
          rock === 'not-yet'
            ? 'nobody rocks the hub now'
            : rock === 'top-and-bottom'
              ? worn
                ? 'at the top and the bottom, the hub moves and clicks. You see the ball joint slide in its socket'
                : 'at the top and the bottom, the hub does not move'
              : worn
                ? 'at the two sides, the hub moves and clicks. You see the end of the tie rod slide in its socket'
                : 'at the two sides, the hub does not move',
          disc ? `the ${disc.name} is on the hub` : 'the hub has no brake disc on it',
        ]),
      )
    },
    conduit({ id, read, show, say }) {
      const done = bends.get(id)!
      const roll = String(world.value(id, 'roll'))
      const apart = read('mark-2') - read('mark-1')
      const shape =
        done.length === 2
          ? bent(apart, done[0]!, done[1]!, roll)
          : { offset: 0, parallel: false, flat: false }
      const most = FILL[String(world.value(id, 'size'))]![read('gauge')] ?? 0
      show({
        bends: done.length,
        ...shape,
        matches: shape.parallel && Math.abs(shape.offset - read('needed-offset')) <= 0.25,
        'angle-1': done[0] ?? 0,
        'angle-2': done[1] ?? 0,
        'wires-fit': read('wires') > 0 && read('wires') <= most,
      })
      const wires = read('wires')
      say(
        joined([
          look(done, roll),
          wires
            ? `${wires === 1 ? '1 wire' : `${wires} wires`} of gauge ${read('gauge')} ${wires === 1 ? 'is' : 'are'} planned for it`
            : 'no wires are planned for it',
        ]),
      )
    },
    'sensor-plug': ({ id, say }) =>
      say(
        world.value(id, 'state') === 'loose'
          ? 'it hangs beside the sensor. The sensor itself looks clean and whole'
          : 'it sits firmly on the sensor',
      ),
    'code-pages'({ read, say }) {
      const [name, text] = PAGES[read('page') - 1]!
      say(`page ${read('page')}, ${name}, is open. It says: ${text}`)
    },
  }
  runModels(
    world,
    Object.fromEntries(Object.keys(update).map((id) => [id, REPAIR[id as keyof typeof REPAIR]])),
    (model) => update[model.equipment]!(model),
  )
}
