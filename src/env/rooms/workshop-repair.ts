import { bent, codeName, PAGES, type REPAIR } from '../equipment/repair'
import type { Model } from '../equipment/models'
import { plate } from '../equipment/plate'
import { remade } from '../equipment/rig-parts'
import { placed, WALL, type Bay } from '../equipment/shop'
import { COLOR, Kit, SIZE, type Vec3 } from '../look'
import { table } from './furniture'
import { loose, type View } from './workshop-trades'

// How the front axle and the conduit bench look. The rules are in equipment/repair.ts.

type EquipmentId = keyof typeof REPAIR
const { PI } = Math
const BENCH = SIZE.benchHeight
const LYING: Vec3 = [0, 0, PI / 2]
const FACING: Vec3 = [PI / 2, 0, 0]
const LEAN = 0.12

/** The conduit is drawn at half of its size, and its bends are drawn as they are. */
const TUBE = { inch: 0.0127, long: 120, radius: 0.009 }

export const REPAIR_MODELS: Partial<Record<EquipmentId, Model>> = {
  // Its screen changes, so the view adds that.
  'code-reader': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.13, 0.2, 0.03], COLOR.iron)
        .box([0.105, 0.08, 0.006], COLOR.daylight, { at: [0, 0.04, 0.015] })
        .box([0.03, 0.03, 0.01], COLOR.coral, { at: [-0.03, -0.045, 0.015] })
        .box([0.03, 0.03, 0.01], COLOR.leaf, { at: [0.03, -0.045, 0.015] })
        .tube(
          [
            [0, -0.1, 0],
            [0.02, -0.15, 0],
            [0.08, -0.14, 0],
            [0.1, -0.06, 0],
          ],
          0.007,
          COLOR.rubber,
        )
        .box([0.03, 0.045, 0.02], COLOR.rubber, { at: [0.1, -0.04, 0] }),
  },
  'sensor-plug': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.16, 0.012, 0.12], COLOR.iron, { at: [0, 0.006, 0] })
        .cylinder(0.018, 0.05, COLOR.brass, { at: [0.045, 0.035, 0], finish: 'metal' }, 6)
        .cylinder(0.012, 0.03, COLOR.rubber, { at: [0.045, 0.072, 0] }, 10),
  },
  'brake-disc': {
    pose: 'standing',
    draw: (kit) => {
      kit
        .cylinder(0.15, 0.012, COLOR.steel, { at: [0, 0.03, 0], finish: 'metal' }, 28)
        .cylinder(0.15, 0.012, COLOR.steel, { at: [0, 0.006, 0], finish: 'metal' }, 28)
        .cylinder(0.13, 0.014, COLOR.iron, { at: [0, 0.018, 0] }, 20)
        .cylinder(0.075, 0.03, COLOR.iron, { at: [0, 0.048, 0] }, 20)
        .cylinder(0.03, 0.002, COLOR.rubber, { at: [0, 0.064, 0] }, 14)
      for (let i = 0; i < 5; i++) {
        const angle = (i * 2 * PI) / 5
        kit.cylinder(
          0.008,
          0.002,
          COLOR.rubber,
          { at: [Math.cos(angle) * 0.052, 0.064, Math.sin(angle) * 0.052] },
          8,
        )
      }
      return kit
    },
  },
  // The view adds the tube, which changes its shape.
  conduit: {
    pose: 'standing',
    draw: (kit) => kit.box([TUBE.long * TUBE.inch, 0.004, 0.06], COLOR.oak, { at: [0, 0.002, 0] }),
  },
  'conduit-bender': {
    pose: 'flat',
    draw: (kit) => {
      kit.cylinder(0.012, 0.5, COLOR.steel, { at: [0, 0.08, 0], finish: 'metal' }, 8)
      for (let i = 0; i < 7; i++) {
        const angle = PI + (i * PI) / 7 + 0.1
        kit.box([0.05, 0.03, 0.03], COLOR.coral, {
          at: [0.03 + Math.cos(angle) * 0.09, -0.13 + Math.sin(angle) * 0.09, 0],
          turn: [0, 0, angle + PI / 2],
        })
      }
      return kit.box([0.12, 0.03, 0.03], COLOR.coral, { at: [0.02, -0.16, 0] })
    },
  },
  // Its writing changes, so the view adds it.
  'code-pages': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.3, 0.38, 0.016], COLOR.denim)
        .box([0.27, 0.35, 0.012], COLOR.paper, { at: [0.005, 0, 0.006] })
        .box([0.018, 0.38, 0.022], COLOR.steel, { at: [-0.145, 0, 0], finish: 'metal' }),
  },
}

