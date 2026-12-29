import { ExtrudeGeometry, Shape, TorusGeometry } from 'three'
import { panel, remade, show, type Panel } from '../equipment/rig-parts'
import type { Bring, Rig } from '../equipment/site-scene'
import { arrow, line, screen, text } from '../lab/drawing'
import { COLOR, Kit, SAFETY, type Vec3 } from '../look'
import { designOf, LIMITS, meetsTown, modeOf, station } from '../rigs/hydro'
import { graph } from '../rigs/screens'

// What changes in the hydropower station: the dam, the pipe, the machines and the screens.

const { PI } = Math
type Size = [number, number]

export const BOARD = { at: [0, 1.72, 0], size: [3.36, 1.5] } satisfies Panel
export const DAM = { screen: { at: [0.15, 1.98, -0.3], size: [1.7, 0.56] } as Panel }
export const PIPE = { y: 1.12, screen: { at: [1.45, 1.95, -0.3], size: [1.2, 0.75] } as Panel }
export const TURBINE = { x: -0.8, y: 0.95, screen: { at: [0.7, 1.95, -0.3], size: [1.4, 0.8] } as Panel }
export const GENERATOR = {
  x: -0.75,
  y: 0.68,
  radius: 0.72,
  screen: { at: [0.75, 1.75, -0.35], size: [1.2, 0.75] } as Panel,
}
export const DESK = {
  curves: { at: [-0.72, 1.72, 0], size: [1.35, 1] } as Panel,
  words: { at: [0.75, 1.72, 0], size: [1.4, 1] } as Panel,
}
const [WHITE, WATER, EARTH, CLAY] = [COLOR.daylight, 0x4f9fcf, 0xa98a5e, 0x7a5a3c]

/** Speed of the drawn water and wheels, and which way they go */
const wayOf = ({ world }: Rig) => ({ generate: 1, pump: -1 })[modeOf(world)] ?? 0

function drawBoard(context: CanvasRenderingContext2D, scale: number, rig: Rig) {
  const design = designOf(rig.world)
  const s = station(design)
  const way = wayOf(rig)
  const [w, h] = [BOARD.size[0] * scale, BOARD.size[1] * scale]
  context.fillStyle = '#22333c'
  context.fillRect(-w / 2, -h / 2, w, h)
  const at = (x: number, y: number): Size => [x * scale, y * scale]
  const shape = (points: Size[], color: string) => {
    context.fillStyle = color
    context.beginPath()
    for (const [x, y] of points) context.lineTo(...at(x, y))
    context.fill()
  }
  // The hill, the reservoir behind the dam, and the lower lake
  shape(
    [
      [-1.7, 0.55],
      [-1.7, -0.2],
      [-0.55, -0.2],
      [0.35, 0.36],
      [0.95, 0.36],
      [0.95, 0.55],
    ],
    '#5b6b4c',
  )
  const tall = (design.damHeight / 30) * 0.2
  const top = -0.2 - tall
  shape(
    [
      [-1.7, -0.2],
      [-1.7, top + 0.02],
      [-1.02, top + 0.02],
      [-1.2, -0.2],
    ],
    '#4f9fcf',
  )
  shape(
    [
      [-1.2, -0.2],
      [-1.02, top],
      [-0.96, top],
      [-0.96 + tall * design.slope * 0.35, -0.2],
    ],
    '#c9a877',
  )
  shape(
    [
      [0.62, 0.3],
      [0.95, 0.3],
      [0.95, 0.42],
      [0.62, 0.42],
    ],
    '#4f9fcf',
  )
  // The pipe, as thick as it is chosen, with arrows for the way the water goes
  const wide = (design.diameter * 0.013 + 0.012) * scale
  line(context, [at(-1.25, -0.16), at(-0.8, -0.12), at(0.2, 0.42), at(0.62, 0.42)], '#c9d2d8', wide + 5)
  line(context, [at(-1.25, -0.16), at(-0.8, -0.12), at(0.2, 0.42), at(0.62, 0.42)], '#3b86b5', wide)
  if (way) {
    const [a, b] = [at(-0.32, -0.16), at(0, 0.04)]
    arrow(context, way > 0 ? a : b, way > 0 ? b : a, WHITE, 0.018 * scale)
  }
  // The powerhouse with its machine, and the line to the grid
  context.fillStyle = '#8f8a80'
  context.fillRect(...at(0.22, 0.1), 0.34 * scale, 0.36 * scale)
  context.fillStyle = '#c97b4a'
  context.fillRect(...at(0.3, 0.16), 0.18 * scale, 0.12 * scale)
  context.fillStyle = '#3f8f8a'
  context.fillRect(...at(0.32, 0.37), 0.14 * scale, 0.07 * scale)
  line(context, [at(0.39, 0.28), at(0.39, 0.37)], '#e4e8ea', 0.016 * scale)
  line(context, [at(0.48, 0.14), at(0.72, -0.12), at(0.95, -0.12)], '#ffd34d', 0.01 * scale)
  if (way) {
    const [a, b] = [at(0.52, 0.02), at(0.66, -0.13)]
    arrow(context, way > 0 ? a : b, way > 0 ? b : a, '#ffd34d', 0.014 * scale)
  }
  const small = 0.06 * scale
  text(context, `dam ${design.damHeight} m`, ...at(-1.3, top - 0.08), small, WHITE)
  text(context, `pipe ${design.diameter} m`, ...at(-0.62, 0.26), small, WHITE)
  text(context, 'powerhouse', ...at(0.39, 0.51), small, WHITE)
  text(context, 'grid', ...at(0.85, -0.2), small, '#ffd34d')
  const doing = way > 0 ? 'generating' : way < 0 ? 'pumping' : 'standing still'
  text(context, doing, ...at(-0.35, -0.6), 0.09 * scale, WHITE)
  // What the town asks for
  text(context, 'the town asks for', ...at(1.35, -0.6), 0.075 * scale, WHITE)
  const [out, hours, refill, back] = ['grid-power', 'hours', 'refill', 'round-trip'].map((one) =>
    rig.number(one),
  )
  const isMet = meetsTown(s)
  const asked: [string, string, boolean][] = [
    ['50 MW', `${out} MW`, isMet[0]!],
    ['for 6 h', `${hours} h`, isMet[1]!],
    ['full in under 8 h', `${refill} h`, isMet[2]!],
    ['at least 70% back', `${back}%`, isMet[3]!],
  ]
  asked.forEach(([want, has, isGood], i) => {
    const y = -0.4 + i * 0.25
    text(context, want, ...at(1.35, y), small, '#b9c6cc')
    text(
      context,
      `${has}, ${isGood ? 'met' : 'not met'}`,
      ...at(1.35, y + 0.095),
      0.075 * scale,
      isGood ? '#7fd08f' : '#ff8f73',
    )
  })
}

