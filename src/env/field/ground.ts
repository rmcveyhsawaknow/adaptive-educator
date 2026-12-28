import type { Equipment, Values } from '../equipment/outfit'
import type { World } from '../interaction/world'
import { number, runModels, useTools } from '../lab/model-table'

// Soil, rocks and a survey. No three.js here.

const pick = <T>(list: readonly T[], value = 1): T =>
  list[Math.min(list.length, Math.max(1, Math.round(value))) - 1]!

// --- Soil ---

interface Horizon {
  name: 'a' | 'b' | 'c'
  /** Down to here, in centimeters */
  to: number
  color: string
  looks: string
  sand: number
  clay: number
  ph: number
  /** In percent of the mass */
  moisture: number
  organic: number
}
/** Three soils that a survey could meet. The textures follow the USDA texture triangle. */
export const SOILS: readonly { place: string; layers: readonly Horizon[] }[] = [
  {
    place: 'an old grassland',
    layers: [
      {
        name: 'a',
        to: 30,
        color: '#4a3524',
        looks: 'dark brown and crumbly, with roots and a worm',
        sand: 40,
        clay: 20,
        ph: 6.6,
        moisture: 24,
        organic: 5.2,
      },
      {
        name: 'b',
        to: 80,
        color: '#8d6440',
        looks: 'lighter brown, firm, with a few roots',
        sand: 35,
        clay: 30,
        ph: 6.9,
        moisture: 19,
        organic: 1.1,
      },
      {
        name: 'c',
        to: 120,
        color: '#b9a27a',
        looks: 'pale and stony, with bits of limestone',
        sand: 45,
        clay: 18,
        ph: 7.9,
        moisture: 12,
        organic: 0.3,
      },
    ],
  },
  {
    place: 'a pine wood on sand',
    layers: [
      {
        name: 'a',
        to: 10,
        color: '#3b332d',
        looks: 'nearly black, with needles that rot slowly',
        sand: 82,
        clay: 5,
        ph: 4.3,
        moisture: 11,
        organic: 7.5,
      },
      {
        name: 'b',
        to: 60,
        color: '#b5702f',
        looks: 'ash gray at first and then rusty orange, all loose sand',
        sand: 90,
        clay: 4,
        ph: 4.9,
        moisture: 6,
        organic: 0.8,
      },
      {
        name: 'c',
        to: 120,
        color: '#d9c391',
        looks: 'pale yellow sand',
        sand: 94,
        clay: 2,
        ph: 5.4,
        moisture: 5,
        organic: 0.1,
      },
    ],
  },
  {
    place: 'a wet field beside a river',
    layers: [
      {
        name: 'a',
        to: 20,
        color: '#40382f',
        looks: 'dark and sticky, with grass roots',
        sand: 15,
        clay: 42,
        ph: 6.4,
        moisture: 38,
        organic: 6.1,
      },
      {
        name: 'b',
        to: 70,
        color: '#7e8182',
        looks: 'gray with rusty spots, and so sticky that it rolls into a thin worm',
        sand: 10,
        clay: 55,
        ph: 6.7,
        moisture: 41,
        organic: 1.6,
      },
      {
        name: 'c',
        to: 120,
        color: '#6d7f86',
        looks: 'blue-gray, with water in the hole',
        sand: 12,
        clay: 52,
        ph: 7.0,
        moisture: 46,
        organic: 0.9,
      },
    ],
  },
]
export const soilOf = (values: Values = {}) => pick(SOILS, values.soil)
export const horizonAt = (values: Values | undefined, depth: number) =>
  soilOf(values).layers.find(({ to }) => depth <= to)!

// --- Rocks ---

