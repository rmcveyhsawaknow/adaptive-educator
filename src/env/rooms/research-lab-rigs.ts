import { Color, Group } from 'three'
import { isOn, panel, remade, show, type Panel } from '../equipment/rig-parts'
import type { Bring, Rig } from '../equipment/site-scene'
import { blob, line, scatter, screen, text } from '../lab/drawing'
import { COLOR, Kit, type Vec3 } from '../look'
import { inCup, loadOf, metalOf, ROOM, START, stripAt, titrate } from '../rigs/chemistry'
import { induced, swing } from '../rigs/fields'
import { GEL, LANES, lanesOf } from '../rigs/life'
import { dyeOf, hueOf, landsAt, LINES_PER_MM, SCREEN, sourceOf, strengthOf } from '../rigs/light'
import { heightAt, SQUARES, signalOf, TIMES, VOLTS } from '../rigs/motion'
import { clicks, photonsOf, setupOf } from '../rigs/photons'
import { graph } from '../rigs/screens'

// What changes on the instruments of the research lab: liquids, lights, carts, colonies and screens.

const { PI } = Math

export const BURETTE = {
  x: -0.12,
  /** The lowest and the highest line, 50 mL apart */
  low: 1.42,
  high: 1.98,
  flask: 1.0,
  screen: { at: [0.42, 1.5, -0.16], size: [0.66, 0.5] } as Panel,
}
export const CUP = { y: 0.92, screen: { at: [0, 1.62, -0.2], size: [0.72, 0.5] } as Panel }
export const HALF = { x: 0.2, screen: { at: [0, 1.55, -0.2], size: [0.56, 0.24] } as Panel }
export const PHOTO = { screen: { at: [0.12, 1.12, 0.262], size: [0.4, 0.16] } as Panel }
export const RAIL = {
  y: 1.08,
  lamp: 0.42,
  slide: 0.08,
  wall: { at: [0, 1.82, -0.3], size: [2.1, 0.46] } as Panel,
}
export const TRACK = { long: 2.5, y: 1.06, screen: { at: [0, 1.7, -0.25], size: [1.5, 0.42] } as Panel }
export const SCOPE = { at: [-0.12, 1.16, 0.182], size: [0.55, 0.44] } as Panel
export const PENDULUM = {
  hook: [0, 2.35, 0.34] as Vec3,
  screen: { at: [0.42, 1.3, 0], size: [0.4, 0.2] } as Panel,
}
export const COIL = { y: 1.12, screen: { at: [0, 1.7, -0.22], size: [0.9, 0.5] } as Panel }
export const CYCLER = { screen: { at: [0.24, 1.0, 0.252], size: [0.2, 0.12] } as Panel }
export const GEL_BOX = { y: 0.98, screen: { at: [0, 1.72, -0.22], size: [1.15, 0.72] } as Panel }
export const PHOTON = {
  top: 1.0,
  /** Where things stand on the table, x and z */
  spots: {
    source: [-0.66, 0.36],
    first: [-0.36, 0.36],
    upper: [-0.36, -0.2],
    lower: [0.3, 0.36],
    second: [0.3, -0.2],
    one: [0.74, -0.2],
    two: [0.3, -0.3],
  } satisfies Record<string, readonly [number, number]>,
  screen: { at: [0, 1.68, -0.28], size: [1.7, 0.62] } as Panel,
}
export const KEY_BENCH = { screen: { at: [0, 1.62, -0.2], size: [1.3, 0.72] } as Panel }
export const PLATE = 0.075

const CLEAR = 0xd6ebf0
const FLASK: Record<string, number> = {
  clear: CLEAR,
  'pale-pink': 0xf0c3d6,
  pink: 0xd9468f,
  yellow: 0xe8c93d,
  green: 0x6da85a,
  blue: 0x3f78c0,
  red: 0xd8493f,
  orange: 0xe58a3a,
}
const METAL: Record<string, number> = {
  copper: COLOR.copper,
  zinc: 0xb9c3c8,
  silver: 0xe6e9ea,
  iron: 0x6b7278,
  lead: 0x50565e,
  magnesium: 0xd8dcd6,
}
/** Only copper and iron salts have a color of their own. */
const SOLUTION: Record<string, number> = { copper: 0x5aa9d6, iron: 0xbcd8b8 }
const LIGHT: Record<string, string> = {
  violet: '#8a5cf0',
  blue: '#3f6cf2',
  'blue-green': '#22c5d6',
  green: '#35d456',
  yellow: '#f6d32f',
  orange: '#f78c2a',
  red: '#f0392f',
}

