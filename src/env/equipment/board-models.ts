import { Group, Object3D, type Vector3 } from 'three'
import type { World } from '../interaction/world'
import { arrow, blob, line, text } from '../lab/drawing'
import { isArranged } from './arranging'
import { COLOR, Kit } from '../look'
import { DEVICES, LINKS, NETWORK, type DeviceId } from './network'
import { isMath } from './math-table'
import { isMuseumPiece } from './museum-table'
import { isTown } from './town'
import { toyOf } from './toys'
import { hex, plate } from './plate'
import { isQuantum } from './quantum'
import { isSimulation } from './simulation-names'
import { CASE_SCENES, MAP_SCENES, MORE_SCENES, SCENES, STORY_SCENES } from './scenes'
import { isProp, isPropOf } from './props'
import { boardOf, layout, MOST_BLOCKS, PROGRAM, run, squaresOf, blocksOn, type BlockKind } from './program'

// How the program board, its blocks and the network board look.

export interface Frame {
  delta: number
  reducedMotion: boolean
}
export interface BoardModel {
  object: Group
  slots?: Object3D[]
  /** The settings that bring a piece to where it was let go, in order. The point is measured from the board. */
  settle?(piece: string, at: Vector3): [property: string, value: number][]
  /** How much larger than this board the things to read are. In a row they get their usual size back. */
  fit?(larger: number): void
  /** Call it for each frame. */
  update(frame: Frame): void
}

// --- Blocks ---

const TILE = { width: 0.2, depth: 0.045 }
const LOOKS: Record<
  BlockKind,
  { color: number; words: string; amount?: boolean; icon?: 'up' | 'left' | 'right' }
> = {
  'block-forward': { color: COLOR.denim, words: 'forward', icon: 'up' },
  'block-left': { color: COLOR.denim, words: 'turn left', icon: 'left' },
  'block-right': { color: COLOR.denim, words: 'turn right', icon: 'right' },
  'block-pick-up': { color: COLOR.denim, words: 'pick up' },
  'block-repeat': { color: COLOR.plum, words: 'repeat ×', amount: true },
  'block-repeat-until-goal': { color: COLOR.plum, words: 'repeat until goal' },
  'block-repeat-number': { color: COLOR.plum, words: 'repeat × number' },
  'block-if-wall': { color: COLOR.spruce, words: 'if wall ahead' },
  'block-if-gem': { color: COLOR.spruce, words: 'if gem here' },
  'block-else': { color: COLOR.spruce, words: 'or else' },
  'block-end': { color: COLOR.slate, words: 'end' },
  'block-set-number': { color: COLOR.walnut, words: 'number =', amount: true },
  'block-add-number': { color: COLOR.walnut, words: 'number +', amount: true },
}
const isBlock = (equipment: string): equipment is BlockKind => Object.hasOwn(LOOKS, equipment)

function buildBlock(world: World, id: string, kind: BlockKind): BoardModel {
  const { color, words, amount, icon } = LOOKS[kind]
  const [wide, deep] = [TILE.width, TILE.depth]
  // One flat plate each, as a program can have many.
  const face = plate(wide, deep, 320, (context, scale) => {
    const [w, h] = [wide * scale, deep * scale]
    context.fillStyle = hex(color)
    context.fillRect(-w / 2, -h / 2, w, h)
    context.strokeStyle = 'rgba(255, 255, 255, 0.55)'
    context.lineWidth = h * 0.06
    context.strokeRect(-w / 2 + h * 0.05, -h / 2 + h * 0.05, w - h * 0.1, h - h * 0.1)
    const middle = icon ? h * 0.35 : 0
    const label = amount ? `${words} ${Number(world.value(id, 'amount') ?? 0)}` : words
    text(context, label, middle, h * 0.03, h * 0.46, '#ffffff')
    if (!icon) return
    const x = -w / 2 + h * 0.62
    if (icon === 'up') arrow(context, [x, h * 0.28], [x, -h * 0.28], '#ffffff', h * 0.09)
    else {
      const side = icon === 'left' ? -1 : 1
      line(
        context,
        [
          [x - side * h * 0.18, h * 0.28],
          [x - side * h * 0.18, -h * 0.1],
        ],
        '#ffffff',
        h * 0.09,
      )
      arrow(context, [x - side * h * 0.18, -h * 0.1], [x + side * h * 0.28, -h * 0.1], '#ffffff', h * 0.09)
    }
  })
  face.position.y = 0.0045
  // The highlight follows the edges of a solid thing, which a flat plate has not.
  const body = new Kit().box([wide, 0.004, deep], color, { at: [0, 0.002, 0] }).build()
  let seen: unknown
  return {
    object: new Group().add(body, face),
    update() {
      const now = world.value(id, 'amount')
      if (now === seen) return
      seen = now
      face.write()
    },
  }
}

