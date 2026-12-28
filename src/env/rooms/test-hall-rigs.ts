import { Group } from 'three'
import { isOn, panel, remade, show, type Panel } from '../equipment/rig-parts'
import type { Bring, Rig } from '../equipment/site-scene'
import { arrow, blob, line, screen, text } from '../lab/drawing'
import { COLOR, Kit, SAFETY, type Vec3 } from '../look'
import { lineWords, TRIAL, trialOf, type Trial } from '../rigs/control'
import { alternate, loopOf, outputAt, stageOf, SUPPLY } from '../rigs/electronics'
import { chipsOn, inputsOf, KINDS, letterOf, outputsOn, PLACES, switchesOn } from '../rigs/logic'
import { patternAt, wingAt } from '../rigs/fluids'
import { pull, sampleOf, STRAINS, stuffOf, type BeamShape } from '../rigs/materials'
import { graph, readout } from '../rigs/screens'
import {
  backfillOf,
  TRUSS_SPAN,
  trussForces,
  TRUSSES,
  WALL,
  wallHeight,
  type TrussKind,
} from '../rigs/structures'

// What changes on the rigs of the test hall: samples, water, smoke, moving parts and screens.

const { PI } = Math
type Size = [number, number]

export const FRAME = { x: -2, grip: 1.25, screen: { at: [0.98, 1.72, -0.25], size: [0.8, 0.6] } as Panel }
export const BEAM = {
  x: 0.15,
  /** Of the rig, for a beam of 6 m */
  long: 2.1,
  top: 0.75,
  screen: { at: [0, 2.12, -0.24], size: [1.35, 0.34] } as Panel,
}
export const COLUMN = { x: 2.1, screen: { at: [0, 2.32, -0.1], size: [0.62, 0.2] } as Panel }
export const TRUSS = { span: TRUSS_SPAN / 100, y: 1 }
export const SOIL_BOX = {
  width: 1.5,
  height: 0.95,
  y: 1.27,
  screen: { at: [0, 2.03, -0.2], size: [1.5, 0.34] } as Panel,
}
export const DYE = { long: 1.15, wide: 0.12, y: 1.02 }
export const TUNNEL = {
  width: 2.4,
  height: 0.7,
  y: 1.3,
  model: -0.2,
  /** Models are drawn this many times larger. */
  scale: 3,
  screen: { at: [0, 1.95, -0.2], size: [1.5, 0.36] } as Panel,
}
export const ROTOR = { y: 0.98, screen: { at: [0, 1.72, -0.2], size: [1.3, 0.4] } as Panel }
export const EXCHANGER = {
  y: 1.22,
  long: 1.5,
  screen: { at: [0, 1.88, -0.2], size: [1.7, 0.4] } as Panel,
}
export const TANK = {
  x: -1.45,
  radius: 0.27,
  height: 1.15,
  rack: 1.1,
  screen: { at: [-0.2, 1.5, -0.2], size: [1.5, 0.9] } as Panel,
}

export const BRAIN = { width: 0.62, top: 1.98, step: 0.14 }
export const AC = { screen: { at: [0, 1.62, -0.2], size: [1.05, 0.56] } as Panel }
export const AMP = { screen: { at: [0, 1.62, -0.2], size: [1.05, 0.56] } as Panel }
export const LOGIC_BOARD = {
  size: [1.62, 0.9] as Size,
  y: 1.36,
  /** The middle of each place for a chip, from the middle of the board */
  places: Array.from({ length: PLACES }, (_, i): Size => [-0.42 + (i % 4) * 0.3, i < 4 ? 0.2 : -0.18]),
}
const CHIP: Size = [0.17, 0.11]

/** Where a tool is: on a rig of this kind, or somewhere else */
function rigUnder({ world, id }: Rig, equipment: string) {
  const place = world.placeOf(id)
  return place.at === 'on' && world.thing(place.id).equipment === equipment ? place.id : undefined
}

/** Water that a pipe or a needle gives a direction, in a glass tube */
function drawDye(context: CanvasRenderingContext2D, [w, h]: Size, pattern: string) {
  context.fillStyle = '#cfe6ea'
  context.fillRect(-w / 2, -h / 2, w, h)
  const ink = '#2b4fa0'
  const wave = (x: number, seed: number) =>
    Math.sin(x * 0.035 + seed) + 0.6 * Math.sin(x * 0.09 + seed * 3.1) + 0.4 * Math.sin(x * 0.21 + seed * 7)
  const thread = (seed: number, grows: (x: number) => number, width: number) =>
    line(
      context,
      Array.from({ length: 120 }, (_, i) => {
        const x = (i / 119) * w
        return [x - w / 2, grows(x / w) * wave(x, seed) * h * 0.2]
      }),
      ink,
      width,
    )
  if (pattern === 'smooth') thread(0, () => 0, 4)
  if (pattern === 'changing') thread(1, (x) => Math.max(0, Math.sin(x * 9)) * 0.6, 4)
  if (pattern === 'rough') {
    context.fillStyle = 'rgba(43, 79, 160, 0.28)'
    context.fillRect(-w * 0.36, -h / 2, w, h)
    for (let i = 0; i < 9; i++) thread(i, (x) => Math.min(1.1, x * 5), 1.5)
  }
}