/** After the grid is lost: the speed of the machine, and the pressure in the pipe wall */
function drawCurves(context: CanvasRenderingContext2D, scale: number, { world }: Rig) {
  const design = designOf(world)
  const s = station(design)
  // The grid is lost at 1 s. Until the gates start to close, the full power speeds the machine up.
  const waits = ((s.startsAt ** 2 - 1) * s.stored) / s.shaftOut
  const until = Math.max(15, Math.ceil(waits + design.gates + 3))
  const times = Array.from({ length: 80 }, (_, i) => (i / 79) * until)
  const speed = (time: number) => {
    const since = Math.max(0, time - 1)
    if (since < waits) return Math.sqrt(1 + (s.shaftOut * since) / s.stored)
    const closing = Math.min(design.gates, since - waits)
    const given = s.surge * (closing - closing ** 2 / (2 * design.gates))
    return Math.sqrt(s.startsAt ** 2 + given / s.stored)
  }
  const isClosing = (time: number) => time >= 1 + waits && time <= 1 + waits + design.gates
  const still = s.wallStress * (1 - s.extraHead / (s.pressure / 0.00981))
  graph(context, scale, DESK.curves.size, {
    x: [0, until],
    y: [0.8, 2.2],
    across: `0 to ${until} s, limit dashed`,
    up: 'speed yellow, pipe wall blue',
    lines: [
      { points: times.map((time) => [time, Math.min(2.2, speed(time))] as const), color: SAFETY.caution },
      {
        // Drawn so that both limits are the same line
        points: times.map(
          (time) =>
            [
              time,
              Math.min(
                2.2,
                Math.max(
                  0.8,
                  (LIMITS.overspeed * (isClosing(time) ? s.wallStress : still)) / LIMITS.stress,
                ),
              ),
            ] as const,
        ),
        color: 0x8fc3e8,
      },
    ],
    marks: [{ y: LIMITS.overspeed, color: 0xff8f73 }],
  })
}

const TESTS: Record<string, string> = {
  none: 'no test chosen',
  'lost-grid': 'test: grid lost',
  'stuck-sensor': 'test: stuck sensor',
  storm: 'test: storm',
  'full-day': 'test: full day',
}