// --- The program board ---

const BOARD = { width: 0.96, depth: 0.46 }
const GRID = { size: 0.385, x: -0.245 }
const ROWS = MOST_BLOCKS / 2
const ROW = 0.05
const columnX = (index: number) => 0.09 + Math.floor(index / ROWS) * 0.242 + 0.018
const rowY = (index: number) => ((index % ROWS) - (ROWS - 1) / 2) * ROW
/** Seconds for each square or turn. */
const PACE = 0.3
/** Seconds for a whole program. */
const LONGEST = 25

function robot(): Group {
  const kit = new Kit()
    .box([0.62, 0.34, 0.62], COLOR.coral, { at: [0, 0.27, 0] })
    .box([0.4, 0.26, 0.36], COLOR.cream, { at: [0, 0.56, -0.02] })
    .cylinder(0.03, 0.2, COLOR.iron, { at: [0, 0.78, 0.05] }, 6)
    .ball(0.07, COLOR.brass, { at: [0, 0.9, 0.05] })
  for (const s of [-1, 1])
    kit
      .cylinder(0.16, 0.1, COLOR.iron, { at: [s * 0.34, 0.16, 0], turn: [0, 0, Math.PI / 2] })
      .ball(0.06, COLOR.iron, { at: [s * 0.1, 0.6, -0.2] })
  // A nose that points ahead, so its way can be seen from above.
  return kit.cone(0.12, 0.24, COLOR.brass, { at: [0, 0.3, -0.4], turn: [-Math.PI / 2, 0, 0] }).build()
}