interface Bed {
  rock: string
  color: string
  looks: string
  /** Of its grains, in millimeters */
  grain: number
  fizzes: boolean
  /** In meters */
  thickness: number
  strike: number
  dip: number
}
/** From the lowest to the highest. A dike comes last, whatever it cuts. */
export const FACES: readonly { about: string; beds: readonly Bed[] }[] = [
  {
    about: 'four layers that slope down to the right',
    beds: [
      {
        rock: 'conglomerate',
        color: '#a08a72',
        looks: 'round pebbles of many colors, stuck together with sand',
        grain: 25,
        fizzes: false,
        thickness: 0.9,
        strike: 10,
        dip: 18,
      },
      {
        rock: 'sandstone',
        color: '#cf9d62',
        looks: 'grains like sugar that feel rough, in slanting sheets',
        grain: 0.4,
        fizzes: false,
        thickness: 1.4,
        strike: 10,
        dip: 18,
      },
      {
        rock: 'shale',
        color: '#5f646b',
        looks: 'dark gray sheets that split easily, and no grains to see',
        grain: 0.003,
        fizzes: false,
        thickness: 0.6,
        strike: 10,
        dip: 18,
      },
      {
        rock: 'limestone',
        color: '#d9d3bf',
        looks: 'pale gray, with bits of shells and sea lilies',
        grain: 1,
        fizzes: true,
        thickness: 1.1,
        strike: 10,
        dip: 18,
      },
    ],
  },
  {
    about: 'three layers that slope steeply to the right, and a dark band that cuts up through all of them',
    beds: [
      {
        rock: 'limestone',
        color: '#d9d3bf',
        looks: 'pale gray, with corals. Beside the dark band it is white and sugary',
        grain: 1,
        fizzes: true,
        thickness: 1.5,
        strike: 95,
        dip: 35,
      },
      {
        rock: 'shale',
        color: '#5f646b',
        looks:
          'dark gray sheets that split easily, and no grains to see. Beside the dark band they are hard and baked',
        grain: 0.003,
        fizzes: false,
        thickness: 0.8,
        strike: 95,
        dip: 35,
      },
      {
        rock: 'sandstone',
        color: '#b9694a',
        looks: 'red grains of quartz that feel rough',
        grain: 0.3,
        fizzes: false,
        thickness: 1.2,
        strike: 95,
        dip: 35,
      },
      {
        rock: 'basalt',
        color: '#33363b',
        looks: 'nearly black and very hard, with tiny crystals that lock together',
        grain: 0.2,
        fizzes: false,
        thickness: 0.7,
        strike: 20,
        dip: 88,
      },
    ],
  },
]
export const faceOf = (values: Values = {}) => pick(FACES, values.face)
export const BEDS = 4

// --- Survey ---

/** Where a peg is, seen from the total station, in meters: how far east, north and up. */
export function sighting({ east = 0, north = 0, up = 0 }: Values = { north: 10 }) {
  const bearing = ((Math.atan2(east, north) * 180) / Math.PI + 360) % 360
  return {
    // To a hundredth of a degree and a millimeter
    bearing: Number(bearing.toFixed(2)) % 360,
    distance: Number(Math.hypot(east, north).toFixed(3)),
    height: Number(up.toFixed(3)),
  }
}

const HELMET = { gear: ['hard-hat'], why: 'Stones can fall from a rock face at any time.' }
const measured = (tool: string, label: string) => ({ with: tool, action: 'measure' as const, label })
export const GROUND = {
  'soil-plot': {
    name: 'soil plot',
    about: (values) =>
      `A cleared square in ${soilOf(values).place}. The soil below it can be reached with an auger, down to 120 centimeters.`,
    accepts: [measured('soil-auger', 'Bring up soil from the {thing} with the {tool}')],
  },
  'soil-auger': {
    name: 'soil auger',
    about:
      'A steel drill with a handle, turned by hand. It brings up the soil from the depth you set, and a small case with it tests the soil at once.',
    movable: true,
    controls: [number('depth', 'depth', { min: 10, max: 120, step: 10, value: 10, unit: 'cm' })],
  },
  'rock-face': {
    name: 'rock face',
    about: (values) =>
      `A cliff about 4 meters high that a road cut open. It shows ${faceOf(values).about}. They are numbered from the lowest one up${faceOf(values).beds.at(-1)!.dip > 80 ? ', and the dark band is number 4' : ''}.`,
    controls: [number('layer', 'layer', { min: 1, max: BEDS, step: 1, value: 1 })],
    accepts: [
      measured('hand-lens', 'Look at the {thing} through the {tool}'),
      measured('compass-clinometer', 'Measure how the layer lies with the {tool}'),
      measured('long-tape', 'Measure how thick the layer is with the {tool}'),
      { with: 'acid-dropper', action: 'use', label: 'Put a drop from the {tool} on the {thing}' },
    ],
  },
  'hand-lens': {
    name: 'hand lens',
    about: 'A small lens that makes things ten times larger, on a cord around your neck.',
    movable: true,
    needs: HELMET,
  },
  'compass-clinometer': {
    name: 'compass clinometer',
    about:
      'A flat compass with a bubble level and a needle for slopes. It gives the strike, which is the compass direction of a level line on the layer, and the dip, which is how steeply it slopes.',
    movable: true,
    needs: HELMET,
  },
  'long-tape': {
    name: 'measuring tape',
    about: 'A yellow tape in a case, 10 meters long.',
    movable: true,
    needs: HELMET,
  },
  'acid-dropper': {
    name: 'acid dropper',
    about: 'A small bottle of weak hydrochloric acid. A drop fizzes on limestone.',
    movable: true,
    needs: {
      gear: ['hard-hat', 'safety-goggles'],
      why: 'Acid can splash into your eyes, and stones can fall from a rock face.',
    },
  },
  'total-station': {
    name: 'total station',
    about:
      'A surveying instrument on a yellow tripod. It is level and set to north. It aims at a prism and reads its bearing, how far away it is and how much higher or lower the ground is there.',
  },
  'survey-peg': {
    name: 'survey peg',
    about: 'A wooden peg in the ground with a red top. It marks a corner.',
    accepts: [measured('prism-pole', 'Hold the {tool} on the {thing} and read the total station')],
  },
  'prism-pole': {
    name: 'prism pole',
    about: 'A red and white pole with a glass prism on top, as high as the total station.',
    movable: true,
  },
} satisfies Record<string, Equipment>

