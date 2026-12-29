import { plumbingText, PLUMBING, type FIXTURES } from '../equipment/fixtures'
import type { Model } from '../equipment/models'
import { plate } from '../equipment/plate'
import { remade } from '../equipment/rig-parts'
import { inches } from '../equipment/inches'
import { placed, WALL, type Bay } from '../equipment/shop'
import { COLOR, Kit, SAFETY, SIZE, type Vec3 } from '../look'
import { table } from './furniture'
import { loose, type Look, type View } from './workshop-trades'

// How the bathroom and the utility room look. The rules are in equipment/fixtures.ts.

type EquipmentId = keyof typeof FIXTURES
const { PI } = Math
const BENCH = SIZE.benchHeight
const LYING: Vec3 = [0, 0, PI / 2]
const FACING: Vec3 = [PI / 2, 0, 0]
/** Flames are blue when gas burns well. */
const FLAME = COLOR.denim

const can = (kit: Kit, color: number) =>
  kit
    .cylinder(0.045, 0.1, color, { at: [0, 0.05, 0] }, 18)
    .cylinder(0.046, 0.05, COLOR.paper, { at: [0, 0.05, 0] }, 18)
    .cylinder(0.03, 0.03, COLOR.iron, { at: [0, 0.115, 0] }, 14)

export const FIXTURE_MODELS: Partial<Record<EquipmentId, Model>> = {
  // Its sheet changes, so the view adds that.
  'plumbing-drawing': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.5, 0.38, 0.008], COLOR.paper, { turn: [0, 0, 0.03] })
        .box([0.5, 0.38, 0.008], COLOR.paper, { at: [0, 0, 0.006] })
        .box([0.02, 0.38, 0.014], COLOR.teal, { at: [-0.24, 0, 0.006] }),
  },
  // The view adds the pipe, which goes into the elbow.
  'plastic-pipe': {
    pose: 'standing',
    draw: (kit) =>
      kit
        .box([0.5, 0.012, 0.14], COLOR.oak, { at: [0, 0.006, 0] })
        .cylinder(0.034, 0.09, COLOR.paper, { at: [0.17, 0.05, 0], turn: LYING }, 18)
        .cylinder(0.034, 0.09, COLOR.paper, { at: [0.215, 0.085, 0] }, 18)
        .ball(0.034, COLOR.paper, { at: [0.215, 0.05, 0] }),
  },
  'pipe-primer': { pose: 'standing', draw: (kit) => can(kit, COLOR.plum) },
  'pipe-cement': { pose: 'standing', draw: (kit) => can(kit, COLOR.denim) },
  // Its line changes, so the view adds it.
  'service-card': {
    pose: 'flat',
    draw: (kit) =>
      kit
        .box([0.26, 0.18, 0.008], COLOR.lamplight)
        .cylinder(0.012, 0.012, COLOR.iron, { at: [0, 0.075, 0.002], turn: FACING }),
  },
}

/** The middle of the sink's bowl, and the place of its drain in the wall. All are seen from the sink's foot. */
const SINK = { top: 0.84, deep: 0.16, wall: -0.3 }