function buildProgram(world: World, id: string): BoardModel {
  const board = boardOf(world.thing(id).values)
  const { columns, rows, walls, gems, goal } = board
  const cell = GRID.size / Math.max(columns, rows)
  const at = ([column, row]: readonly [number, number]) =>
    [GRID.x + (column - (columns + 1) / 2) * cell, ((rows + 1) / 2 - row) * cell - 0.007] as const
  let now = run(board, [])
  let shown = 0
  let count = 0

  const face = plate(BOARD.width - 0.02, BOARD.depth - 0.02, 1024, (context, scale) => {
    const px = ([x, y]: readonly [number, number]): [number, number] => [x * scale, y * scale]
    const c = cell * scale
    const each = <T>(items: readonly T[], draw: (item: T) => void) => items.forEach(draw)
    for (let column = 1; column <= columns; column++)
      for (let row = 1; row <= rows; row++) {
        const [x, y] = px(at([column, row]))
        context.fillStyle = (column + row) % 2 ? '#dfe8e4' : '#f3f6f1'
        context.fillRect(x - c / 2, y - c / 2, c, c)
      }
    each(walls, (wall) => {
      const [x, y] = px(at(wall))
      context.fillStyle = hex(COLOR.brick)
      context.fillRect(x - c * 0.48, y - c * 0.48, c * 0.96, c * 0.96)
      for (const row of [-0.16, 0.16])
        line(
          context,
          [
            [x - c * 0.46, y + row * c],
            [x + c * 0.46, y + row * c],
          ],
          '#e6cfc4',
          c * 0.04,
        )
    })
    if (goal) {
      const [x, y] = px(at(goal))
      blob(context, [x, y, c * 0.42, c * 0.42], COLOR.leaf)
      blob(context, [x, y, c * 0.27, c * 0.27], COLOR.paper)
      blob(context, [x, y, c * 0.13, c * 0.13], COLOR.leaf)
    }
    // The way it went so far, beside the middle so that a way back can be seen too.
    const way = squaresOf({ ...now, trace: now.trace.slice(0, shown + 1) }).map((square) => px(at(square)))
    if (way.length > 1) {
      context.globalAlpha = 0.75
      line(context, way, COLOR.coral, c * 0.1)
      context.globalAlpha = 1
    }
    const taken = now.trace[shown]!.gems
    each(gems, (gem) => {
      if (now.taken.slice(0, taken).some(([a, b]) => a === gem[0] && b === gem[1])) return
      const [x, y] = px(at(gem))
      context.fillStyle = hex(COLOR.plum)
      context.beginPath()
      for (const [dx, dy] of [
        [0, -0.26],
        [0.22, 0],
        [0, 0.26],
        [-0.22, 0],
      ])
        context.lineTo(x + dx! * c, y + dy! * c)
      context.fill()
    })
    for (let column = 1; column <= columns; column++) {
      const [x, y] = px(at([column, 1]))
      text(
        context,
        String.fromCharCode(64 + column),
        x,
        y + c / 2 + 0.013 * scale,
        0.02 * scale,
        COLOR.iron,
      )
    }
    for (let row = 1; row <= rows; row++) {
      const [x, y] = px(at([1, row]))
      text(context, String(row), x - c / 2 - 0.013 * scale, y, 0.02 * scale, COLOR.iron)
    }
    for (let i = 0; i < MOST_BLOCKS; i++) {
      const [x, y] = px([columnX(i), rowY(i)])
      context.fillStyle = '#e4ddcf'
      context.fillRect(
        x - (TILE.width / 2) * scale,
        y - (TILE.depth / 2) * scale,
        TILE.width * scale,
        TILE.depth * scale,
      )
      text(
        context,
        String(i + 1),
        x - (TILE.width / 2 + 0.013) * scale,
        y,
        0.016 * scale,
        i < count ? COLOR.iron : '#a59c8c',
      )
    }
  })
  face.position.y = 0.0125
  const body = robot()
  body.scale.setScalar(cell * 0.85)
  body.traverse((part) => (part.userData.resizes = true))
  const slots = Array.from({ length: MOST_BLOCKS }, () => new Object3D())
  const object = new Group().add(
    new Kit().box([BOARD.width, 0.012, BOARD.depth], COLOR.walnut, { at: [0, 0.006, 0] }).build(),
    face,
    body,
    ...slots,
  )
  let seen: string | undefined
  let time = 0
  let pace = PACE
  const stand = () => {
    const from = now.trace[shown]!
    const next = now.trace[Math.min(shown + 1, now.trace.length - 1)]!
    const part = Math.min(1, time / pace)
    const [a, b] = [at(from.square), at(next.square)]
    body.position.set(a[0] + (b[0] - a[0]) * part, 0.013, a[1] + (b[1] - a[1]) * part)
    // The short way around
    const turn = ((next.way - from.way + 5) % 4) - 1
    body.rotation.y = -(from.way + turn * part) * (Math.PI / 2)
  }
  return {
    object,
    slots,
    update({ delta, reducedMotion }) {
      const order = world.things
        .filter((thing) => {
          const place = world.placeOf(thing.id)
          return place.at === 'on' && place.id === id
        })
        .map((thing) => thing.id)
        .sort((a, b) => Number(world.value(a, 'position')) - Number(world.value(b, 'position')))
      const blocks = blocksOn(world, order)
      const running = world.value(id, 'on') === true
      const state = JSON.stringify([running, order, blocks])
      if (state !== seen) {
        seen = state
        count = order.length
        now = run(board, running ? blocks : [])
        time = 0
        // A long way goes faster, so nobody waits for minutes.
        pace = Math.min(PACE, LONGEST / now.trace.length)
        shown = reducedMotion ? now.trace.length - 1 : 0
        const { depth } = layout(blocks)
        for (const [i, block] of order.entries()) {
          const place = world.placeOf(block)
          if (place.at !== 'on') continue
          slots[place.slot]!.position.set(columnX(i) + Math.min(3, depth[i]!) * 0.008, 0.0132, rowY(i))
        }
        stand()
        face.write()
      } else if (shown < now.trace.length - 1) {
        time += delta
        if (reducedMotion) shown = now.trace.length - 1
        else if (time >= pace) {
          // Several at once when frames are slow
          shown = Math.min(now.trace.length - 1, shown + Math.floor(time / pace))
          time = 0
        }
        stand()
        if (time === 0 || reducedMotion) face.write()
      }
    },
  }
}

// --- The network board ---

const NET = { width: 0.92, depth: 0.52 }