export const BRING: Record<string, Bring> = {
  'station-board'(object, rig) {
    const made = screen(object, BOARD.size, BOARD.at, (context, scale) => drawBoard(context, scale, rig))
    return () => made.write()
  },
  'earth-dam'(object, rig) {
    const parts = remade(object)
    const write = panel(object, DAM.screen, () => [
      `sliding ${show(rig, 'sliding-safety')}, slope ${show(rig, 'slope-safety')}`,
      `head ${show(rig, 'gross-head', 'm')}`,
      `seepage ${show(rig, 'seepage', 'L/s')}${rig.read('alarm') ? ', ALARM' : ''}`,
    ])
    return () => {
      write()
      const [height, slope, core] = [
        rig.number('dam-height'),
        rig.number('valley-slope'),
        rig.number('core-width'),
      ]
      parts([height, slope, core].join(), (kit) => {
        // 1 m of the real dam is 10 mm here, so that the largest one fits, and the water side is on the left.
        const m = 0.0102
        const base = 0.74
        const left = -1.35
        const crest = left + 3 * height * m
        const prism = (points: Size[], depth: number, color: number, z: number, finish?: 'glass') => {
          const shape = new Shape()
          points.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)))
          kit.add(new ExtrudeGeometry(shape, { depth, bevelEnabled: false }), color, {
            at: [0, base, z],
            ...(finish ? { finish } : {}),
          })
        }
        const end = crest + (8 + height * slope) * m
        prism(
          [
            [left, 0],
            [crest, height * m],
            [crest + 8 * m, height * m],
            [end, 0],
          ],
          0.7,
          EARTH,
          -0.38,
        )
        // The core shows on the cut face, narrower at the top.
        const middle = crest + 4 * m
        const [low, high] = [(core / 2) * m, Math.min(3.5, core / 2) * m]
        prism(
          [
            [middle - low, 0],
            [middle - high, (height - 1) * m],
            [middle + high, (height - 1) * m],
            [middle + low, 0],
          ],
          0.012,
          CLAY,
          0.322,
        )
        const deep = (height - 3) * m
        prism(
          [
            [-1.6, 0],
            [-1.6, deep],
            [left + 3 * deep, deep],
            [left, 0],
          ],
          0.7,
          WATER,
          -0.38,
        )
        if (end < 1.55)
          kit.box([1.6 - end, 0.02, 0.7], COLOR.leaf, { at: [(1.6 + end) / 2, base + 0.01, -0.03] })
      })
    }
  },
  'pressure-pipe'(object, rig) {
    const { y } = PIPE
    const parts = remade(object)
    const drops = new Kit()
    for (let i = 0; i < 9; i++) {
      const [angle, far] = [i * 2.4, 0.12 + 0.05 * (i % 4)]
      drops.box([0.03, 0.03, 0.16], WHITE, {
        at: [Math.cos(angle) * far, Math.sin(angle) * far, -0.18 + ((i * 0.13) % 0.36)],
      })
    }
    const water = drops.build()
    water.position.y = y
    object.add(water)
    const write = panel(object, PIPE.screen, () => [
      `water ${show(rig, 'water-speed', 'm/s')}`,
      `head lost ${show(rig, 'head-lost', 'm')}`,
      `highest ${show(rig, 'highest-pressure', 'MPa')}`,
      `wall ${show(rig, 'wall-stress', 'MPa')}`,
    ])
    return {
      draw() {
        write()
        const [wide, wall] = [rig.number('pipe-width'), rig.number('pipe-wall')]
        parts([wide, wall].join(), (kit) => {
          // The wall is drawn four times as thick, or nobody would see it.
          const [radius, thick] = [wide * 0.145, 0.012 + (wall / 1000) * 0.145 * 8]
          for (const z of [-0.33, -0.11, 0.11, 0.33])
            kit.add(new TorusGeometry(radius + thick / 2, thick / 2, 4, 28), COLOR.steel, {
              at: [0, y, z],
              finish: 'metal',
            })
          kit
            .cylinder(radius, 0.68, WATER, { at: [0, y, 0], turn: [PI / 2, 0, 0], finish: 'glass' }, 28)
            // Blocks under the ring
            .box([0.24, Math.max(0.04, y - radius - thick - 0.35), 0.6], 0xb8b4aa, {
              at: [0, 0.35 + Math.max(0.04, y - radius - thick - 0.35) / 2, 0],
            })
            // A person, for the size
            .cylinder([0.055, 0.075], 0.4, COLOR.coral, { at: [0.95, 0.55, 0.2] }, 8)
            .ball(0.055, 0xc79a78, { at: [0.95, 0.8, 0.2] })
        })
        water.scale.set(wide / 3, wide / 3, 1)
      },
      move(delta, reducedMotion) {
        const way = wayOf(rig)
        if (reducedMotion || !way) return
        water.position.z += delta * way * rig.number('water-speed') * 0.05
        if (Math.abs(water.position.z) > 0.07) water.position.z = -0.07 * way
      },
    }
  },
  'pump-turbine'(object, rig) {
    const { x, y } = TURBINE
    const wheel = new Kit()
      .cylinder([0.3, 0.2], 0.05, COLOR.brass, { at: [0, 0.02, 0], finish: 'metal' }, 20)
      .cylinder(0.33, 0.02, COLOR.brass, { at: [0, 0.16, 0], finish: 'metal' }, 20)
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * 2 * PI
      wheel.box([0.2, 0.13, 0.02], COLOR.copper, {
        at: [Math.cos(angle) * 0.2, 0.09, Math.sin(angle) * 0.2],
        turn: [0, -angle + 0.6, 0],
        finish: 'metal',
      })
    }
    const turning = wheel.build()
    turning.position.set(x, y, 0)
    object.add(turning)
    const parts = remade(turning)
    const write = panel(object, TURBINE.screen, () => [
      `shaft ${show(rig, 'shaft-power', 'MW')}`,
      `torque ${show(rig, 'torque', 'MN·m')}`,
      `stress ${show(rig, 'shaft-stress', 'MPa')}`,
      `suction ${show(rig, 'suction-there', 'm')}, needs ${show(rig, 'suction-needed', 'm')}`,
    ])
    return {
      draw() {
        write()
        const shaft = rig.number('shaft')
        parts(`${shaft}`, (kit) =>
          kit
            .cylinder(shaft * 0.12, 1.55, COLOR.steel, { at: [0, 0.93, 0], finish: 'metal' }, 16)
            // A stripe, so that one can see it turn
            .box([0.012, 1.5, 0.012], COLOR.coral, { at: [0, 0.93, shaft * 0.12] }),
        )
      },
      move(delta, reducedMotion) {
        if (!reducedMotion) turning.rotation.y += delta * wayOf(rig) * 1.6
      },
    }
  },
  'motor-generator'(object, rig) {
    const { x, y, radius } = GENERATOR
    const parts = remade(object)
    const write = panel(object, GENERATOR.screen, () => [
      show(rig, 'rpm', 'rpm'),
      `${show(rig, 'power', 'MW')}, ${show(rig, 'current', 'A')}`,
      `load ${show(rig, 'load', '%')}`,
      `heat ${show(rig, 'heat', 'MW')}`,
    ])
    let rotor = parts('', () => {})
    return {
      draw() {
        write()
        const poles = rig.number('poles')
        const turned = rotor.rotation.y
        rotor = parts(`${poles}`, (kit) => {
          kit
            .cylinder(radius - 0.24, 0.34, COLOR.iron, { at: [0, 0, 0] }, 24)
            .cylinder(0.09, 0.9, COLOR.steel, { at: [0, 0.1, 0], finish: 'metal' })
          // North and south take turns around the rim.
          for (let i = 0; i < poles; i++) {
            const angle = (i / poles) * 2 * PI
            const at: Vec3 = [Math.cos(angle) * (radius - 0.19), 0, Math.sin(angle) * (radius - 0.19)]
            kit.box([0.12, 0.36, Math.min(0.13, 2.2 / poles)], i % 2 ? COLOR.coral : COLOR.paper, {
              at,
              turn: [0, -angle, 0],
            })
          }
        })
        rotor.position.set(x, y, 0)
        rotor.rotation.y = turned
      },
      move(delta, reducedMotion) {
        if (!reducedMotion) rotor.rotation.y += delta * wayOf(rig) * (rig.number('rpm') / 360) * 0.8
      },
    }
  },
  'station-controller'(object, rig) {
    const curves = screen(object, DESK.curves.size, DESK.curves.at, (context, scale) =>
      drawCurves(context, scale, rig),
    )
    const write = panel(object, DESK.words, () => {
      const result = String(rig.read('test-result'))
      return [
        TESTS[String(rig.read('test'))] ?? '',
        result === 'held' ? 'PASSED' : result === 'failed' ? 'NOT PASSED' : '–',
        `gates close in ${rig.read('gate-closing')} s`,
        `speed ${show(rig, 'overspeed')} times, limit ${LIMITS.overspeed}`,
        `extra head ${show(rig, 'extra-head', 'm')}`,
      ]
    })
    return () => {
      curves.write()
      write()
    }
  },
}