function bathCorner(): Bay {
  const { top, deep, wall } = SINK
  const sink = new Kit()
    .box([0.62, 0.03, 0.05], COLOR.paper, { at: [0, top, 0.235] })
    .box([0.62, 0.03, 0.12], COLOR.paper, { at: [0, top, -0.21] })
  for (const side of [-1, 1])
    sink
      .box([0.05, 0.03, 0.4], COLOR.paper, { at: [side * 0.285, top, 0.02] })
      .box([0.02, deep, 0.42], COLOR.paper, { at: [side * 0.255, top - deep / 2, 0.02] })
      .cylinder(0.014, top, COLOR.steel, { at: [side * 0.27, top / 2, 0.2], finish: 'metal' }, 10)
      // The supply valves on the wall
      .cylinder(0.012, 0.08, COLOR.copper, { at: [side * 0.13, 0.53, wall + 0.04], turn: FACING }, 10)
      .box([0.05, 0.02, 0.02], side < 0 ? COLOR.coral : COLOR.denim, {
        at: [side * 0.13, 0.53, wall + 0.09],
      })
      .cylinder(0.006, 0.28, COLOR.steel, { at: [side * 0.13, 0.67, wall + 0.05], finish: 'metal' }, 8)
  sink
    .box([0.52, deep, 0.02], COLOR.paper, { at: [0, top - deep / 2, 0.22] })
    .box([0.52, deep, 0.02], COLOR.paper, { at: [0, top - deep / 2, -0.18] })
    .box([0.52, 0.02, 0.42], COLOR.paper, { at: [0, top - deep, 0.02] })
    // The faucet, the pipe below the drain, and the pipe in the wall
    .cylinder(0.018, 0.14, COLOR.steel, { at: [0, top + 0.07, -0.21], finish: 'metal' }, 12)
    .box([0.03, 0.025, 0.16], COLOR.steel, { at: [0, top + 0.14, -0.14], finish: 'metal' })
    .cylinder(0.02, 0.09, COLOR.steel, { at: [0, top - deep - 0.05, 0.02], finish: 'metal' }, 14)
    .cylinder(0.024, 0.08, COLOR.steel, { at: [0, 0.457, wall + 0.04], turn: FACING, finish: 'metal' }, 14)
  return {
    wall: COLOR.mint,
    build(kit) {
      table(kit, [-1.35, 0, -2.05], [1.5, BENCH, 0.75], COLOR.pine, COLOR.iron)
      // Tiles behind the sink and the toilet
      kit.box([2.4, 1.2, 0.02], COLOR.paper, { at: [1.05, 0.6, WALL + 0.02] })
      kit.box([2.4, 0.04, 0.03], COLOR.teal, { at: [1.05, 1.22, WALL + 0.02] })
      kit.box([0.5, 0.6, 0.015], COLOR.daylight, { at: [0.45, 1.75, WALL + 0.02] })
    },
    fixed: {
      'wash-basin': placed(sink, [0.45, 0, -2.25]),
      toilet: placed(
        new Kit().box([0.4, 0.01, 0.5], COLOR.concrete, { at: [0, 0.005, 0] }),
        [1.65, 0, -2.1],
      ),
    },
    board: [-1.35, 1.7, WALL + 0.03],
    bench: { at: [-1.35, BENCH, -2.05], width: 1.4, depth: 0.65 },
    shadows: [
      { at: [-1.35, 0, -2.05], size: [1.8, 1] },
      { at: [0.45, 0, -2.25], size: [0.8, 0.7] },
      { at: [1.65, 0, -2.05], size: [0.6, 0.9] },
    ],
    lamp: [0.4, 2.4, -0.9],
  }
}