export function simulateGround(world: World): void {
  const reading = (property: string, value: number, unit: string) => ({
    property,
    value,
    text: `${value}${unit}`,
  })
  const bedAt = (face: string) =>
    faceOf(world.thing(face).values).beds[Number(world.value(face, 'layer')) - 1]!
  const layer = (face: string) => `layer ${world.value(face, 'layer')}`
  /** The deepest that each plot was drilled */
  const reached = new Map<string, number>()
  useTools(world, {
    'soil-auger > soil-plot': {
      try(plot, auger) {
        const depth = auger.read('depth')
        const { name, looks, sand, clay, ph, moisture, organic } = horizonAt(
          world.thing(plot.id).values,
          depth,
        )
        reached.set(plot.id, Math.max(depth, reached.get(plot.id) ?? 0))
        const silt = 100 - sand - clay
        plot.show({
          depth,
          reached: reached.get(plot.id)!,
          horizon: name,
          sand,
          silt,
          clay,
          ph,
          moisture,
          organic,
        })
        plot.say(`the hole is ${reached.get(plot.id)} cm deep, and the last soil came from ${depth} cm`)
        return {
          message: `At ${depth} cm the soil is ${looks}. It has ${sand} % sand, ${silt} % silt and ${clay} % clay.`,
          readings: [
            reading('sand', sand, ' %'),
            reading('silt', silt, ' %'),
            reading('clay', clay, ' %'),
            { property: 'ph', value: ph, text: `pH ${ph.toFixed(1)}` },
            reading('moisture', moisture, ' %'),
            reading('organic', organic, ' %'),
          ],
          setup: `at ${depth} cm`,
        }
      },
    },
    'hand-lens > rock-face': {
      try(face) {
        const { looks, grain } = bedAt(face.id)
        const seen = grain >= 0.05
        face.show({ grain: seen ? grain : 'none' })
        return {
          message: `You see ${looks}. ${seen ? `The grains are about ${grain} mm` : 'The grains are too small for the lens'}.`,
          readings: seen ? [reading('grain', grain, ' mm')] : [],
          setup: layer(face.id),
        }
      },
    },
    'compass-clinometer > rock-face': {
      try(face) {
        const { strike, dip } = bedAt(face.id)
        face.show({ strike, dip })
        return {
          message: `The strike is ${strike} degrees and the dip is ${dip} degrees.`,
          readings: [reading('strike', strike, '°'), reading('dip', dip, '°')],
          setup: layer(face.id),
        }
      },
    },
    'long-tape > rock-face': {
      try(face) {
        const { thickness } = bedAt(face.id)
        face.show({ thickness })
        return {
          message: `Straight across, it is ${thickness} m thick.`,
          readings: [reading('thickness', thickness, ' m')],
          setup: layer(face.id),
        }
      },
    },
    'acid-dropper > rock-face': {
      try(face) {
        const { fizzes } = bedAt(face.id)
        face.show({ fizzes })
        return { message: fizzes ? 'The drop fizzes with small bubbles.' : 'Nothing happens to the drop.' }
      },
    },
    'prism-pole > survey-peg': {
      refuse: () =>
        world.things.some(({ equipment }) => equipment === 'total-station')
          ? undefined
          : 'There is no total station to read.',
      try(peg) {
        const { bearing, distance, height } = sighting(world.thing(peg.id).values)
        peg.show({ bearing, distance, height })
        return {
          message: `The bearing is ${bearing} degrees, the distance is ${distance} m, and the ground is ${height === 0 ? 'at the same height' : `${Math.abs(height)} m ${height > 0 ? 'higher' : 'lower'}`}.`,
          readings: [
            reading('bearing', bearing, '°'),
            reading('distance', distance, ' m'),
            reading('height', height, ' m'),
          ],
        }
      },
    },
  })
  const last = new Map<string, number>()
  runModels(world, GROUND, ({ id, equipment, read, show, say }) => {
    if (equipment === 'soil-plot' && !reached.has(id)) {
      show({ depth: 0, reached: 0, horizon: 'none' })
      say('nobody has drilled here yet')
    }
    if (equipment === 'rock-face') {
      const now = read('layer')
      // What was measured belongs to the layer it was measured on.
      if (last.get(id) !== now)
        show({ grain: 'none', strike: 'none', dip: 'none', thickness: 'none', fizzes: 'none' })
      last.set(id, now)
      say(`you stand at layer ${now}`)
    }
  })
}