function buildNetwork(world: World, id: string): BoardModel {
  const { values, controls = [] } = world.thing(id)
  const read = (property: string) => world.value(id, property)
  const face = plate(NET.width, NET.depth, 1200, (context, scale) => {
    const spot = (device: DeviceId): [number, number] => {
      const [x, y] = DEVICES[device].at
      return [x * NET.width * scale, -y * NET.depth * scale * 1.1 - 0.01 * scale]
    }
    const path =
      String(read('path') ?? 'none') === 'none' ? [] : (String(read('path')).split('-') as DeviceId[])
    const here = String(read('at') ?? 'phone') as DeviceId
    const now = path.indexOf(here)
    for (const { ends, time, cable } of LINKS) {
      const [[ax, ay], [bx, by]] = [spot(ends[0]), spot(ends[1])]
      const cut = cable !== undefined && read(cable) === 'cut'
      const leg = path.findIndex(
        (device, i) => ends.includes(device) && ends.includes(path[i + 1] as never),
      )
      const passed = leg >= 0 && leg < now
      const [mx, my] = [(ax + bx) / 2, (ay + by) / 2]
      const part = (from: number, to: number) =>
        line(
          context,
          [
            [ax + (bx - ax) * from, ay + (by - ay) * from],
            [ax + (bx - ax) * to, ay + (by - ay) * to],
          ],
          passed ? COLOR.coral : cut ? '#b9b0a0' : COLOR.slate,
          (passed ? 0.007 : 0.004) * scale,
        )
      if (cut) {
        part(0, 0.36)
        part(0.64, 1)
      } else part(0, 1)
      blob(context, [mx, my, 0.021 * scale, 0.015 * scale], COLOR.paper)
      const milliseconds = Math.max(1, (cable && values?.[`time-${cable}`]) || time)
      text(
        context,
        cut ? 'cut' : String(milliseconds),
        mx,
        my,
        0.019 * scale,
        cut ? COLOR.brick : COLOR.iron,
      )
    }
    for (const [device, { name, kind }] of Object.entries(DEVICES)) {
      const [x, y] = spot(device as DeviceId)
      const s = scale
      context.fillStyle = hex(kind === 'router' ? COLOR.teal : kind === 'server' ? COLOR.denim : COLOR.iron)
      if (device === 'phone') context.fillRect(x - 0.012 * s, y - 0.022 * s, 0.024 * s, 0.044 * s)
      else if (device === 'laptop') {
        context.fillRect(x - 0.026 * s, y - 0.022 * s, 0.052 * s, 0.034 * s)
        context.fillRect(x - 0.034 * s, y + 0.014 * s, 0.068 * s, 0.008 * s)
      } else if (kind === 'server') context.fillRect(x - 0.02 * s, y - 0.03 * s, 0.04 * s, 0.06 * s)
      else {
        context.beginPath()
        context.arc(x, y, 0.026 * s, 0, 2 * Math.PI)
        context.fill()
      }
      if (kind === 'server')
        for (const row of [-0.016, 0, 0.016])
          line(
            context,
            [
              [x - 0.012 * s, y + row * s],
              [x + 0.012 * s, y + row * s],
            ],
            COLOR.paper,
            0.004 * s,
          )
      if (kind === 'router')
        for (const [dx, dy] of [
          [0.018, 0],
          [-0.018, 0],
          [0, 0.018],
          [0, -0.018],
        ])
          arrow(context, [x, y], [x + dx! * s, y + dy! * s], '#ffffff', 0.003 * s)
      // A pale edge keeps the name clear of the cables.
      context.font = `600 ${0.021 * s}px sans-serif`
      context.strokeStyle = hex(COLOR.paper)
      context.lineWidth = 0.009 * s
      context.strokeText(name, x, y + 0.046 * s)
      text(context, name, x, y + 0.046 * s, 0.021 * s, COLOR.iron)
    }
    // The message, beside the device it is on
    const [x, y] = spot(here)
    const [left, top, w, h] = [x - 0.024 * scale, y - 0.064 * scale, 0.048 * scale, 0.031 * scale]
    const locked = read('lock') === 'locked'
    context.fillStyle = hex(locked ? COLOR.brass : COLOR.cream)
    context.fillRect(left, top, w, h)
    context.strokeStyle = hex(COLOR.coral)
    context.lineWidth = 0.003 * scale
    context.strokeRect(left, top, w, h)
    if (locked) {
      blob(context, [x, top + h * 0.62, h * 0.22, h * 0.2], COLOR.iron)
      context.strokeStyle = hex(COLOR.iron)
      context.beginPath()
      context.arc(x, top + h * 0.45, h * 0.16, Math.PI, 2 * Math.PI)
      context.stroke()
    } else
      for (const row of [0.3, 0.5, 0.7])
        line(
          context,
          [
            [left + w * 0.2, top + h * row],
            [left + w * 0.8, top + h * row],
          ],
          COLOR.slate,
          0.002 * scale,
        )
  })
  face.position.y = 0.0125
  let seen = ''
  return {
    object: new Group().add(
      new Kit()
        .box([NET.width + 0.03, 0.012, NET.depth + 0.03], COLOR.walnut, { at: [0, 0.006, 0] })
        .build(),
      face,
    ),
    update() {
      const now = [...controls.map(({ property }) => read(property)), read('at'), read('path')].join()
      if (now === seen) return
      seen = now
      face.write()
    },
  }
}