function utilityRoom(): Bay {
  const heater = new Kit()
    .cylinder(0.27, 1.35, COLOR.cream, { at: [0, 0.76, 0] }, 28)
    .cylinder(0.24, 0.08, COLOR.iron, { at: [0, 0.04, 0] }, 28)
    .cylinder(0.02, 0.7, COLOR.copper, { at: [-0.12, 1.78, 0], finish: 'metal' }, 10)
    .cylinder(0.02, 0.7, COLOR.copper, { at: [0.12, 1.78, 0], finish: 'metal' }, 10)
    .box([0.16, 0.2, 0.02], COLOR.paper, { at: [0, 1.05, 0.268] })
    .box([0.16, 0.02, 0.024], SAFETY.caution, { at: [0, 1.17, 0.268] })
    // The relief valve and its pipe
    .cylinder(0.025, 0.07, COLOR.brass, { at: [0.3, 1.25, 0], turn: LYING, finish: 'metal' }, 12)
    .box([0.07, 0.012, 0.02], COLOR.brass, { at: [0.33, 1.3, 0], finish: 'metal' })
    .cylinder(0.013, 1.12, COLOR.copper, { at: [0.35, 0.69, 0], finish: 'metal' }, 10)
    .cylinder(0.07, 0.01, COLOR.iron, { at: [0.35, 0.006, 0] }, 18)
  const furnace = new Kit()
    // The case is open in front, so that the burners and the fan can be seen.
    .box([0.62, 1.4, 0.03], COLOR.steel, { at: [0, 0.7, -0.27] })
    .box([0.03, 1.4, 0.57], COLOR.steel, { at: [-0.31, 0.7, 0] })
    .box([0.03, 1.4, 0.57], COLOR.steel, { at: [0.31, 0.7, 0] })
    .box([0.62, 0.03, 0.57], COLOR.steel, { at: [0, 0.015, 0] })
    .box([0.62, 0.03, 0.57], COLOR.steel, { at: [0, 0.62, 0] })
    .box([0.62, 0.03, 0.57], COLOR.steel, { at: [0, 1.4, 0] })
    .box([0.62, 0.05, 0.02], COLOR.steel, { at: [0, 1.36, 0.27] })
    // The burners, the pipes that the hot gas goes through, and the fan in the vent
    .box([0.5, 0.04, 0.05], COLOR.iron, { at: [0, 0.74, 0.12] })
    .box([0.12, 0.09, 0.09], COLOR.brass, { at: [-0.2, 0.7, 0.2], finish: 'metal' })
    .cylinder(0.075, 0.09, COLOR.iron, { at: [0.17, 1.24, 0.16], turn: FACING }, 18)
    .cylinder(0.04, 1.15, COLOR.paper, { at: [0.17, 1.82, 0.12] }, 14)
    .box([0.13, 0.09, 0.02], COLOR.leaf, { at: [0.2, 0.52, 0.2] })
  for (let i = 0; i < 4; i++)
    furnace.cylinder(0.035, 0.4, COLOR.copper, { at: [-0.19 + i * 0.1, 1, -0.05], finish: 'metal' }, 12)
  const door = new Kit()
    .box([0.94, 2.06, 0.05], COLOR.walnut, { at: [0, 1.03, 0] })
    .box([0.82, 1.94, 0.02], COLOR.spruce, { at: [0, 0.99, 0.025] })
    .box([0.4, 0.4, 0.01], COLOR.daylight, { at: [0, 1.55, 0.036] })
    .ball(0.035, COLOR.brass, { at: [0.33, 0.95, 0.06], finish: 'metal' })
    .box([0.09, 0.17, 0.03], COLOR.iron, { at: [0.62, 1.3, 0.02] })
  const alarm = new Kit()
    .box([0.17, 0.17, 0.04], COLOR.paper)
    .box([0.1, 0.045, 0.004], COLOR.iron, { at: [0, 0.035, 0.021] })
    .cylinder(0.018, 0.012, COLOR.teal, { at: [0, -0.04, 0.024], turn: FACING })
  // The seam of two pieces of duct along the wall. The view adds the pieces, which sag.
  const duct = new Kit().box([0.2, 0.26, 0.26], COLOR.iron)
  return {
    wall: COLOR.plaster,
    build(kit) {
      table(kit, [1.95, 0, -2.1], [0.75, BENCH, 0.65], COLOR.pine, COLOR.iron)
      kit.box([0.44, 0.75, 0.42], COLOR.steel, { at: [0.25, 1.78, -2.35], finish: 'metal' })
    },
    fixed: {
      'front-door': placed(door, [-1.85, 0, WALL + 0.03]),
      'water-heater': placed(heater, [-0.8, 0, -2.2]),
      furnace: placed(furnace, [0.25, 0, -2.2]),
      'co-alarm': placed(alarm, [-0.25, 1.65, WALL + 0.03]),
      'furnace-filter': placed(
        new Kit().box([0.42, 0.02, 0.1], COLOR.iron, { at: [0, 0.01, 0] }),
        [1.05, 0, -2.25],
      ),
      duct: placed(duct, [1.15, 2.05, -2.35]),
    },
    board: [1.95, 1.45, WALL + 0.03],
    bench: { at: [1.95, BENCH, -2.1], width: 0.65, depth: 0.55 },
    shadows: [
      { at: [-0.8, 0, -2.2], size: [0.8, 0.8] },
      { at: [0.25, 0, -2.2], size: [0.9, 0.9] },
      { at: [1.95, 0, -2.1], size: [1, 0.9] },
    ],
    lamp: [0.2, 2.4, -0.9],
  }
}

export const FIXTURE_BAYS: Record<string, () => Bay> = {
  'bath-corner': bathCorner,
  'utility-room': utilityRoom,
}

// --- What changes ---