const hasInside = (rig: Rig) =>
  rig.world.things.find(({ id }) => {
    const place = rig.world.placeOf(id)
    return place.at === 'on' && place.id === rig.id
  })
/** What this thing lies on */
const under = ({ world, id }: Rig) => {
  const place = world.placeOf(id)
  return place.at === 'on' ? world.thing(place.id).equipment : undefined
}

export const BRING: Record<string, Bring> = {
  // --- Chemistry ---
  titrator(object, rig) {
    const { at, size } = BURETTE.screen
    const curve = screen(object, size, at, (context, scale) => {
      const added = rig.number('added')
      graph(context, scale, size, {
        x: [0, 50],
        y: [0, 14],
        across: 'base added, 0 to 50 mL',
        up: `pH ${rig.number('ph').toFixed(2)} at ${added.toFixed(1)} mL`,
        lines: [
          {
            points: Array.from({ length: Math.ceil(added * 2) + 1 }, (_, i) => {
              const now = Math.min(added, i / 2)
              return [now, titrate(rig.values, now)] as const
            }),
            color: COLOR.lamplight,
          },
        ],
        marks: [{ y: 7, color: COLOR.steel }],
      })
    })
    const parts = remade(object)
    return () => {
      const [added, color] = [rig.number('added'), String(rig.read('color'))]
      const volume = rig.values?.volume ?? 25
      parts(`${added} ${color}`, (kit) => {
        const { x, low, high, flask } = BURETTE
        const level = high - (added / 50) * (high - low)
        kit.cylinder(0.011, level - low + 0.06, COLOR.denim, {
          at: [x, (level + low - 0.06) / 2, 0.02],
        })
        const full = 0.035 + 0.0008 * Math.min(150, volume + added)
        kit.cylinder([0.075 - full * 0.4, 0.075], full, FLASK[color] ?? CLEAR, {
          at: [x, flask + 0.006 + full / 2, 0.02],
        })
      })
      curve.write()
    }
  },
  calorimeter(object, rig) {
    const { at, size } = CUP.screen
    const thing = () => hasInside(rig)
    const curve = screen(object, size, at, (context, scale) => {
      const minutes = rig.number('minutes')
      const load = loadOf(rig.world, thing())
      const [water, cup] = [rig.number('water'), rig.values?.['cup-heat'] ?? 40]
      const points = Array.from({ length: Math.round(minutes * 12) + 1 }, (_, i) => {
        const now = i / 12
        return [now, inCup(load, water, cup, now)] as const
      })
      const far = Math.max(8, ...points.map(([, degrees]) => Math.abs(degrees - ROOM) * 1.15))
      graph(context, scale, size, {
        x: [0, 10],
        y: [ROOM - far, ROOM + far],
        across: '0 to 10 minutes',
        up: `${rig.number('temperature').toFixed(1)} °C`,
        lines: [{ points, color: COLOR.coral }],
        marks: [{ y: ROOM, color: COLOR.steel }],
      })
    })
    const parts = remade(object)
    const [seat] = rig.slots
    return () => {
      const water = rig.number('water')
      // The block sinks into the water, and the jar is tipped over the cup.
      const isIn = rig.number('minutes') > START
      const isBlock = thing()?.equipment === 'metal-block'
      seat?.position.setY(CUP.y + (isIn && isBlock ? 0.03 : 0.26))
      if (seat) seat.rotation.z = isIn && !isBlock ? 2.1 : 0
      parts(`${water}`, (kit) => {
        const high = 0.03 + water * 0.0006
        kit.cylinder(0.082, high, 0x9fcfe0, { at: [0, CUP.y + 0.02 + high / 2, 0.05] })
      })
      curve.write()
    }
  },
  'metal-block'(object, rig) {
    const [part] = [remade(object)]
    return () =>
      part('once', (kit) => {
        const { color } = metalOf(rig.values)
        kit
          .box([0.05, 0.05, 0.05], color, { at: [0, 0.025, 0], finish: 'metal' })
          .cylinder(0.003, 0.05, COLOR.iron, { at: [0, 0.075, 0] })
          .ring(0.016, 0.003, COLOR.iron, { at: [0, 0.114, 0] })
      })
  },
  'half-cells'(object, rig) {
    const [parts, write] = [
      remade(object),
      panel(object, HALF.screen, () => [
        rig.read('voltage') === 'none' ? '–' : `${rig.number('voltage').toFixed(3)} V`,
      ]),
    ]
    return () => {
      const [left, right] = [stripAt(rig.number('left')), stripAt(rig.number('right'))]
      const isJoined = rig.read('bridge') !== 'away'
      const powers = [rig.number('left-strength'), rig.number('right-strength')]
      parts([left, right, isJoined, ...powers].join(), (kit) => {
        for (const [i, metal] of [left, right].entries()) {
          const x = (i ? 1 : -1) * HALF.x
          // A thin solution has less color.
          const color = new Color(CLEAR)
          color.lerp(new Color(SOLUTION[metal] ?? CLEAR), 1 + powers[i]! / 5)
          kit
            .cylinder(0.085, 0.11, color.getHex(), { at: [x, 0.965, 0.05] })
            .box([0.05, 0.2, 0.008], METAL[metal]!, { at: [x, 1.05, 0.05], finish: 'metal' })
        }
        if (!isJoined) return kit.box([0.4, 0.004, 0.05], COLOR.paper, { at: [0, 0.905, 0.24] })
        kit.tube(
          [
            [-HALF.x + 0.05, 0.99, 0.09],
            [-HALF.x + 0.06, 1.07, 0.09],
            [0, 1.1, 0.09],
            [HALF.x - 0.06, 1.07, 0.09],
            [HALF.x - 0.05, 0.99, 0.09],
          ],
          0.012,
          COLOR.paper,
        )
      })
      write()
    }
  },

  // --- Light ---
  spectrophotometer: (object, rig) =>
    panel(object, PHOTO.screen, () => [`${rig.read('wavelength')} nm`, `A ${show(rig, 'absorbance')}`]),
  cuvette(object, rig) {
    const part = remade(object)
    return () =>
      part('once', (kit) => {
        const strength = strengthOf(rig.values)
        const { color, most } = dyeOf(rig.values)
        const pale = new Color(CLEAR).lerp(
          new Color(color),
          strength ? 0.25 + 0.75 * Math.min(1, strength * most * 1e-6) : 0,
        )
        kit.box([0.022, 0.055, 0.022], pale.getHex(), { at: [0, 0.031, 0] })
      })
  },
  'optical-bench'(object, rig) {
    const { at, size } = RAIL.wall
    const wall = screen(object, size, at, (context, scale) => {
      const [w, h] = [size[0] * scale, size[1] * scale]
      context.fillStyle = '#15181c'
      context.fillRect(-w / 2, -h / 2, w, h)
      // A scale from the middle, with a line for each 10 cm
      const cm = w / (2 * SCREEN + 10)
      for (let i = -10; i <= 10; i++) {
        line(
          context,
          [
            [i * 10 * cm, h * 0.34],
            [i * 10 * cm, h * (i % 5 ? 0.38 : 0.42)],
          ],
          '#c9d2d8',
          1.5,
        )
        if (i % 5 === 0 && i)
          text(context, `${Math.abs(i * 10)}`, i * 10 * cm - h * 0.08, h * 0.45, h * 0.09, '#c9d2d8')
      }
      const lamp = hasInside(rig)
      if (!lamp) return
      const { lines, isWhite, isLaser } = sourceOf(lamp.values)
      const slide = String(rig.read('slide'))
      const [distance, order] = [rig.number('distance'), rig.number('order')]
      const stripe = (x: number, color: string, width = 3) =>
        line(
          context,
          [
            [x * cm, -h * 0.36],
            [x * cm, h * 0.24],
          ],
          color,
          width,
        )
      if (slide === 'two-slits') {
        if (!isLaser) return
        // Stripes this narrow are drawn enlarged. The scale has a line for each 5 mm.
        const mm = w / 64
        context.fillStyle = '#15181c'
        context.fillRect(-w / 2, -h / 2, w, h)
        for (let i = -6; i <= 6; i++) {
          line(
            context,
            [
              [i * 5 * mm, h * 0.34],
              [i * 5 * mm, h * 0.4],
            ],
            '#c9d2d8',
            1.5,
          )
          if (i % 2 === 0) text(context, `${Math.abs(i * 5)} mm`, i * 5 * mm, h * 0.45, h * 0.08, '#c9d2d8')
        }
        const step = rig.number('fringe')
        const most = Math.floor(30 / step)
        for (let i = -most; i <= most; i++) {
          context.globalAlpha = Math.exp(-(((i * step) / 22) ** 2))
          stripe((i * step * mm) / cm, LIGHT[hueOf(lines[0]!)]!, step * mm * 0.5)
        }
        context.globalAlpha = 1
        return
      }
      stripe(0, isWhite ? '#ffffff' : isLaser ? LIGHT[hueOf(lines[0]!)]! : '#ffe9dc', 5)
      const all = isWhite ? Array.from({ length: 61 }, (_, i) => 400 + i * 5) : lines
      for (let n = 1; n <= 3; n++)
        for (const nm of all) {
          const x = landsAt(nm, LINES_PER_MM[slide]!, n, distance)
          if (x === undefined) continue
          // The set that is read is the brightest.
          context.globalAlpha = n === order ? 1 : 0.3
          for (const s of [-1, 1]) stripe(s * x, LIGHT[hueOf(nm)]!, isWhite ? 6 : 3)
        }
      context.globalAlpha = 1
    })
    const parts = remade(object)
    return () => {
      const slide = String(rig.read('slide'))
      parts(slide, (kit) => {
        kit.box([0.1, 0.1, 0.006], slide === 'two-slits' ? COLOR.iron : COLOR.denim, {
          at: [0, RAIL.y + 0.06, RAIL.slide],
        })
        for (const x of slide === 'two-slits' ? [-0.008, 0.008] : [])
          kit.box([0.004, 0.05, 0.009], COLOR.daylight, { at: [x, RAIL.y + 0.06, RAIL.slide] })
      })
      wall.write()
    }
  },
  'light-source'(object, rig) {
    const part = remade(object)
    return {
      move() {
        const lit = under(rig) === 'optical-bench'
        part(`${lit}`, (kit) => {
          const { color, isLaser } = sourceOf(rig.values)
          const glow = lit ? { finish: 'glow' as const } : {}
          if (isLaser)
            return kit
              .cylinder(0.022, 0.14, COLOR.slate, { at: [0, 0.1, 0], turn: [PI / 2, 0, 0] })
              .cylinder(0.008, 0.01, lit ? COLOR.coral : COLOR.iron, {
                at: [0, 0.1, -0.072],
                turn: [PI / 2, 0, 0],
                ...glow,
              })
          kit.cylinder(0.012, 0.12, lit ? color : 0xcfd6da, { at: [0, 0.11, 0], ...glow })
        })
      },
    }
  },

  // --- Photons ---
  'photon-bench'(object, rig) {
    const { top, spots } = PHOTON
    const y = top + 0.1
    const parts = remade(object)
    const write = panel(object, PHOTON.screen, () =>
      isOn(rig)
        ? [
            `detector 1: ${show(rig, 'detector-1')}`,
            `detector 2: ${show(rig, 'detector-2')}`,
            `both at once: ${show(rig, 'both')}`,
          ]
        : ['source off', `phase ${rig.read('phase')}°, screw ${rig.read('trim')} nm`],
    )
    return {
      draw() {
        write()
        const setup = setupOf(rig.read, rig.values)
        // No line runs into a detector that stays dark.
        const [one, two] = clicks(setup).map((chance) => chance > 0.002)
        const key = [isOn(rig), one, two, ...Object.values({ ...setup, extra: rig.read('trim') })].join()
        parts(key, (kit) => {
          const beam = (a: readonly [number, number], b: readonly [number, number], color: number) => {
            const [dx, dz] = [b[0] - a[0], b[1] - a[1]]
            kit.box([Math.abs(dx) + 0.008, 0.008, Math.abs(dz) + 0.008], color, {
              at: [(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2],
              ...(isOn(rig) ? { finish: 'glow' as const } : {}),
            })
          }
          const splitter = ([x, z]: readonly [number, number], isIn: boolean) =>
            // A splitter that is out stands beside the beam.
            kit.box([0.1, 0.1, 0.014], COLOR.sky, {
              at: isIn ? [x, y, z] : [x + 0.17, top + 0.012, z + 0.06],
              turn: isIn ? [0, PI / 4, 0] : [PI / 2, 0, 0],
              finish: 'glass',
            })
          const [red, dark] = [COLOR.coral, COLOR.slate]
          const color = isOn(rig) ? red : dark
          const [upper, lower] = [setup.first && setup.block !== 'upper', setup.block !== 'lower']
          beam(spots.source, spots.first, color)
          if (setup.first) beam(spots.first, [spots.first[0], 0.12], color)
          if (upper) {
            beam([spots.first[0], 0.12], spots.upper, color)
            beam(spots.upper, spots.second, color)
          }
          beam(spots.first, [-0.08, spots.first[1]], color)
          if (lower) {
            beam([-0.08, spots.first[1]], spots.lower, color)
            beam(spots.lower, spots.second, color)
          }
          // What leaves the second splitter
          if (one) beam(spots.second, spots.one, color)
          if (two) beam(spots.second, spots.two, color)
          splitter(spots.first, setup.first)
          splitter(spots.second, setup.second)
          // The arm of the fine screw turns with it.
          kit.box([0.05, 0.008, 0.008], COLOR.brass, {
            at: [spots.upper[0] - 0.04, y, spots.upper[1] - 0.095],
            turn: [0, 0, (rig.number('trim') / 400) * PI],
          })
          // The glass plate, which leans more for a larger phase
          kit.box([0.012, 0.09, 0.08], COLOR.daylight, {
            at: [-0.12, y, spots.upper[1]],
            turn: [0, (setup.phase / 360) * 0.8, 0],
            finish: 'glass',
          })
          if (setup.marker)
            kit.cylinder(0.04, 0.012, COLOR.leaf, {
              at: [0.06, y, spots.upper[1]],
              turn: [0, 0, PI / 2],
            })
          // The half-wave plate, with a mark that shows its angle
          kit
            .cylinder(0.04, 0.012, COLOR.plum, {
              at: [-0.5, y, spots.source[1]],
              turn: [0, 0, PI / 2],
            })
            .box([0.02, 0.07, 0.008], COLOR.cream, {
              at: [-0.5, y, spots.source[1]],
              turn: [(rig.number('half-wave') * PI) / 180, 0, 0],
            })
          if (setup.block !== 'none')
            kit.box(setup.block === 'upper' ? [0.1, 0.1, 0.006] : [0.006, 0.1, 0.1], COLOR.brass, {
              at: setup.block === 'upper' ? [spots.first[0], y, 0.12] : [-0.08, y, spots.first[1]],
            })
          if (setup.polarizer !== 'none')
            for (const [x, z, isSide] of [
              [0.52, spots.one[1], true],
              [spots.second[0], -0.25, false],
            ] as const) {
              const angle = (Number(setup.polarizer.replace('at-', '')) * PI) / 180
              kit
                .cylinder(0.036, 0.01, COLOR.teal, {
                  at: [x, y, z],
                  turn: isSide ? [0, 0, PI / 2] : [PI / 2, 0, 0],
                })
                // A line along its angle
                .box(isSide ? [0.014, 0.066, 0.007] : [0.066, 0.007, 0.014], COLOR.cream, {
                  at: [x, y, z],
                  turn: isSide ? [PI / 2 - angle, 0, 0] : [0, 0, angle],
                })
            }
          for (const [x, z] of [spots.one, [spots.two[0], spots.two[1] - 0.03]] as const)
            kit.box([0.1, 0.1, 0.08], COLOR.brass, { at: [x + (z === spots.one[1] ? 0.05 : 0), y, z] })
        })
      },
    }
  },
  'key-bench'(object, rig) {
    const { at, size } = KEY_BENCH.screen
    const made = screen(object, size, at, (context, scale) => {
      const [w, h] = [size[0] * scale, size[1] * scale]
      context.fillStyle = '#15181c'
      context.fillRect(-w / 2, -h / 2, w, h)
      const row = h / 6
      const say = (words: string, x: number, line: number, color = '#c9d2d8', tall = 0.55) =>
        text(context, words, x * w, (line - 2.5) * row, row * tall, color)
      if (!isOn(rig)) return say('link off', 0, 2.5, '#c9d2d8', 0.8)
      say('sent', -0.4, 0.8)
      say('read', -0.4, 2)
      // The first photons: a line in the direction that was used, and the bit under it
      const turned = { upright: [0, 1], diagonal: [0.7, 0.7] } as const
      photonsOf(rig.read('first')).forEach(({ bit, sent, read, got, isKept }, i) => {
        const x = -0.24 + i * 0.13
        const color = !isKept ? '#69737a' : bit === got ? '#35d456' : '#f0392f'
        for (const [basis, digit, y] of [
          [sent, bit, 0.8],
          [read, got, 2],
        ] as const) {
          const [dx, dy] = turned[basis]
          const [cx, cy, long] = [x * w - row * 0.35, (y - 2.5) * row, row * 0.36]
          line(
            context,
            [
              [cx - dx * long, cy + dy * long],
              [cx + dx * long, cy - dy * long],
            ],
            color,
            5,
          )
          text(context, `${digit}`, x * w + row * 0.3, cy, row * 0.6, color)
        }
      })
      say(`same direction ${show(rig, 'kept')}, compared ${show(rig, 'compared')}`, 0, 3.3)
      say(`different ${show(rig, 'errors')}, error rate ${show(rig, 'error-rate', '%')}`, 0, 4.1)
      say(`left for the key ${show(rig, 'key-length')}`, 0, 4.9)
    })
    return () => made.write()
  },

  // --- Motion ---
  'air-track'(object, rig) {
    const write = panel(object, TRACK.screen, () => [
      `red ${show(rig, 'before-1', 'ms')}, then ${show(rig, 'after-1', 'ms')}`,
      `blue ${show(rig, 'before-2', 'ms')}, then ${show(rig, 'after-2', 'ms')}`,
    ])
    const carts = [COLOR.coral, COLOR.denim].map((color) => {
      const cart = new Kit()
        .box([0.2, 0.03, 0.12], color, { at: [0, 0.02, 0] })
        .box([0.1, 0.1, 0.006], COLOR.iron, { at: [0, 0.09, 0] })
        .build()
      cart.position.y = TRACK.y
      object.add(cart)
      return cart
    })
    const weights = carts.map((cart) => remade(cart))
    const far = TRACK.long / 2 - 0.16
    const touch = 0.11
    let ran = Infinity
    return {
      draw() {
        for (const [i, weight] of weights.entries()) {
          const mass = rig.number(`mass-${i + 1}`)
          weight(`${mass}`, (kit) =>
            kit.box([0.03 + mass * 0.2, 0.02 + mass * 0.03, 0.09], COLOR.steel, {
              at: [0, 0.045 + mass * 0.015, 0],
              finish: 'metal',
            }),
          )
        }
        ran = 0
        write()
      },
      move(delta, reducedMotion) {
        // The flag is 0.1 m, so the time at a gate gives the speed.
        const speed = (property: string, way = 'right') => {
          const ms = Number(rig.read(property))
          return ms ? (100 / ms) * (way === 'left' ? -1 : 1) : 0
        }
        const [in1, in2] = [speed('before-1'), speed('before-2', 'left')]
        const starts = [in1 ? -far : -touch, in2 ? far : touch]
        const isMoving = in1 !== in2
        ran += reducedMotion ? 0 : delta
        // They meet in the middle, or where the one that stands still is.
        const time = isMoving ? (starts[1]! - starts[0]! - 2 * touch) / (in1 - in2) : 0
        const now = reducedMotion || !isMoving ? 0 : ran
        const after = now - time
        const out = [
          speed('after-1', String(rig.read('way-1'))),
          speed('after-2', String(rig.read('way-2'))),
        ]
        const met = starts[0]! + in1 * time + touch
        for (const [i, cart] of carts.entries()) {
          const s = i ? 1 : -1
          const x =
            after < 0 || !isMoving ? starts[i]! + (i ? in2 : in1) * now : met + s * touch + out[i]! * after
          cart.position.x = Math.min(far, Math.max(-far, x))
        }
      },
    }
  },
  oscilloscope(object, rig) {
    const { at, size } = SCOPE
    const trace = screen(object, size, at, (context, scale) => {
      const [w, h] = [size[0] * scale, size[1] * scale]
      context.fillStyle = '#10201c'
      context.fillRect(-w / 2, -h / 2, w, h)
      const [dx, dy] = [w / SQUARES.across, h / SQUARES.up]
      const ruler = (points: number[][], isAxis: boolean) =>
        line(context, points, isAxis ? '#6f8f86' : '#30483f', isAxis ? 2 : 1)
      for (let i = 1; i < SQUARES.across; i++)
        ruler(
          [
            [-w / 2 + i * dx, -h / 2],
            [-w / 2 + i * dx, h / 2],
          ],
          i === SQUARES.across / 2,
        )
      for (let i = 1; i < SQUARES.up; i++)
        ruler(
          [
            [-w / 2, -h / 2 + i * dy],
            [w / 2, -h / 2 + i * dy],
          ],
          i === SQUARES.up / 2,
        )
      const sensor = hasInside(rig)
      const signal = signalOf(sensor?.values)
      const up = sensor ? signal.height / VOLTS[rig.number('volts')]! : 0
      const ms = TIMES[rig.number('time')]! * SQUARES.across
      if (sensor && signal.shape !== 'decay' && ms / signal.time > 100) {
        // Too many repeats to draw one by one: a real screen shows a band.
        const half = Math.min(h / 2, (up * dy) / 2)
        context.fillStyle = '#4fa87a'
        return context.fillRect(-w / 2, -half, w, 2 * half)
      }
      const points = Array.from({ length: 700 }, (_, i) => {
        const y = (0.5 - heightAt(signal, (i / 699) * ms)) * up * dy
        return [-w / 2 + (i / 699) * w, Math.max(-h / 2, Math.min(h / 2, y))]
      })
      line(context, points, '#7df0b0', 3)
    })
    return () => trace.write()
  },

  'pendulum-timer'(object, rig) {
    const write = panel(object, PENDULUM.screen, () => [`${rig.number('time').toFixed(2)} s`])
    const swinging = new Group()
    swinging.position.set(...PENDULUM.hook)
    object.add(swinging)
    const parts = remade(swinging)
    let [ran, one] = [0, 2]
    return {
      draw() {
        const length = rig.number('length')
        one = swing(length)
        ran = 0
        parts(`${length}`, (kit) =>
          kit
            .cylinder(0.003, length / 100, COLOR.paper, { at: [0, -length / 200, 0] }, 5)
            .ball(0.028, COLOR.steel, { at: [0, -length / 100, 0], finish: 'metal' }),
        )
        write()
      },
      move(delta, reducedMotion) {
        ran += delta
        const isOver = reducedMotion || ran > one * Math.min(5, rig.number('swings'))
        swinging.rotation.z = isOver ? 0 : 0.14 * Math.sin((2 * PI * ran) / one)
      },
    }
  },
  'magnet-coil'(object, rig) {
    const { at, size } = COIL.screen
    const [turns, speed] = [() => rig.number('turns'), () => rig.number('speed')]
    const curve = screen(object, size, at, (context, scale) => {
      const way = rig.read('first') === 'north' ? 1 : -1
      const peak = rig.number('peak-voltage')
      const top = [0.1, 0.5, 2, 6].find((volts) => peak < volts * 0.95) ?? 6
      graph(context, scale, size, {
        x: [-60, 60],
        y: [-top, top],
        across: '120 ms',
        up: `highest ${peak.toFixed(3)} V`,
        lines: [
          {
            points: Array.from({ length: 241 }, (_, i) => {
              const ms = (i - 120) / 2
              return [ms, -way * induced(turns(), speed(), (ms / 1000) * speed())] as const
            }),
            color: COLOR.lamplight,
          },
        ],
        marks: [{ y: 0, color: COLOR.steel }],
      })
    })
    const [wire, sled] = [remade(object), new Group()]
    object.add(sled)
    const magnet = remade(sled)
    let ran = 0
    return {
      draw() {
        wire(`${turns()}`, (kit) => {
          const rings = Math.round(3 + turns() / 50)
          for (let i = 0; i < rings; i++)
            kit.ring(0.09, 0.007, COLOR.copper, {
              at: [(i - (rings - 1) / 2) * 0.014, COIL.y, 0],
              turn: [0, PI / 2, 0],
            })
        })
        const isNorth = rig.read('first') === 'north'
        magnet(`${isNorth}`, (kit) =>
          kit
            .box([0.1, 0.05, 0.05], isNorth ? COLOR.coral : COLOR.denim, { at: [0.05, 0, 0] })
            .box([0.1, 0.05, 0.05], isNorth ? COLOR.denim : COLOR.coral, { at: [-0.05, 0, 0] }),
        )
        ran = 0
        curve.write()
      },
      move(delta, reducedMotion) {
        // Shown slower than it is, or nobody could follow it
        ran += reducedMotion ? 0 : delta * speed() * 0.5
        sled.position.set(Math.min(0.42, -0.42 + ran), COIL.y, 0)
      },
    }
  },

  // --- Life ---
  'thermal-cycler'(object, rig) {
    const [lid, write] = [
      remade(object),
      panel(object, CYCLER.screen, () => [
        isOn(rig) ? 'done' : 'ready',
        `${rig.read('hot')} / ${rig.read('anneal')} / 72 °C`,
      ]),
    ]
    return () => {
      const isShut = isOn(rig)
      lid(`${isShut}`, (kit) =>
        kit.box([0.44, 0.05, 0.3], COLOR.denim, {
          at: isShut ? [-0.04, 1.14, -0.02] : [-0.04, 1.25, -0.2],
          turn: isShut ? [0, 0, 0] : [-1.25, 0, 0],
        }),
      )
      write()
    }
  },
  'gel-box'(object, rig) {
    const { at, size } = GEL_BOX.screen
    const picture = screen(object, size, at, (context, scale) => {
      const [w, h] = [size[0] * scale, size[1] * scale]
      context.fillStyle = '#1b1230'
      context.fillRect(-w / 2, -h / 2, w, h)
      const [top, tall] = [-h * 0.36, h * 0.8]
      const isRunning = rig.number('minutes') > 0
      for (let i = 0; i <= 8; i += 2)
        text(context, `${i * 10}`, -w * 0.46, top + (tall * i) / 8, h * 0.05, '#b9aed0')
      lanesOf(rig.world, rig.id).forEach((lane, i) => {
        const x = w * (-0.32 + (i * 0.76) / (LANES - 1))
        const wide = w * 0.11
        context.fillStyle = '#45356b'
        context.fillRect(x - wide / 2, top - h * 0.03, wide, h * 0.02)
        text(context, `${i + 1}`, x, -h * 0.45, h * 0.06, '#e8e2f4')
        if (!lane || !isRunning) return
        for (const { at: mm, glow } of lane.bands) {
          if (mm === undefined) continue
          context.globalAlpha = Math.min(1, 0.3 + glow / 120)
          context.fillStyle = '#ffb14a'
          context.fillRect(x - wide / 2, top + (mm / GEL) * tall - h * 0.008, wide, h * 0.016)
          context.globalAlpha = 1
        }
      })
    })
    return () => picture.write()
  },
  'gas-burner'(object, rig) {
    const flame = remade(object)
    return () =>
      flame(`${isOn(rig)}`, (kit) => {
        if (isOn(rig))
          kit
            .cone(0.022, 0.13, 0x5a9cf0, { at: [0, 0.27, 0], finish: 'glow' }, 8)
            .cone(0.01, 0.06, 0xbfe0ff, { at: [0, 0.236, 0.013], finish: 'glow' }, 8)
      })
  },
  'culture-plate'(object, rig) {
    // The jelly, seen from above through the lid
    const jelly = screen(
      object,
      [PLATE * 2, PLATE * 2],
      [0, 0.021, 0],
      (context, scale) => {
        const r = PLATE * scale
        blob(context, [0, 0, r, r], '#e9d9a8')
        const next = scatter(1 + (rig.id.length * 37 + rig.id.charCodeAt(rig.id.length - 1) * 101))
        const anywhere = () => {
          const [far, turn] = [Math.sqrt(next()) * r * 0.86, next() * 2 * PI]
          return [far * Math.cos(turn), far * Math.sin(turn)]
        }
        const isGrown = rig.read('grown') === true
        const way = rig.read('way')
        const own = Number(rig.read('colonies'))
        const white = '#fbf7ea'
        if (way === 'streaked') {
          // Three zigzags, each thinner than the one before
          for (let n = 0; n < 3; n++) {
            context.save()
            context.rotate(n * 2.1)
            const points = Array.from({ length: 11 }, (_, i) => [
              (i / 10 - 0.5) * r * 1.1,
              -r * (i % 2 ? 0.72 : 0.42),
            ])
            context.globalAlpha = isGrown && own ? 1 : 0.35
            context.setLineDash(isGrown && n ? [2, 12 * n] : [])
            line(
              context,
              points,
              isGrown && own ? white : '#cbb983',
              isGrown && n < 1 ? 12 : isGrown ? 9 : 3,
            )
            context.restore()
          }
        } else if (isGrown) {
          const count = rig.read('too-many') ? 900 : own
          for (let i = 0; i < count; i++) blob(context, [...anywhere(), r * 0.022, r * 0.022], white)
        }
        for (let i = 0; i < Number(rig.read('other-colonies')); i++)
          blob(context, [...anywhere(), r * 0.075, r * 0.065], '#d9a02a')
      },
      true,
      0,
    )
    return () => jelly.write()
  },
}