/** Threads of smoke around a wing or a body in the middle. All sizes are parts of the height. */
function drawSmoke(
  context: CanvasRenderingContext2D,
  [w, h]: Size,
  {
    isBlowing,
    wing,
    isBlunt,
    middle,
  }: { isBlowing: boolean; wing?: number; isBlunt: boolean; middle: number },
) {
  context.fillStyle = '#26333b'
  context.fillRect(-w / 2, -h / 2, w, h)
  if (!isBlowing) return
  const stalled = wing !== undefined && wingAt(wing).stalled
  const size = wing === undefined ? 0.2 : 0.06
  for (let i = 0; i < 13; i++) {
    const from = (i - 6) / 13.5
    const points: number[][] = []
    for (let n = 0; n <= 90; n++) {
      const x = -w / 2 + (n / 90) * w
      // Measured from the middle of the model
      const along = (x - middle) / h
      const spread = size * Math.exp(-((along * 2.6) ** 2)) * Math.exp(-Math.abs(from) * 5)
      let y = -from + Math.sign(-from || -1) * spread
      if (wing !== undefined) {
        // A wing turns the air: up a little before it and down behind it.
        const down = wingAt(wing).lift * 0.06
        y +=
          (along < 0 ? -down * Math.exp(along * 4) : down * (1 - 2 * Math.exp(-along * 2))) *
          (1 - Math.abs(from))
      }
      const isBehind =
        along > (stalled ? 0 : 0.18) &&
        (stalled ? from >= 0 && from < 0.22 : isBlunt && Math.abs(from) < 0.17)
      if (isBehind) y += 0.055 * Math.sin(along * 17 + i * 2.2) * Math.min(1, along * 3)
      points.push([x, y * h])
    }
    line(context, points, 'rgba(235, 243, 247, 0.75)', 3)
  }
}

/** How far a beam bends on its rig. Drawn five times larger than it is, or it could not be seen. */
const sagOf = (world: Rig['world'], rig: string) =>
  world.value(rig, 'holds') === false
    ? 0.16
    : Math.min(0.12, ((Number(world.value(rig, 'deflection')) || 0) / 3000) * 5)