/** Builds the part again when one of the properties has changed. */
const drawn =
  (properties: string[], build: (kit: Kit, value: (property: string) => string) => void): View =>
  ({ object, read }: Look) => {
    const part = remade(object)
    const value = (property: string) => String(read(property))
    return () => void part(properties.map(value).join(), (kit) => build(kit, value))
  }

/** One line of writing that is made again when it changes. */
const sign =
  (
    size: [number, number],
    at: Vec3,
    turn: number,
    text: (read: Look['read']) => string,
    high: number,
  ): View =>
  ({ object, read }) => {
    const face = plate(size[0], size[1], 256, (context, scale) => {
      context.font = `600 ${high * scale}px sans-serif`
      context.fillText(text(read), 0, 0, size[0] * scale)
    })
    face.rotation.x = turn
    face.position.set(...at)
    object.add(loose(face))
    let seen = text(read)
    return () => {
      if (seen === text(read)) return
      seen = text(read)
      face.write()
    }
  }
const both =
  (...views: View[]): View =>
  (look, world) => {
    const draws = views.map((view) => view(look, world))
    return (now) => draws.forEach((draw) => draw(now))
  }

const WHO: Record<string, string> = {
  nobody: 'Who? –',
  myself: 'Me',
  'licensed-person': 'Licensed person',
}