/** The middle of the hub, seen from the front, on the stand. */
const HUB: Vec3 = [0, 0.75, 0.12]

function axleBay(): Bay {
  const stand = new Kit()
    .box([1.1, 0.06, 0.7], COLOR.iron, { at: [0, 0.03, -0.1] })
    .box([0.1, 1.75, 0.1], COLOR.denim, { at: [-0.5, 0.9, -0.3] })
    .box([0.1, 1.75, 0.1], COLOR.denim, { at: [0.5, 0.9, -0.3] })
    .box([1.1, 0.12, 0.24], COLOR.coral, { at: [0, 1.72, -0.2] })
    .box([1, 0.1, 0.1], COLOR.denim, { at: [0, 0.45, -0.3] })
    // The arm at the bottom, with the ball joint at its end
    .box([0.09, 0.05, 0.42], COLOR.iron, { at: [-0.12, 0.49, -0.1], turn: [0, 0.3, 0] })
    .box([0.09, 0.05, 0.42], COLOR.iron, { at: [0.12, 0.49, -0.1], turn: [0, -0.3, 0] })
    .cylinder(0.032, 0.07, COLOR.rubber, { at: [0, 0.54, 0.07] })
    .ball(0.026, COLOR.brass, { at: [0, 0.585, 0.07] })
    // The shock absorber
    .cylinder(0.035, 0.45, COLOR.teal, { at: [0, 1.12, -0.04] })
    .cylinder(0.014, 0.4, COLOR.steel, { at: [0, 1.5, -0.04], finish: 'metal' }, 8)
    .cylinder(0.11, 0.02, COLOR.iron, { at: [0, 1.18, -0.04] }, 18)
    .cylinder(0.11, 0.02, COLOR.iron, { at: [0, 1.65, -0.04] }, 18)
    // The rod that steers
    .cylinder(0.014, 0.5, COLOR.steel, { at: [0.36, 0.72, 0], turn: LYING, finish: 'metal' }, 8)
  // The spring around it
  const coil: Vec3[] = []
  for (let i = 0; i <= 40; i++) {
    const angle = (i / 40) * 5 * 2 * PI
    coil.push([Math.cos(angle) * 0.085, 1.2 + (i / 40) * 0.44, -0.04 + Math.sin(angle) * 0.085])
  }
  stand.tube(coil, 0.012, COLOR.lamplight)
  return {
    wall: COLOR.concrete,
    build(kit) {
      table(kit, [-1.1, 0, -2.1], [1.5, BENCH, 0.75], COLOR.steel, COLOR.iron)
      for (let i = 0; i < 3; i++)
        kit.box([0.6, 0.16, 0.6], i % 2 ? COLOR.denim : COLOR.teal, { at: [-1.35, 0.2 + i * 0.18, -2.1] })
    },
    fixed: { 'front-axle': placed(stand, [1, 0, -1.8]) },
    slots: { 'front-axle': [{ at: [HUB[0], HUB[1], HUB[2] + 0.02], turn: FACING }] },
    board: [-1.1, 1.7, WALL + 0.03],
    bench: { at: [-1.1, BENCH, -2.1], width: 1.4, depth: 0.65 },
    shadows: [
      { at: [-1.1, 0, -2.1], size: [1.8, 1] },
      { at: [1, 0, -1.85], size: [1.4, 1] },
    ],
    lamp: [0.4, 2.4, -0.9],
  }
}