const inScenes = (equipment = '') => Object.hasOwn(SCENES, equipment)
const inPlaces = (equipment = '') => Object.hasOwn(MORE_SCENES, equipment)
const inCases = (equipment = '') => Object.hasOwn(CASE_SCENES, equipment)
const inStories = (equipment = '') => Object.hasOwn(STORY_SCENES, equipment)
const isMap = (equipment = '') => Object.hasOwn(MAP_SCENES, equipment)
export const isBoard = (equipment = ''): boolean =>
  Object.hasOwn(PROGRAM, equipment) ||
  Object.hasOwn(NETWORK, equipment) ||
  isArranged(equipment) ||
  isMuseumPiece(equipment) ||
  isQuantum(equipment) ||
  isSimulation(equipment) ||
  inScenes(equipment) ||
  isProp(equipment) ||
  inPlaces(equipment) ||
  isMap(equipment) ||
  inStories(equipment) ||
  inCases(equipment) ||
  isTown(equipment)

type Build = (world: World, id: string, equipment: string) => BoardModel
/** What only some labs need. Each is a download of its own, so that the table opens fast. */
const MORE: { has: (equipment?: string) => boolean; load: () => Promise<Build>; build?: Build }[] = [
  { has: isQuantum, load: async () => (await import('./quantum-models')).buildQuantum },
  { has: isSimulation, load: async () => (await import('./simulation-models')).buildSimulation },
  { has: inScenes, load: async () => (await import('./scene-models')).buildScene },
  { has: isMap, load: async () => (await import('./map-models')).buildMap },
  { has: inCases, load: async () => (await import('./case-models')).buildCase },
  {
    has: (equipment) => toyOf(equipment) !== undefined,
    load: async () => (await import('./toy-models')).buildToy,
  },
  { has: inStories, load: async () => (await import('./story-models')).buildStory },
  { has: inPlaces, load: async () => (await import('./place-models')).buildPlace },
  { has: isTown, load: async () => (await import('./town-models')).buildTown },
  { has: isPropOf('work'), load: async () => (await import('./props-work')).default },
  { has: isPropOf('nature'), load: async () => (await import('./props-nature')).default },
  { has: isPropOf('desk'), load: async () => (await import('./props-desk')).default },
  { has: isPropOf('lab'), load: async () => (await import('./props-lab')).default },
  { has: isPropOf('street'), load: async () => (await import('./props-street')).default },
  { has: isPropOf('city'), load: async () => (await import('./props-city')).default },
  { has: isPropOf('town'), load: async () => (await import('./props-town')).default },
  { has: isPropOf('build'), load: async () => (await import('./props-build')).default },
  { has: isPropOf('civic'), load: async () => (await import('./props-civic')).default },
  { has: isPropOf('study'), load: async () => (await import('./props-study')).default },
  { has: isPropOf('trade'), load: async () => (await import('./props-trade')).default },
  { has: isArranged, load: async () => (await import('./arranging-models')).buildArranged },
  { has: isMuseumPiece, load: async () => (await import('./museum-table-models')).buildMuseumPiece },
]
let math: typeof import('./math-models').buildMath | undefined
/** For what `isMath` says. */
export const buildMath: NonNullable<typeof math> = (equipment, values) => math!(equipment, values)

/** Downloads what only a few labs need. Call it before `buildBoard` and `buildMath`. */
export async function loadBoards(world: World): Promise<void> {
  const needs = (has: (equipment?: string) => boolean) =>
    world.things.some(({ equipment }) => has(equipment))
  await Promise.all([
    ...MORE.filter(({ has, build }) => !build && needs(has)).map(async (more) => {
      more.build = await more.load()
    }),
    needs(isMath) && !math && import('./math-models').then((models) => (math = models.buildMath)),
  ])
}

export function buildBoard(world: World, id: string, equipment: string): BoardModel {
  const more = MORE.find(({ has }) => has(equipment))
  const model = isBlock(equipment)
    ? buildBlock(world, id, equipment)
    : equipment === 'program-board'
      ? buildProgram(world, id)
      : more
        ? more.build!(world, id, equipment)
        : buildNetwork(world, id)
  model.object.name = equipment
  return model
}