export const FIXTURE_VIEWS: Partial<Record<EquipmentId, View>> = {
  'plumbing-drawing'({ object, read }, world) {
    const { values } = world.thing(String(object.userData.thing))
    const page = plate(0.45, 0.35, 512, (context, scale) => {
      const sheet = String(read('sheet'))
      const size = { ...PLUMBING, ...values }
      context.lineWidth = 0.004 * scale
      context.strokeStyle = context.fillStyle
      const line = (points: number[], dashes: number[] = []) => {
        context.setLineDash(dashes.map((dash) => dash * scale))
        context.beginPath()
        for (let i = 0; i < points.length; i += 2)
          context.lineTo(points[i]! * scale, points[i + 1]! * scale)
        context.stroke()
      }
      const write = (text: string, x: number, y: number, high = 0.02) => {
        context.font = `600 ${high * scale}px sans-serif`
        context.fillText(text, x * scale, y * scale)
      }
      const [dash, cold, hot] = [
        [0.012, 0.008],
        [0.03, 0.006, 0.003, 0.006],
        [0.03, 0.006, 0.003, 0.006, 0.003, 0.006],
      ]
      if (sheet === 'riser') {
        write('The pipes from the side', 0, -0.15)
        line([-0.17, 0.06, 0.1, 0.1, 0.1, 0.16])
        line([-0.06, 0.076, -0.06, -0.12], dash)
        line([-0.17, 0.06, -0.17, -0.02])
        write('sink', -0.17, -0.04)
        write('vent', -0.015, -0.07)
        write(`falls ${inches(size.slope)} per foot`, 0.05, 0.05)
      } else if (sheet === 'sink-detail') {
        write('The wall behind the sink', 0, -0.15)
        line([-0.2, 0.15, 0.2, 0.15])
        line([-0.12, -0.08, 0.12, -0.08, 0.1, -0.03, -0.1, -0.03, -0.12, -0.08])
        const up = (inches: number) => 0.15 - inches * 0.0075
        line([-0.02, up(size['drain-height']), 0.02, up(size['drain-height'])])
        line([-0.08, up(size['supply-height']), -0.05, up(size['supply-height'])])
        line([0.05, up(size['supply-height']), 0.08, up(size['supply-height'])])
        write(`drain ${inches(size['drain-height'])}`, 0, 0.09)
        write(`valves ${inches(size['supply-height'])}`, 0.15, up(size['supply-height']))
      } else {
        write('Seen from above', 0, -0.15)
        line([-0.2, -0.11, 0.2, -0.11])
        line([-0.16, -0.1, -0.04, -0.1, -0.04, -0.03, -0.16, -0.03, -0.16, -0.1])
        line([0.06, -0.1, 0.14, -0.1, 0.14, -0.01, 0.06, -0.01, 0.06, -0.1])
        // Its pipes run in the wall, and are drawn below it here.
        line([-0.1, -0.03, -0.1, 0.012, 0.2, 0.012])
        line([0.1, -0.01, 0.1, 0.012])
        line([0.17, 0.012, 0.17, -0.11], dash)
        line([-0.2, -0.005, -0.13, -0.005, -0.13, -0.03], cold)
        line([-0.2, -0.016, -0.145, -0.016, -0.145, -0.03], hot)
        write('sink', -0.1, -0.065)
        write('toilet', 0.1, -0.055)
        for (const [i, [name, dashes]] of (
          [
            ['drain', []],
            ['vent', dash],
            ['cold', cold],
            ['hot', hot],
          ] as [string, number[]][]
        ).entries()) {
          line([-0.17, 0.03 + i * 0.035, 0.02, 0.03 + i * 0.035], dashes)
          write(name, 0.08, 0.03 + i * 0.035)
        }
      }
      context.setLineDash([])
    })
    page.rotation.x = PI / 2
    page.position.set(0.012, 0, 0.0115)
    object.add(loose(page))
    const shown = () => plumbingText(String(read('sheet')), values)
    let seen = shown()
    return () => {
      if (seen === shown()) return
      seen = shown()
      page.write()
    }
  },
  'plastic-pipe'({ object, read }, world) {
    const part = remade(object)
    const id = String(object.userData.thing)
    return () => {
      const primed = world.noteOf(id).toLowerCase().includes('purple')
      const [glued, held, smooth] = [
        read('joint') !== 'none',
        read('held') === 'yes',
        read('cut-end') === 'smooth',
      ]
      part([primed, glued, held, smooth].join(), (kit) => {
        // Not held, it creeps back out.
        const end = glued ? (held ? 0.14 : 0.125) : 0.06
        kit.cylinder(0.026, 0.28, COLOR.paper, { at: [end - 0.14, 0.05, 0], turn: LYING }, 18)
        if (primed) kit.cylinder(0.0268, 0.03, COLOR.plum, { at: [end - 0.02, 0.05, 0], turn: LYING }, 18)
        if (!glued && !smooth)
          for (let i = 0; i < 5; i++)
            kit.box([0.008, 0.012, 0.004], COLOR.concrete, {
              at: [end, 0.05 + Math.cos(i * 1.26) * 0.025, Math.sin(i * 1.26) * 0.025],
              turn: [i, 0, 0.5],
            })
      })
    }
  },
  'wash-basin': drawn(['trap', 'slip-nuts', 'stopper', 'supply', 'water', 'leak'], (kit, value) => {
    const { top, deep, wall } = SINK
    const [low, back, y] = [top - deep - 0.09, wall + 0.08, 0.457]
    const trap = value('trap')
    if (trap !== 'none') {
      const right = trap === 'right'
      kit.tube(
        right
          ? [
              [0, low, 0.02],
              [0, 0.44, 0.02],
              [0, 0.375, -0.01],
              [0, 0.36, -0.05],
              [0, 0.375, -0.09],
              [0, y, -0.12],
              [0, y, back],
            ]
          : [
              [0, low, 0.02],
              [0, 0.5, 0.02],
              [0.06, 0.462, 0.01],
              [0.12, y, -0.05],
              [0.06, y, -0.12],
              [0, y, -0.15],
              [0, y, back],
            ],
        0.02,
        COLOR.steel,
      )
      const gap = value('slip-nuts') === 'loose' ? 0.022 : 0
      kit
        .cylinder(0.032, 0.026, COLOR.iron, { at: [0, low - gap, 0.02] }, 10)
        .cylinder(0.032, 0.026, COLOR.iron, { at: [0, y, back - gap], turn: FACING }, 10)
    }
    // The stopper, the water, and what runs or drips
    kit.cylinder(0.026, 0.012, COLOR.iron, {
      at: [0, top - deep + (value('stopper') === 'open' ? 0.04 : 0.014), 0.02],
    })
    const running = value('supply') === 'on'
    if (running)
      kit.cylinder(0.008, 0.27, COLOR.daylight, { at: [0, top - 0.005, -0.065], finish: 'glass' }, 8)
    if (value('water') === 'true')
      kit.box([0.49, 0.1, 0.38], COLOR.denim, { at: [0, top - 0.09, 0.02], finish: 'glass' })
    if (value('leak') === 'drips')
      for (const [x, at, z] of [
        [0.01, low - 0.05, 0.03],
        [0.005, y - 0.06, back],
      ])
        kit.ball(0.009, COLOR.denim, { at: [x!, at!, z!] })
    if (value('leak') === 'pours' || value('leak') === 'drips')
      kit.cylinder(
        value('leak') === 'pours' ? 0.3 : 0.1,
        0.004,
        COLOR.denim,
        { at: [0, 0.004, 0], finish: 'glass' },
        24,
      )
  }),
  toilet: drawn(['rocks', 'leak', 'ring'], (kit, value) => {
    // It stands crooked as long as it rocks.
    const lean: Vec3 = [0, 0, value('rocks') === 'true' ? 0.035 : 0]
    const at = (x: number, y: number, z: number): Vec3 => [x - Math.sin(lean[2]) * y, y, z]
    kit
      .cylinder(
        0.09,
        0.03,
        value('ring') === 'new' ? COLOR.lamplight : COLOR.brass,
        { at: [0, 0.02, 0] },
        18,
      )
      .box([0.24, 0.3, 0.36], COLOR.paper, { at: at(0, 0.18, 0.02), turn: lean })
      .cylinder([0.2, 0.13], 0.16, COLOR.paper, { at: at(0, 0.38, 0.08), turn: lean }, 24)
      .cylinder(0.205, 0.025, COLOR.cream, { at: at(0, 0.47, 0.08), turn: lean }, 24)
      .box([0.42, 0.36, 0.18], COLOR.paper, { at: at(0, 0.62, -0.2), turn: lean })
      .box([0.45, 0.03, 0.21], COLOR.cream, { at: at(0, 0.81, -0.2), turn: lean })
      .box([0.05, 0.015, 0.02], COLOR.steel, { at: at(-0.14, 0.74, -0.1), turn: lean, finish: 'metal' })
    for (const side of [-1, 1])
      kit.cylinder(0.012, 0.03, COLOR.steel, { at: [side * 0.145, 0.03, 0.05], finish: 'metal' }, 8)
    if (value('leak') === 'true')
      kit.cylinder(0.26, 0.004, COLOR.denim, { at: [0.06, 0.012, 0.15], finish: 'glass' }, 24)
  }),
  'water-heater': both(
    drawn(['relief-pipe', 'power'], (kit, value) => {
      if (value('relief-pipe') === 'capped')
        kit.cylinder(0.022, 0.04, COLOR.brass, { at: [0.35, 0.13, 0], finish: 'metal' }, 12)
      kit.ball(0.012, value('power') === 'on' ? COLOR.leaf : COLOR.iron, { at: [0.06, 0.55, 0.265] })
    }),
    sign([0.15, 0.12], [0, 1.03, 0.2795], PI / 2, (read) => `${Number(read('temperature'))}°F`, 0.045),
  ),
  furnace({ object, read }) {
    const part = remade(object)
    return () => {
      const running = read('power') === 'on' && read('call-for-heat') === 'on'
      const stops = Number(read('stops-at'))
      const step = Number(read('watch'))
      const reached = running ? Math.min(step, stops || 6) : 0
      // Where it stops for want of a flame signal or of air, the flames are out again.
      const lost = running && (step > (stops || 6) || (stops > 4 && step === stops))
      part([read('power'), read('door'), reached, lost].join(), (kit) => {
        kit.ball(0.014, reached > 0 ? COLOR.coral : COLOR.iron, { at: [0.17, 0.55, 0.215] })
        // The fan in the vent
        kit.box([0.11, 0.018, 0.01], COLOR.steel, {
          at: [0.17, 1.24, 0.212],
          turn: [0, 0, reached >= 2 && !lost ? 0.8 : 0],
          finish: 'metal',
        })
        const glows = !lost && (reached === 3 || reached === 4)
        kit.cylinder(
          0.009,
          0.07,
          glows ? COLOR.coral : COLOR.concrete,
          { at: [0.21, 0.79, 0.12], turn: LYING, finish: glows ? 'glow' : 'matte' },
          8,
        )
        if (reached >= 4 && !lost)
          for (let i = 0; i < 4; i++)
            kit.cylinder(
              [0, 0.024],
              0.11,
              FLAME,
              { at: [-0.19 + i * 0.1, 0.815, 0.12], finish: 'glow' },
              10,
            )
        // The big fan, behind a door that opens
        kit.cylinder(0.2, 0.2, COLOR.iron, { at: [-0.05, 0.32, -0.05], turn: LYING }, 20)
        kit.cylinder(
          0.06,
          0.24,
          reached >= 6 && !lost ? COLOR.leaf : COLOR.steel,
          { at: [-0.05, 0.32, -0.05], turn: LYING },
          12,
        )
        const open = read('door') === 'open'
        kit.box([0.6, 0.42, 0.02], COLOR.denim, {
          at: open ? [-0.58, 0.24, 0.42] : [0, 0.24, 0.285],
          turn: [0, open ? 1.2 : 0, 0],
        })
      })
    }
  },
  'furnace-filter'({ object, read }, world) {
    const part = remade(object)
    return () => {
      const fresh = read('state') === 'new'
      // The one that is not in the furnace stands here.
      const dirty = world.things.some(
        ({ equipment, values }) => equipment === 'furnace' && values?.fault === 3,
      )
      part(String(fresh), (kit) => {
        const paper = fresh ? (dirty ? COLOR.concrete : COLOR.cream) : COLOR.paper
        kit.box([0.4, 0.4, 0.03], COLOR.oak, { at: [0, 0.215, 0], turn: [-0.12, 0, 0] })
        for (let i = 0; i < 9; i++)
          kit.box([0.03, 0.35, 0.035], paper, { at: [-0.16 + i * 0.04, 0.215, 0.002], turn: [-0.12, 0, 0] })
      })
    }
  },
  'service-card': sign(
    [0.24, 0.09],
    [0, -0.01, 0.0055],
    PI / 2,
    (read) => WHO[String(read('who'))] ?? '',
    0.028,
  ),
  'co-alarm': both(
    drawn(['alarm'], (kit, value) => {
      if (value('alarm') === 'sounding')
        kit
          .ball(0.014, SAFETY.stop, { at: [0.055, -0.04, 0.024] })
          .box([0.012, 0.09, 0.01], SAFETY.stop, { at: [0.12, 0, 0], turn: [0, 0, 0] })
          .box([0.012, 0.09, 0.01], SAFETY.stop, { at: [-0.12, 0, 0], turn: [0, 0, 0] })
    }),
    sign([0.095, 0.04], [0, 0.035, 0.0245], PI / 2, (read) => `${Number(read('level') ?? 0)}`, 0.034),
  ),
  // It stands open as long as the learner is outside.
  'front-door': drawn(['place'], (kit, value) => {
    if (value('place') === 'outside')
      kit
        .box([0.8, 1.92, 0.012], COLOR.daylight, { at: [0, 0.98, 0.042] })
        .box([0.8, 0.5, 0.004], COLOR.leaf, { at: [0, 0.27, 0.05] })
        .box([0.04, 1.94, 0.6], COLOR.spruce, { at: [-0.42, 0.98, 0.33] })
  }),
  duct: drawn(['seam', 'hangers'], (kit, value) => {
    const seam = value('seam')
    const color = { 'cloth-tape': COLOR.concrete, 'foil-tape': COLOR.paper, sealant: COLOR.cream }[seam]
    // With nothing to hold it, it sags at the seam.
    const sag = value('hangers') === 'spaced' ? 0 : 0.08
    for (const side of [-1, 1])
      kit.box([0.62, 0.3, 0.3], COLOR.steel, {
        at: [side * 0.42, Math.sin(sag) * 0.31, 0],
        turn: [0, 0, side * sag],
        finish: 'metal',
      })
    if (color !== undefined) {
      kit.box([0.24, 0.31, 0.31], color, seam === 'foil-tape' ? { finish: 'metal' } : {})
      // Cloth tape lets go at its edges.
      if (seam === 'cloth-tape')
        kit.box([0.06, 0.1, 0.004], color, { at: [0.12, -0.1, 0.18], turn: [0, 0.7, 0.3] })
    }
    if (value('hangers') === 'spaced')
      for (const x of [-0.45, 0.45])
        kit
          .box([0.03, 0.31, 0.31], COLOR.iron, { at: [x, 0, 0] })
          .box([0.03, 0.5, 0.01], COLOR.iron, { at: [x, 0.4, 0.15] })
  }),
}