export const BRING: Record<string, Bring> = {
  // --- Materials ---
  'load-frame'(object, rig) {
    const { at, size } = FRAME.screen
    const curve = screen(object, size, at, (context, scale) => {
      const sample = rig.world.things.find(({ id }) => {
        const place = rig.world.placeOf(id)
        return place.at === 'on' && place.id === rig.id
      })
      if (!sample) return readout(context, scale, size, ['No sample'])
      const strain = STRAINS[rig.number('stretch')]!
      const kind = sampleOf(sample.values)
      const end = Math.min(strain, kind.breaks - 1e-6)
      // The axis follows the test, so the straight part at its start can be seen.
      const across = [0.12, 0.5, 2, 10, 30].find((limit) => strain <= limit)!
      graph(context, scale, size, {
        x: [0, across],
        y: [0, 420],
        across: `strain, 0 to ${across} %`,
        up: `stress ${show(rig, 'stress', 'MPa')}, force ${show(rig, 'force', 'kN')}`,
        lines: [
          {
            points: Array.from({ length: 120 }, (_, i) => {
              const now = (end * i) / 119
              return [now, pull(kind, now).stress] as const
            }),
            color: SAFETY.caution,
          },
        ],
      })
      if (rig.read('broken')) text(context, 'broken', 0, 0, size[1] * scale * 0.12, COLOR.coral)
    })
    return () => curve.write()
  },
  'test-sample'(object, rig) {
    const [mat, part] = [object.children[0], remade(object)]
    return {
      move() {
        const frame = rigUnder(rig, 'load-frame')
        if (mat) mat.visible = !frame
        const strain = frame ? STRAINS[Number(rig.world.value(frame, 'stretch'))]! : 0
        const { color, breaks } = sampleOf(rig.values)
        part(`${strain}`, (kit) => {
          const broken = strain >= breaks
          const y = frame ? 0 : 0.042
          const middle = 0.16 * (1 + Math.min(strain, breaks) / 100)
          for (const s of [-1, 1]) {
            const gap = broken ? 0.012 : 0
            kit
              .cylinder(0.03, 0.13, color, {
                at: [s * (middle / 2 + 0.062 + gap), y, 0],
                turn: [0, 0, PI / 2],
                finish: 'metal',
              })
              .cylinder(0.015, middle / 2, color, {
                at: [s * (middle / 4 + gap), y, 0],
                turn: [0, 0, PI / 2],
                finish: 'metal',
              })
          }
        })
      },
    }
  },
  'beam-rig'(object, rig) {
    const [parts, write] = [
      remade(object),
      panel(object, BEAM.screen, () => [
        `load ${rig.read('load')} kN on ${rig.read('span')} m`,
        rig.read('holds') === false
          ? 'the beam has given way'
          : `sag ${show(rig, 'deflection', 'mm')}, stress ${show(rig, 'stress', 'MPa')}`,
      ]),
    ]
    return () => {
      const span = (rig.number('span') / 6) * BEAM.long
      const beam = rig.world.things.find(({ id }) => rigUnder({ ...rig, id }, 'beam-rig') === rig.id)
      // Its foot stands on the beam, or waits above the supports.
      const foot = beam
        ? BEAM.top + Number(rig.world.value(beam.id, 'depth')) / 3000 - sagOf(rig.world, rig.id)
        : BEAM.top + 0.2
      parts(`${span} ${foot}`, (kit) => {
        for (const s of [-1, 1])
          kit
            .box([0.12, BEAM.top - 0.34, 0.24], COLOR.slate, {
              at: [(s * span) / 2, 0.3 + (BEAM.top - 0.34) / 2, 0.05],
            })
            .cylinder(0.02, 0.24, COLOR.steel, {
              at: [(s * span) / 2, BEAM.top - 0.02, 0.05],
              turn: [PI / 2, 0, 0],
            })
        kit
          .cylinder(0.035, 1.5 - foot, COLOR.steel, { at: [0, (1.5 + foot) / 2, 0.02], finish: 'metal' })
          .box([0.12, 0.03, 0.2], COLOR.iron, { at: [0, foot + 0.017, 0.03] })
      })
      write()
    }
  },
  'test-beam'(object, rig) {
    const [mat, part] = [object.children[0], remade(object)]
    return {
      move() {
        const frame = rigUnder(rig, 'beam-rig')
        if (mat) mat.visible = !frame
        const at = (property: string) => Number(rig.world.value(frame!, property))
        const [depth, width] = [rig.number('depth') / 3000, rig.number('width') / 3000]
        const long = frame ? (at('span') / 6) * BEAM.long + 0.08 : 0.5
        const isBroken = frame !== undefined && rig.world.value(frame, 'holds') === false
        const sag = frame ? sagOf(rig.world, frame) : 0
        const shape = String(rig.read('shape')) as BeamShape
        part([depth, width, long, sag, shape].join(), (kit) => {
          const { color } = stuffOf(rig.values)
          const pieces = sag ? 12 : 1
          for (let i = 0; i < pieces; i++) {
            const x = ((i + 0.5) / pieces - 0.5) * long
            const u = Math.abs(x) / (long / 2)
            // The line of a beam with a load in the middle, or a kink
            const drop = isBroken ? 1 - u : 1 - 1.5 * u ** 2 + 0.5 * u ** 3
            const slope = isBroken ? -1 : -3 * u + 1.5 * u ** 2
            const turn = Math.atan2(-Math.sign(x) * slope * sag, long / 2)
            const y = depth / 2 + (frame ? 0 : 0.01) - drop * sag
            const piece = (size: Vec3, dy: number) =>
              kit.box(size, color, { at: [x - Math.sin(turn) * dy, y + dy, 0], turn: [0, 0, turn] })
            const step = long / pieces + (pieces > 1 ? 0.006 : 0)
            if (shape === 'bar') piece([step, depth, width], 0)
            else {
              const flange = Math.max(0.006, depth * 0.1)
              for (const s of [-1, 1]) piece([step, flange, width], (s * (depth - flange)) / 2)
              piece([step, depth - 2 * flange, Math.max(0.005, depth * 0.06)], 0)
            }
          }
        })
      },
    }
  },
  'column-rig'(object, rig) {
    const [part, write] = [
      remade(object),
      panel(object, COLUMN.screen, () => [
        `load ${rig.read('load')} N`,
        rig.read('buckled')
          ? 'it has buckled'
          : rig.read('crushed')
            ? 'it is crushed'
            : `sideways ${show(rig, 'sideways', 'mm')}`,
      ]),
    ]
    return () => {
      const [length, ends] = [(rig.number('length') / 2000) * 1.6, String(rig.read('ends'))]
      const out = rig.read('buckled')
        ? 0.2
        : Math.min(0.16, ((Number(rig.read('sideways')) || 0) / 1000) * 4)
      part([length, ends, out].join(), (kit) => {
        const [low, high] = [0.4, 0.4 + length]
        const isClamped = [ends !== 'both-ends-turn', ends === 'both-ends-clamped']
        const shape = (u: number) => {
          if (isClamped[1]) return (1 - Math.cos(2 * PI * u)) / 2
          if (isClamped[0]) return 2.6 * u ** 2 * (1 - u) * 2.6
          return Math.sin(PI * u)
        }
        kit.tube(
          Array.from(
            { length: 11 },
            (_, i) => [out * shape(i / 10), low + (length * i) / 10, 0.06] as const,
          ),
          0.013,
          stuffOf(rig.values).color,
          { finish: 'metal' },
        )
        ;[low, high].forEach((y, i) => {
          const s = i ? 1 : -1
          if (isClamped[i]) kit.box([0.12, 0.09, 0.12], COLOR.iron, { at: [0, y + s * 0.005, 0.06] })
          else kit.ball(0.028, COLOR.brass, { at: [0, y + s * 0.015, 0.06] })
        })
        kit
          .box([0.16, 0.04, 0.16], COLOR.iron, { at: [0, high + 0.065, 0.06] })
          .cylinder(0.03, Math.max(0.01, 2.04 - high - 0.085), COLOR.steel, {
            at: [0, (2.04 + high + 0.085) / 2, 0.06],
            finish: 'metal',
          })
      })
      write()
    }
  },

  // --- Structures ---
  'truss-rig'(object, rig) {
    const [y, z] = [TRUSS.y, 0]
    const plan = () => {
      const kind = String(rig.read('truss')) as TrussKind
      const height = rig.number('height')
      const at = Object.fromEntries(
        Object.entries(TRUSSES[kind].joints as Record<string, readonly [number, number]>).map(
          ([name, [x, up]]) => [name, [(x - 0.5) * TRUSS.span, y + (up * height) / 100] as const],
        ),
      )
      const joint = String(rig.read('joint'))
      const { members } = trussForces(kind, height, joint, rig.number('load'))
      return { at, members, joint, isRead: rig.read('ac') !== 'none', load: rig.number('load') }
    }
    const [wide, high, middle] = [1.84, 1.1, 1.36]
    const board = screen(object, [wide, high], [0, middle, -0.222], (context, scale) => {
      const { at, members, isRead } = plan()
      const put = ([x, up]: readonly [number, number]): Size => [x * scale, (middle - up) * scale]
      context.fillStyle = '#f1e3c4'
      context.fillRect((-wide / 2) * scale, (-high / 2) * scale, wide * scale, high * scale)
      for (const [name, place] of Object.entries(at)) {
        const [x, up] = put(place)
        text(
          context,
          name.toUpperCase(),
          x,
          up + (place[1] > y ? -0.07 : 0.1) * scale,
          0.075 * scale,
          COLOR.iron,
        )
      }
      if (!isRead) return
      for (const [name, force] of Object.entries(members)) {
        const [a, b] = [put(at[name[0]!]!), put(at[name[1]!]!)]
        const [x, up] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]
        const isLevel = Math.abs(a[1] - b[1]) < 1
        // Outside the truss, where no other rod runs
        const dx = isLevel ? 0 : x < -1 ? -0.16 : 0.16
        const dy = !isLevel ? -0.02 : up > put([0, y + 0.05])[1] ? 0.11 : -0.06
        text(
          context,
          `${Math.abs(force).toFixed(1)}${Math.abs(force) < 0.05 ? '' : force > 0 ? ' pull' : ' push'}`,
          x + dx * scale,
          up + dy * scale,
          0.045 * scale,
          Math.abs(force) < 0.05 ? COLOR.iron : force > 0 ? COLOR.denim : 0xa8412b,
        )
      }
    })
    const parts = remade(object)
    return () => {
      const { at, members, joint, isRead, load } = plan()
      parts(JSON.stringify([at, joint, isRead, load]), (kit) => {
        for (const [name, force] of Object.entries(members)) {
          const [a, b] = [at[name[0]!]!, at[name[1]!]!]
          const [dx, dy] = [b[0] - a[0], b[1] - a[1]]
          const color =
            !isRead || Math.abs(force) < 0.05 ? COLOR.steel : force > 0 ? COLOR.denim : COLOR.coral
          kit.cylinder(
            0.013,
            Math.hypot(dx, dy),
            color,
            { at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], turn: [0, 0, Math.atan2(dy, dx) - PI / 2] },
            8,
          )
        }
        for (const [x, up] of Object.values(at))
          kit.cylinder(0.026, 0.05, COLOR.brass, { at: [x, up, z], turn: [PI / 2, 0, 0] })
        if (!load) return
        const [x, up] = at[joint]!
        const size = 0.05 + 0.07 * Math.cbrt(load / 500)
        const low = Math.max(0.77 + size, up - 0.28)
        kit
          .cylinder(0.004, up - low + 0.01, COLOR.rubber, { at: [x, (up + low) / 2, z + 0.06] }, 5)
          .cylinder(0.006, 0.06, COLOR.rubber, { at: [x, up, z + 0.04], turn: [PI / 2, 0, 0] }, 5)
          .cylinder(size * 0.6, size, COLOR.iron, { at: [x, low - size / 2, z + 0.06] })
      })
      board.write()
    }
  },
  'soil-box'(object, rig) {
    const { width, height, y } = SOIL_BOX
    const [soil, high] = [backfillOf(rig.values), wallHeight(rig.values)]
    const view = screen(object, [width, height], [0, y, 0.16], (context, scale) => {
      const [w, h] = [width * scale, height * scale]
      const meter = (height / 6.4) * scale
      const ground = h / 2 - 0.9 * meter
      const base = rig.number('base') * meter
      const [toe, foot, stem] = [WALL.toe * base, WALL.foot * meter, WALL.stem * meter]
      const front = -w * 0.32
      const top = ground - (high - WALL.foot) * meter
      context.fillStyle = '#dfe9ea'
      context.fillRect(-w / 2, -h / 2, w, h)
      // The ground below, and the soil behind the wall
      const color = soil.name === 'sand' ? '#d2b176' : '#a08a68'
      context.fillStyle = '#8b7a5f'
      context.fillRect(-w / 2, ground, w, h)
      const back = front + toe + stem
      context.fillStyle = color
      context.fillRect(back, top, w, ground - top + foot)
      const water = rig.number('water') * meter
      if (water) {
        context.fillStyle = 'rgba(58, 116, 158, 0.5)'
        context.fillRect(back, ground + foot - water, w, water)
      }
      const load = rig.number('top-load')
      for (let i = 0; load && i < 6; i++) {
        const x = back + ((i + 0.6) * (w / 2 - back)) / 6
        arrow(context, [x, top - (0.12 + load / 250) * scale], [x, top - 4], COLOR.coral, 4)
      }
      const [stands, tips] = [rig.read('stands'), rig.read('moves') !== 'slides']
      context.save()
      context.translate(front - (stands || tips ? 0 : 0.3 * meter), ground + foot)
      if (!stands) context.rotate(tips ? -0.16 : -0.03)
      context.fillStyle = '#9a9a94'
      context.fillRect(0, -foot, base, foot)
      context.fillRect(toe, -high * meter, stem, high * meter)
      // The drain
      context.fillStyle = rig.read('drains') ? '#3a749e' : '#4a3a2a'
      context.fillRect(toe - 2, -foot - 0.3 * meter, stem + 4, 0.12 * meter)
      context.restore()
    })
    const write = panel(object, SOIL_BOX.screen, () => [
      `push ${show(rig, 'push', 'kN')}, below the front edge ${show(rig, 'bearing', 'kPa')} of ${soil.allowed}`,
      `safety: tipping ${show(rig, 'overturning', '')}, sliding ${show(rig, 'sliding', '')}`,
    ])
    return () => {
      view.write()
      write()
    }
  },

  // --- Water and air ---
  'flow-bench'(object, rig) {
    const write = panel(object, { at: [0, 1.95, -0.24], size: [2, 0.5] }, () => [
      `${rig.read('pump')} pump, ${rig.read('speed')} rpm, pipe ${String(rig.read('pipe')).replace('-', ' ')}`,
      `flow ${show(rig, 'flow', 'L/s')}, head ${show(rig, 'head', 'm')}, power ${show(rig, 'power', 'W')}`,
      `venturi ${show(rig, 'venturi', 'kPa')}, 50 L in ${show(rig, 'fill-time', 's')}`,
    ])
    const handle = remade(object)
    const water = new Kit().box([0.34, 0.4, 0.34], 0x7fb4c0, { at: [0, 0.2, 0] }).build()
    water.position.set(1.24, 0.82, 0.05)
    water.userData.resizes = true
    object.add(water)
    let level = 0.4
    return {
      draw() {
        const open = rig.number('valve') / 100
        handle(`${open}`, (kit) =>
          kit
            .cylinder(0.012, 0.1, COLOR.iron, { at: [-0.7, 1.38, 0.02] })
            .box([0.2, 0.022, 0.03], SAFETY.stop, {
              at: [-0.7, 1.43, 0.02],
              turn: [0, ((1 - open) * PI) / 2, 0],
            }),
        )
        write()
      },
      move(delta, reducedMotion) {
        const flows = isOn(rig) && rig.read('fill-time') !== 'none'
        if (flows && !reducedMotion) level = (level + delta / Math.max(4, rig.number('fill-time') / 4)) % 1
        else level = 0.4
        water.scale.y = Math.max(0.02, level)
      },
    }
  },
  'dye-tube'(object, rig) {
    const { long, wide, y } = DYE
    const dye = screen(object, [long - 0.1, wide], [0, y, wide / 2 + 0.012], (context, scale) =>
      drawDye(context, [(long - 0.1) * scale, wide * scale], String(rig.read('pattern'))),
    )
    const write = panel(object, { at: [0, 1.72, -0.2], size: [1.1, 0.3] }, () => [
      `${rig.read('speed')} cm/s, water at ${rig.read('temperature')} °C`,
      { smooth: 'smooth flow', changing: 'it changes', rough: 'rough flow' }[
        String(rig.read('pattern')) as ReturnType<typeof patternAt>
      ],
    ])
    return () => {
      dye.write()
      write()
    }
  },
  'wind-tunnel'(object, rig) {
    const { width, height, y } = TUNNEL
    const inside = () => {
      const model = rig.world.things.find(({ id }) => {
        const place = rig.world.placeOf(id)
        return place.at === 'on' && place.id === rig.id
      })
      const angle = model && rig.world.value(model.id, 'angle')
      return {
        hasModel: model !== undefined,
        wing: angle === undefined ? undefined : Number(angle),
        isBlunt:
          model !== undefined && angle === undefined && rig.world.value(model.id, 'shape') !== 'teardrop',
      }
    }
    const smoke = screen(object, [width, height], [0, y, -0.28], (context, scale) => {
      const { hasModel, wing, isBlunt } = inside()
      const size: Size = [width * scale, height * scale]
      const isBlowing = rig.number('speed') > 0
      if (hasModel)
        return drawSmoke(context, size, { isBlowing, wing, isBlunt, middle: TUNNEL.model * scale })
      context.fillStyle = '#26333b'
      context.fillRect(-size[0] / 2, -size[1] / 2, ...size)
      for (let i = 0; isBlowing && i < 13; i++) {
        const level = ((i - 6) / 13.5) * size[1]
        line(
          context,
          [
            [-size[0] / 2, level],
            [size[0] / 2, level],
          ],
          'rgba(235, 243, 247, 0.75)',
          3,
        )
      }
    })
    const write = panel(object, TUNNEL.screen, () => [
      `air ${rig.read('speed')} m/s, pressure ${show(rig, 'pressure', 'Pa')}`,
      `lift ${show(rig, 'lift', 'N')}, drag ${show(rig, 'drag', 'N')}`,
    ])
    return () => {
      smoke.write()
      write()
    }
  },
  'wing-section'(object, rig) {
    // The learner sees it from the side, with its front to the left, where the air comes from.
    const wing = new Group().add(...object.children)
    object.add(wing)
    return {
      move() {
        const isIn = rigUnder(rig, 'wind-tunnel') !== undefined
        wing.rotation.z = isIn ? (-rig.number('angle') * PI) / 180 : 0
      },
    }
  },
  'test-body'(object, rig) {
    const [base, part] = [object.children[0], remade(object)]
    return {
      move() {
        const isIn = rigUnder(rig, 'wind-tunnel') !== undefined
        if (base) base.visible = !isIn
        const shape = String(rig.read('shape'))
        const r = 0.05 * TUNNEL.scale
        const at: Vec3 = [0, isIn ? 0 : r + 0.012, 0]
        part(`${shape}${isIn}`, (kit) => {
          if (shape === 'ball') kit.ball(r, COLOR.brass, { at }, 3)
          if (shape === 'disc') kit.cylinder(r, 0.012, COLOR.brass, { at, turn: [0, 0, PI / 2] }, 24)
          if (shape === 'cube') kit.box([2 * r, 2 * r, 2 * r], COLOR.brass, { at })
          if (shape === 'teardrop')
            kit.spin(
              [
                [0, -0.24],
                [r * 0.6, -0.19],
                [r, -0.09],
                [r * 0.85, 0.04],
                [r * 0.45, 0.2],
                [0, 0.36],
              ],
              COLOR.brass,
              { at, turn: [0, 0, -PI / 2] },
              20,
            )
        })
      },
    }
  },

  // --- Machines ---
  'rotor-rig'(object, rig) {
    const wheel = new Group()
    wheel.position.y = ROTOR.y
    const disc = new Kit().cylinder(0.29, 0.1, COLOR.steel, { turn: [0, 0, PI / 2], finish: 'metal' }, 24)
    for (let i = 0; i < 24; i++) {
      const a = (i * PI) / 12
      disc.cylinder(
        0.012,
        0.106,
        COLOR.iron,
        { at: [0, 0.21 * Math.cos(a), 0.21 * Math.sin(a)], turn: [0, 0, PI / 2] },
        6,
      )
    }
    // Zero degrees
    disc.box([0.106, 0.05, 0.014], COLOR.paper, { at: [0, 0.26, 0] })
    wheel.add(disc.build())
    object.add(wheel)
    const weight = remade(wheel)
    const write = panel(object, ROTOR.screen, () =>
      isOn(rig)
        ? [
            `${rig.read('speed')} rpm, vibration ${show(rig, 'vibration', 'mm/s')}`,
            `high spot ${show(rig, 'high-spot', '°')}`,
          ]
        : ['stopped', `weight ${rig.read('mass')} g at ${rig.read('angle')}°`],
    )
    let turned = 0
    return {
      draw() {
        const [mass, a] = [rig.number('mass'), (rig.number('angle') * PI) / 180]
        weight(`${mass} ${a}`, (kit) => {
          if (mass)
            kit.cylinder(0.02 + mass / 1500, 0.16, COLOR.coral, {
              at: [0, 0.21 * Math.cos(a), 0.21 * Math.sin(a)],
              turn: [0, 0, PI / 2],
            })
        })
        write()
      },
      move(delta, reducedMotion) {
        const spins = isOn(rig) && !reducedMotion
        // Much slower than it is, so nothing flickers
        turned = spins ? turned + delta * 3 : 0
        wheel.rotation.x = turned
        const shakes = spins ? Math.min(0.008, (Number(rig.read('vibration')) || 0) / 3000) : 0
        wheel.position.y = ROTOR.y + shakes * Math.sin(turned)
      },
    }
  },
  'heat-exchanger'(object, rig) {
    const { y, long } = EXCHANGER
    const [bundle, arrows] = [remade(object), remade(object)]
    const isAgainst = () => rig.read('direction') === 'against-the-hot-water'
    const write = panel(object, EXCHANGER.screen, () => [
      `hot: ${rig.read('hot-flow')} kg/s, leaves at ${show(rig, 'hot-out', '°C')}`,
      `cold: ${rig.read('cold-flow')} kg/s, leaves at ${show(rig, 'cold-out', '°C')}`,
      `${show(rig, 'area', 'm²')} pass on ${show(rig, 'heat', 'kW')}, cold runs ${isAgainst() ? 'against' : 'along'}`,
    ])
    return () => {
      const [tubes, length] = [rig.number('tubes'), rig.number('length')]
      // Hot water runs to the right.
      arrows(`${isAgainst()}`, (kit) => {
        for (const [up, way, color] of [
          [0.05, 1, COLOR.coral],
          [-0.05, isAgainst() ? -1 : 1, COLOR.denim],
        ] as const)
          kit
            .box([0.3, 0.018, 0.018], color, { at: [0, y + up, 0.22] })
            .cone(0.03, 0.08, color, { at: [way * 0.18, y + up, 0.22], turn: [0, 0, (-way * PI) / 2] })
      })
      bundle(`${tubes} ${length}`, (kit) => {
        const count = Math.round(tubes / 3)
        const size = long * (0.35 + 0.6 * (length / 3))
        for (let i = 0; i < count; i++) {
          const [far, a] = [0.15 * Math.sqrt((i + 0.5) / count), i * 2.4]
          kit.cylinder(
            0.011,
            size,
            COLOR.copper,
            { at: [0, y + far * Math.sin(a), far * Math.cos(a)], turn: [0, 0, PI / 2] },
            6,
          )
        }
        for (const s of [-1, 1])
          kit.cylinder(0.18, 0.015, COLOR.steel, { at: [(s * size) / 2, y, 0], turn: [0, 0, PI / 2] })
      })
      write()
    }
  },
  'motor-brake'(object, rig) {
    const shaft = new Group()
    shaft.position.set(0.12, 0.84, 0.02)
    shaft.add(
      new Kit()
        .cylinder(0.075, 0.09, COLOR.brass, { turn: [0, 0, PI / 2] })
        .box([0.094, 0.03, 0.03], COLOR.rubber, { at: [0, 0.06, 0] })
        .build(),
    )
    object.add(shaft)
    const size: Size = [1.5, 0.62]
    const board = screen(object, size, [0, 1.5, -0.2], (context, scale) => {
      const [w, h] = [size[0] * scale, size[1] * scale]
      context.save()
      context.translate(-w * 0.25, 0)
      readout(
        context,
        scale,
        [size[0] / 2, size[1]],
        isOn(rig)
          ? rig.read('stalled')
            ? ['overload', 'switch open']
            : [
                show(rig, 'speed', 'rpm'),
                show(rig, 'current', 'A'),
                show(rig, 'power-in', 'W'),
                `power factor ${show(rig, 'power-factor', '')}`,
              ]
          : ['motor off'],
      )
      context.restore()
      context.save()
      context.translate(w * 0.25, 0)
      const factor = rig.read('power-factor')
      const wave = (tall: number, late: number) =>
        Array.from({ length: 121 }, (_, i) => [i / 60, tall * Math.sin((i / 60) * 2 * PI - late)] as const)
      graph(context, scale, [size[0] / 2, size[1]], {
        x: [0, 2],
        y: [-1.1, 1.1],
        across: 'two turns of the voltage',
        up: 'voltage gold, current blue',
        lines:
          typeof factor === 'number'
            ? [
                { points: wave(rig.number('frequency') / 60, 0), color: COLOR.brass },
                {
                  points: wave(Math.min(1, rig.number('current') / 18), Math.acos(factor)),
                  color: 0x8fc3e8,
                },
              ]
            : [],
        marks: [{ y: 0, color: COLOR.iron }],
      })
      context.restore()
      line(
        context,
        [
          [0, -h * 0.4],
          [0, h * 0.4],
        ],
        COLOR.iron,
        2,
      )
    })
    return {
      draw: () => board.write(),
      move(delta, reducedMotion) {
        const speed = rig.read('speed')
        // Much slower than it is, so nothing flickers
        if (typeof speed === 'number' && !reducedMotion) shaft.rotation.x += (delta * speed) / 500
      },
    }
  },
  transformer(object, rig) {
    const winding = remade(object)
    const write = panel(object, { at: [0, 1.72, -0.2], size: [0.95, 0.3] }, () => [
      `${rig.read('voltage')} V in, ${show(rig, 'output-voltage', 'V')} out`,
      `${show(rig, 'input-current', 'A')} in, ${show(rig, 'output-current', 'A')} out`,
    ])
    return () => {
      const turns = rig.number('turns')
      winding(`${turns}`, (kit) => {
        for (let i = 0; i < turns / 50; i++)
          kit.ring(0.09, 0.011, COLOR.coral, { at: [0.22, 0.9 + i * 0.022, 0], turn: [PI / 2, 0, 0] })
      })
      write()
    }
  },

  // --- Control ---
  'tank-rig'(object, rig) {
    const { x, radius, height } = TANK
    const { at, size } = TANK.screen
    const water = new Kit().cylinder(radius, height, 0x7fb4c0, { at: [0, height / 2, 0] }).build()
    water.position.set(x, 0.5, 0)
    water.userData.resizes = true
    object.add(water)
    let trial: Trial | undefined
    let time = 0
    const curve = screen(object, size, at, (context, scale) => {
      const target = rig.number('setpoint')
      graph(context, scale, size, {
        x: [0, TRIAL.seconds],
        y: [0, 100],
        across: `${TRIAL.seconds} s, a second tap opens at ${TRIAL.tap} s`,
        up: 'level blue, target gold, pump gray',
        marks: [{ y: target, color: SAFETY.caution }],
        lines: trial
          ? [
              { points: trial.pumps.map((pump, i) => [i, pump] as const), color: COLOR.steel, width: 2 },
              { points: trial.levels.map((level, i) => [i, level] as const), color: 0x8fc3e8 },
            ]
          : [],
      })
      if (!trial) blob(context, [0, 0, 0, 0], COLOR.iron)
    })
    return {
      draw() {
        trial = isOn(rig) ? trialOf(rig.world, rig.id) : undefined
        time = 0
        curve.write()
      },
      move(delta, reducedMotion) {
        // The tank plays the trial in ten seconds and stays at its end.
        time = reducedMotion ? TRIAL.seconds : Math.min(TRIAL.seconds, time + delta * 40)
        const level = trial ? trial.levels[Math.floor(time)]! : 20
        water.scale.y = Math.max(0.005, level / 100)
      },
    }
  },
  'program-line'(object, rig) {
    const card = screen(
      object,
      [0.54, 0.105],
      [0, 0.0095, 0],
      (context, scale) => {
        const [, first, second] = /^(.*), (.*)$/.exec(lineWords(rig.world, rig.id))!
        ;[first!, second!].forEach((words, i) =>
          text(context, words, 0, (i - 0.5) * 0.046 * scale, 0.036 * scale, COLOR.iron),
        )
      },
      false,
      0,
    )
    return () => card.write()
  },

  // --- Electronics ---
  'ac-bench'(object, rig) {
    const { at, size } = AC.screen
    const curve = screen(object, size, at, (context, scale) => {
      const loop = loopOf(rig.world, rig.id)
      const { current, phase } = alternate(loop)
      const line = (height: number, lag: number) =>
        Array.from({ length: 160 }, (_, i) => {
          const turn = i / 80
          return [turn, height * Math.sin(2 * PI * turn - lag)] as const
        })
      graph(context, scale, size, {
        x: [0, 2],
        y: [-1.15, 1.15],
        across: loop.volts ? `two turns, ${Number((2000 / loop.hertz).toPrecision(3))} ms` : 'no voltage',
        up: loop.volts
          ? `${show(rig, 'current', 'mA')}, ${Math.abs(rig.number('phase'))}° ${phase < 0 ? 'ahead' : 'behind'}`
          : 'voltage yellow, current blue',
        lines: loop.volts
          ? [
              { points: line(1, 0), color: SAFETY.caution },
              // Its height shows how close it is to the most this resistor lets through.
              {
                points: line(
                  Math.max(
                    0.12,
                    (current * (loop.resistor + (loop.coil ? loop.wire : 0))) / 1000 / loop.volts,
                  ),
                  (phase * PI) / 180,
                ),
                color: 0x8fc3e8,
              },
            ]
          : [],
        marks: [{ y: 0, color: COLOR.steel }],
      })
    })
    const parts = remade(object)
    return () => {
      const [coil, capacitor] = [rig.number('coil'), rig.number('capacitor')]
      parts(`${coil > 0} ${capacitor > 0}`, (kit) => {
        if (coil)
          kit
            .cylinder(0.05, 0.2, COLOR.copper, { at: [0.02, 0.98, 0.1], turn: [0, 0, PI / 2] })
            .cylinder(0.03, 0.26, COLOR.iron, { at: [0.02, 0.98, 0.1], turn: [0, 0, PI / 2] })
        else kit.box([0.3, 0.012, 0.012], COLOR.copper, { at: [0.02, 0.94, 0.1] })
        if (capacitor)
          kit
            .cylinder(0.045, 0.14, COLOR.denim, { at: [0.36, 1, 0.1] })
            .box([0.012, 0.14, 0.012], COLOR.paper, {
              at: [0.36, 1, 0.145],
            })
        else kit.box([0.2, 0.012, 0.012], COLOR.copper, { at: [0.36, 0.94, 0.1] })
      })
      curve.write()
    }
  },
  'amplifier-board'(object, rig) {
    const { at, size } = AMP.screen
    const curve = screen(object, size, at, (context, scale) => {
      const stage = stageOf(rig.world, rig.id)
      const signal = rig.number('signal')
      const line = (height: (turn: number) => number) =>
        Array.from({ length: 161 }, (_, i) => [i / 80, height(i / 80)] as const)
      graph(context, scale, size, {
        x: [0, 2],
        y: [-SUPPLY - 1, SUPPLY + 1],
        across: `signal blue, ${signal} mV, drawn 10 times higher`,
        up: `output yellow, ${show(rig, 'output', 'V')} in all`,
        lines: stage
          ? [
              // The signal is drawn 10 times higher, and the screen says so. Without that it would be a flat line.
              {
                points: line((turn) => Math.min(12, signal / 100) * Math.sin(2 * PI * turn)),
                color: 0x8fc3e8,
                width: 2,
              },
              { points: line((turn) => outputAt(stage, signal, turn)), color: SAFETY.caution },
            ]
          : [],
        marks: [{ y: 0, color: COLOR.steel }],
      })
    })
    return () => curve.write()
  },
  'logic-board'(object, rig) {
    const [wide, high] = LOGIC_BOARD.size
    const inputs = inputsOf(rig.values)
    const picture = screen(object, LOGIC_BOARD.size, [0, LOGIC_BOARD.y, 0.012], (context, scale) => {
      const { world, id } = rig
      const [chips, switches] = [chipsOn(world, id), switchesOn(world, id)]
      const outputs = outputsOn(world, id)
      context.fillStyle = '#23483d'
      context.fillRect((-wide / 2) * scale, (-high / 2) * scale, wide * scale, high * scale)
      const switchAt = (i: number): Size => [-0.7, 0.3 - i * 0.2]
      const lampAt = (i: number): Size => [0.72, i ? -0.18 : 0.2]
      const put = ([x, y]: Size): Size => [x * scale, -y * scale]
      const from = (source: number): Size => {
        const [x, y] = source <= 4 ? switchAt(source - 1) : LOGIC_BOARD.places[source - 5]!
        return [x + (source <= 4 ? 0.03 : CHIP[0] / 2), y]
      }
      const isHigh = (source: number) => (source <= 4 ? switches[source - 1] : outputs[source - 5]) === true
      const wire = (source: number, to: Size) => {
        if (!source || (source <= 4 && source > inputs)) return
        const [[x1, y1], [x2, y2]] = [put(from(source)), put(to)]
        const bow = Math.max(0.08 * scale, Math.abs(x2 - x1) * 0.4)
        context.strokeStyle = isHigh(source) ? '#ffd34d' : '#8fb0a4'
        context.lineWidth = isHigh(source) ? 5 : 3
        context.lineJoin = 'round'
        context.beginPath()
        context.moveTo(x1, y1)
        const far = (x2 - x1) / scale
        if (far > 0 && far < 0.25) context.bezierCurveTo(x1 + bow, y1, x2 - bow, y2, x2, y2)
        else {
          // A longer way runs between the two rows of chips, with a lane for each source.
          const [lane, side] = [(0.045 - source * 0.007) * -scale, (0.018 + source * 0.003) * scale]
          for (const [x, y] of [
            [x1 + side, y1],
            [x1 + side, lane],
            [x2 - side, lane],
            [x2 - side, y2],
            [x2, y2],
          ] as const)
            context.lineTo(x, y)
        }
        context.stroke()
      }
      LOGIC_BOARD.places.forEach((place, i) => {
        const [x, y] = put(place)
        context.fillStyle = '#1a352d'
        context.fillRect(x - 0.095 * scale, y - 0.065 * scale, 0.19 * scale, 0.13 * scale)
        text(context, `${i + 1}`, x, y - 0.09 * scale, 0.04 * scale, '#d5e6df')
      })
      chips.forEach((chip, i) =>
        chip?.inputs.forEach((source, n) => {
          const [x, y] = LOGIC_BOARD.places[i]!
          const isAlone = chip.kind === 'chip-not' || chip.kind === 'chip-flip-flop'
          wire(source, [x - CHIP[0] / 2, isAlone ? y : y + (n ? -0.03 : 0.03)])
        }),
      )
      for (let i = 0; i < inputs; i++) {
        const [x, y] = put(switchAt(i))
        blob(context, [x, y, 0.035 * scale, 0.035 * scale], switches[i] ? '#ffd34d' : '#8fb0a4')
        text(
          context,
          `${letterOf(i)} ${switches[i] ? 1 : 0}`,
          x,
          y - 0.065 * scale,
          0.045 * scale,
          '#f3f7f5',
        )
      }
      for (const [i, lamp] of ['x', 'y'].entries()) {
        const place = rig.number(lamp)
        const [x, y] = lampAt(i)
        if (place && chips[place - 1]) wire(4 + place, [x - 0.04, y])
        const [px, py] = put([x, y])
        blob(
          context,
          [px, py, 0.045 * scale, 0.045 * scale],
          rig.read(`${lamp}-lit`) === true ? '#ffe680' : '#40584f',
        )
        text(context, lamp.toUpperCase(), px, py - 0.08 * scale, 0.05 * scale, '#f3f7f5')
      }
      text(context, `clock pulses ${rig.number('pulses')}`, 0, 0.41 * scale, 0.045 * scale, '#d5e6df')
    })
    return () => picture.write()
  },
  ...Object.fromEntries(
    Object.keys(KINDS).map((kind): [string, Bring] => [
      kind,
      (object) => {
        const words = kind === 'chip-flip-flop' ? 'FLIP-FLOP' : kind.replace('chip-', '').toUpperCase()
        screen(
          object,
          [0.15, 0.07],
          [0, 0.0265, 0],
          (context, scale) => {
            context.fillStyle = '#25282c'
            context.fillRect(-0.075 * scale, -0.035 * scale, 0.15 * scale, 0.07 * scale)
            text(context, words, 0, 0, (words.length > 4 ? 0.024 : 0.038) * scale, '#f3f7f5')
          },
          false,
          0,
        )
        return {}
      },
    ]),
  ),
  'rule-card'(object, rig) {
    const size: Size = [0.38, 0.12]
    const card = screen(
      object,
      size,
      [0, 0.0095, 0],
      (context, scale) => {
        const rows = [`level ${rig.read('when')} ${rig.read('level')} cm`, `pump ${rig.read('pump')} %`]
        rows.forEach((words, i) =>
          text(context, words, 0, (i - 0.5) * 0.052 * scale, 0.042 * scale, COLOR.iron),
        )
      },
      false,
      0,
    )
    return () => card.write()
  },
}