function conduitBench(): Bay {
  return {
    wall: COLOR.slate,
    build(kit) {
      table(kit, [0, 0, -1.95], [2.5, BENCH, 0.9], COLOR.pine, COLOR.iron)
      kit.box([2.3, 0.03, 0.7], COLOR.steel, { at: [0, 0.28, -1.95], finish: 'metal' })
      for (let i = 0; i < 5; i++)
        kit.cylinder(
          0.014 + (i % 3) * 0.005,
          2.1,
          COLOR.steel,
          { at: [0, 0.32, -2.2 + i * 0.09], turn: LYING, finish: 'metal' },
          8,
        )
      // A tube with an offset into a box, as an example on the wall
      kit.box([0.22, 0.26, 0.09], COLOR.steel, { at: [1.6, 1.45, WALL + 0.06], finish: 'metal' }).tube(
        [
          [1.6, 2.5, WALL + 0.03],
          [1.6, 2.05, WALL + 0.03],
          [1.6, 1.95, WALL + 0.03],
          [1.6, 1.78, WALL + 0.07],
          [1.6, 1.7, WALL + 0.07],
          [1.6, 1.57, WALL + 0.07],
        ],
        0.014,
        COLOR.steel,
      )
    },
    fixed: {},
    board: [-0.35, 1.7, WALL + 0.03],
    bench: { at: [0, BENCH, -1.95], width: 2.3, depth: 0.8 },
    shadows: [{ at: [0, 0, -1.95], size: [2.9, 1.2] }],
    lamp: [0, 2.3, -1.3],
  }
}

export const REPAIR_BAYS: Record<string, () => Bay> = {
  'conduit-bench': conduitBench,
  'axle-bay': axleBay,
}

// --- What changes ---

export const REPAIR_VIEWS: Partial<Record<EquipmentId, View>> = {
  'code-reader'({ object }, world) {
    let shown = ''
    const screen = plate(0.1, 0.075, 256, (context, scale) => {
      context.font = `600 ${0.026 * scale}px sans-serif`
      context.fillText(shown || '–', 0, 0)
    })
    screen.rotation.x = PI / 2
    screen.position.set(0, 0.04, 0.019)
    object.add(loose(screen))
    let used = 0
    return () => {
      // What it read last is in the notebook.
      if (world.readings.length === used) return
      used = world.readings.length
      const last = world.readings.findLast(({ property }) => property === 'code')
      const text = last ? codeName(last.value) : ''
      if (text === shown) return
      shown = text
      screen.write()
    }
  },
  'sensor-plug'({ object, read }) {
    const part = remade(object)
    return () => {
      const at: Vec3 = read('state') === 'loose' ? [-0.04, 0.03, 0.02] : [0.045, 0.095, 0]
      part(String(read('state')), (kit) => {
        kit.box([0.034, 0.034, 0.034], COLOR.coral, { at })
        for (const side of [-0.008, 0.008])
          kit.tube(
            [
              [at[0] + side, at[1] + 0.017, at[2]],
              [at[0] + side - 0.02, at[1] + 0.05, at[2]],
              [-0.09, 0.05, side - 0.03],
              [-0.1, 0.004, side - 0.05],
            ],
            0.004,
            COLOR.rubber,
          )
      })
    }
  },
  // On a hub that leans, the disc leans too.
  'brake-disc'({ object }, world) {
    return () => {
      const place = world.placeOf(String(object.userData.thing))
      const axle = place.at === 'on' && world.value(place.id, 'play') === 'some' ? place.id : null
      const rock = axle && world.value(axle, 'rock')
      for (const child of object.children)
        child.rotation.set(rock === 'top-and-bottom' ? -LEAN : 0, 0, rock === 'side-to-side' ? -LEAN : 0)
    }
  },
  'front-axle'({ object, read }) {
    const part = remade(object)
    if (read('worn') === 3) {
      // Oil makes the shock absorber dark, and a drop hangs at the bottom.
      const oil = remade(object)
      oil('wet', (kit) => {
        kit
          .cylinder(0.0365, 0.4, COLOR.rubber, { at: [0, 1.12, -0.04], finish: 'metal' })
          .ball(0.014, COLOR.rubber, { at: [0.02, 0.885, -0.01], finish: 'metal' })
      })
    }
    return () => {
      const rock = String(read('rock'))
      const loosened = read('play') === 'some'
      part(rock + loosened, (kit) => {
        // The hub leans when a joint lets it.
        const [x, y, z] = HUB
        const turn: Vec3 = loosened
          ? rock === 'top-and-bottom'
            ? [PI / 2 - LEAN, 0, 0]
            : [PI / 2, 0, -LEAN]
          : FACING
        kit
          .box([0.1, 0.36, 0.07], COLOR.iron, {
            at: [x, y, z - 0.09],
            turn: [turn[0] - PI / 2, -turn[2], 0],
          })
          .cylinder(0.07, 0.05, COLOR.steel, { at: [x, y, z - 0.03], turn, finish: 'metal' }, 18)
          .cylinder(0.028, 0.03, COLOR.brass, { at: [x, y, z + 0.005], turn, finish: 'metal' }, 12)
        if (rock === 'not-yet') return
        // Two arrows show where the hands push and pull.
        for (const side of [-1, 1]) {
          const at: Vec3 =
            rock === 'top-and-bottom' ? [x, y + side * 0.24, z + 0.05] : [x + side * 0.24, y, z + 0.05]
          kit
            .cylinder(0.01, 0.09, COLOR.coral, { at, turn: FACING }, 8)
            .cylinder(
              [0.026, 0],
              0.04,
              COLOR.coral,
              { at: [at[0], at[1], at[2] - side * 0.06], turn: [(side * PI) / 2, 0, 0] },
              10,
            )
        }
      })
    }
  },
  conduit({ object, read }) {
    const part = remade(object)
    const { inch, long, radius } = TUBE
    return () => {
      const of = (property: string) => Number(read(property))
      const [first, second] = [of('mark-1'), of('mark-2')]
      const [count, a, b, roll] = [of('bends'), of('angle-1'), of('angle-2'), String(read('roll'))]
      part([first, second, count, a, b, roll, read('size')].join(), (kit) => {
        const thick = radius * ({ 'three-quarter-inch': 1.25, 'one-inch': 1.6 }[String(read('size'))] ?? 1)
        const [one, two] = [(a * PI) / 180, (b * PI) / 180]
        // The way each straight part goes: first along the bench, then turned by one bend, then by both.
        const back = roll === 'none' ? one + two : one - two
        const up = count === 2 && !bent(1, a, b, roll).flat ? 0.12 : 0
        const parts: [length: number, turn: number, up: number][] = [
          [[long, 0, 0]],
          [
            [first, 0, 0],
            [long - first, one, 0],
          ],
          [
            [first, 0, 0],
            [second - first, one, 0],
            [long - second, back, up],
          ],
        ][count] as [number, number, number][]
        let [x, y, z] = [(-long * inch) / 2, 0.006 + thick, 0]
        for (const [length, turn, rise] of parts) {
          const far = length * inch
          const [dx, dy, dz] = [
            Math.cos(turn) * Math.cos(rise),
            Math.sin(rise),
            Math.sin(turn) * Math.cos(rise),
          ]
          kit
            .cylinder(
              thick,
              far,
              COLOR.steel,
              {
                at: [x + (dx * far) / 2, y + (dy * far) / 2, z + (dz * far) / 2],
                turn: [0, -turn, rise - PI / 2],
                finish: 'metal',
              },
              10,
            )
            .ball(thick, COLOR.steel, { at: [x, y, z] })
          ;[x, y, z] = [x + dx * far, y + dy * far, z + dz * far]
        }
        // The pencil marks that are not used yet
        for (const i of [0, 1])
          // Once the first bend is made, a second mark to the left of it is on the bench side of the bend.
          if (count <= i && (i ? second : first) > 0 && !(count && second < first)) {
            const turn = i && count ? one : 0
            const along = i ? (second - first) * inch : 0
            kit.cylinder(
              thick * 1.12,
              0.006,
              COLOR.iron,
              {
                at: [
                  (first - long / 2) * inch + (i ? along * Math.cos(turn) : 0),
                  0.006 + thick,
                  along * Math.sin(turn),
                ],
                turn: [0, -turn, PI / 2],
              },
              10,
            )
          }
      })
    }
  },
  'code-pages'({ object, read }) {
    const page = plate(0.25, 0.33, 512, (context, scale) => {
      const number = Number(read('page') ?? 1)
      const write = (text: string, y: number, size: number) => {
        context.font = `600 ${size * scale}px sans-serif`
        context.fillText(text, 0, y * scale, 0.23 * scale)
      }
      write('Code pages', -0.13, 0.026)
      write(String(number), -0.055, 0.075)
      write(PAGES[number - 1]?.[0] ?? '', 0.02, 0.026)
      for (let i = 0; i < 5; i++)
        context.fillRect(
          -0.1 * scale,
          (0.05 + i * 0.02) * scale,
          (i === 4 ? 0.1 : 0.2) * scale,
          0.005 * scale,
        )
    })
    page.rotation.x = PI / 2
    page.position.set(0.005, 0, 0.0135)
    object.add(loose(page))
    let seen = read('page')
    return () => {
      if (seen === read('page')) return
      seen = read('page')
      page.write()
    }
  },
}
