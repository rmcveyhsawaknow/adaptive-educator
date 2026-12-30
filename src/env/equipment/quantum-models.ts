import { Group, Mesh, MeshLambertMaterial, Object3D, SphereGeometry, Vector3 } from 'three'
import type { World } from '../interaction/world'
import { blob, line, text } from '../lab/drawing'
import { COLOR, Kit } from '../look'
import type { BoardModel } from './board-models'
import { hex, plate } from './plate'
import {
  gateOf,
  hasAngle,
  isCovered,
  MOST_GATES,
  nameOf,
  readBoard,
  shownMatch,
  tilesOn,
  worksOnAll,
  type GateKind,
} from './quantum'

// How the quantum board and its gate tiles look.

const TILE = 0.046
/** How far the spheres are turned to one side */
const SIDE = -0.45
const LOOKS: Record<GateKind, { color: number; words: string }> = {
  'gate-x': { color: COLOR.denim, words: 'X' },
  'gate-z': { color: COLOR.denim, words: 'Z' },
  'gate-h': { color: COLOR.coral, words: 'H' },
  'gate-s': { color: COLOR.spruce, words: 'S' },
  'gate-t': { color: COLOR.spruce, words: 'T' },
  'gate-ry': { color: COLOR.plum, words: 'RY' },
  'gate-phase': { color: COLOR.plum, words: 'P' },
  'gate-cnot': { color: COLOR.walnut, words: 'CX' },
  'gate-cz': { color: COLOR.walnut, words: 'CZ' },
  'gate-toffoli': { color: COLOR.walnut, words: 'CCX' },
  'gate-mark': { color: COLOR.iron, words: 'mark' },
  'gate-spread': { color: COLOR.iron, words: 'spread' },
  'gate-wait': { color: COLOR.slate, words: 'wait' },
}

function buildTile(world: World, id: string, kind: GateKind): BoardModel {
  const { color, words } = LOOKS[kind]
  const isTarget = kind === 'gate-cnot' || kind === 'gate-toffoli'
  const face = plate(TILE, TILE, 112, (context, scale) => {
    const size = TILE * scale
    context.fillStyle = hex(color)
    context.fillRect(-size / 2, -size / 2, size, size)
    context.strokeStyle = 'rgba(255, 255, 255, 0.55)'
    context.lineWidth = size * 0.05
    context.strokeRect(-size * 0.46, -size * 0.46, size * 0.92, size * 0.92)
    const angle = hasAngle(kind)
    if (isTarget) {
      // As in the drawings of the lessons: a circle with a plus
      const [y, r] = [size * -0.12, size * 0.22]
      context.strokeStyle = '#ffffff'
      context.lineWidth = size * 0.05
      context.beginPath()
      context.arc(0, y, r, 0, 2 * Math.PI)
      context.moveTo(-r, y)
      context.lineTo(r, y)
      context.moveTo(0, y - r)
      context.lineTo(0, y + r)
      context.stroke()
      text(context, words, 0, size * 0.3, size * 0.24, '#ffffff')
      return
    }
    const wide = words.length > 4 ? 0.25 : words.length > 2 ? 0.34 : 0.52
    text(context, words, 0, size * (angle ? -0.14 : 0.03), size * wide, '#ffffff')
    if (angle) text(context, `${world.value(id, 'angle')}°`, 0, size * 0.27, size * 0.27, '#ffffff')
  })
  face.position.y = 0.0055
  const body = new Kit().box([TILE, 0.005, TILE], color, { at: [0, 0.0025, 0] }).build()
  let seen: unknown
  return {
    object: new Group().add(body, face),
    update() {
      const now = world.value(id, 'angle')
      if (now === seen) return
      seen = now
      face.write()
    },
  }
}

// --- The board ---

const BOARD = { width: 1.06, depth: 0.52 }
const GAP = 0.052
const columnX = (index: number) => -0.4 + index * GAP
const READ_X = columnX(MOST_GATES) + 0.018
/** The lines, evenly spread over the upper half */
const wireY = (qubit: number, qubits: number) => -0.115 + (qubit - (qubits + 1) / 2) * GAP
const BARS = { left: -0.47, right: 0.2, bottom: 0.215 }
/** As many bars as can still be read */
const MOST_BARS = 16

/** Where the spheres stand and how large they are */
function spheres(qubits: number) {
  const across = Math.min(3, qubits)
  const rows = Math.ceil(qubits / across)
  const radius = rows > 1 ? 0.034 : across > 2 ? 0.046 : 0.062
  return {
    radius,
    at: Array.from({ length: qubits }, (_, i) => ({
      x: 0.37 + ((i % across) - (across - 1) / 2) * radius * 2.6,
      z: (rows > 1 ? 0.135 : 0.12) + (Math.floor(i / across) - (rows - 1) / 2) * radius * 3,
    })),
  }
}

function buildQuantumBoard(world: World, id: string): BoardModel {
  const look = () => readBoard(world, id, tilesOn(world, id))
  let now = look()
  const { qubits } = now
  const { radius, at } = spheres(qubits)
  /** Below the last line, with room for a title */
  const barsTop = wireY(qubits, qubits) + 0.085

  const face = plate(BOARD.width - 0.02, BOARD.depth - 0.02, 1280, (context, scale) => {
    const px = (meters: number) => meters * scale
    const write = (
      words: string,
      x: number,
      y: number,
      size: number,
      color: number | string = COLOR.iron,
    ) => text(context, words, px(x), px(y), px(size), color)
    const rule = (points: [number, number][], color: number | string, width: number) =>
      line(
        context,
        points.map(([x, y]) => [px(x), px(y)]),
        color,
        px(width),
      )
    // The circuit
    for (let column = 0; column < MOST_GATES; column++)
      write(
        String(column + 1),
        columnX(column),
        -0.236,
        0.013,
        column < now.gates.length ? COLOR.iron : '#a59c8c',
      )
    for (let qubit = 1; qubit <= qubits; qubit++) {
      const y = wireY(qubit, qubits)
      rule(
        [
          [-0.435, y],
          [READ_X, y],
        ],
        COLOR.slate,
        0.002,
      )
      write(`${qubit}:  0`, -0.47, y, 0.019)
      context.fillStyle = hex(COLOR.teal)
      context.fillRect(px(READ_X - 0.016), px(y - 0.018), px(0.032), px(0.036))
      write(String(now.bases[qubit - 1]).toUpperCase(), READ_X, y + 0.001, 0.021, '#ffffff')
    }
    for (const [column, gate] of now.gates.entries()) {
      const x = columnX(column)
      if (worksOnAll(gate)) {
        context.fillStyle = '#cfd6d8'
        const top = wireY(1, qubits) - TILE / 2
        context.fillRect(px(x - TILE / 2), px(top), px(TILE), px(wireY(qubits, qubits) + TILE / 2 - top))
      }
      for (const control of gate.controls) {
        if (Math.max(control, gate.qubit) > qubits) continue
        rule(
          [
            [x, wireY(control, qubits)],
            [x, wireY(gate.qubit, qubits)],
          ],
          COLOR.walnut,
          0.004,
        )
        blob(context, [px(x), px(wireY(control, qubits)), px(0.009), px(0.009)], COLOR.walnut)
      }
    }

    // The results: a frame for each chance, and a bar for what was counted
    const covered = isCovered(world, id)
    const shots = Number(world.value(id, 'taken') ?? 0)
    const rows = now.chances.map((chance, row) => ({
      row,
      chance,
      count: Number(world.value(id, `count-${nameOf(row, qubits)}`) ?? 0),
    }))
    // Covered chances must not show by which results are left out.
    const best = [...rows]
      .sort((a, b) => (covered ? 0 : b.chance - a.chance || b.count - a.count))
      .slice(0, MOST_BARS)
    const shown = rows.filter((one) => best.includes(one))
    const room = (BARS.right - BARS.left) / shown.length
    const high = BARS.bottom - barsTop
    const wide = Math.min(room * 0.7, 0.07)
    write(
      (covered
        ? 'chances are covered'
        : shots
          ? `counts of ${shots}, in frames of the chances`
          : 'chances') +
        (rows.length > shown.length ? `, for ${shown.length} of ${rows.length} results` : ''),
      (BARS.left + BARS.right) / 2,
      barsTop - 0.035,
      0.017,
    )
    for (const [i, { row, chance, count }] of shown.entries()) {
      const x = BARS.left + (i + 0.5) * room
      if (shots) {
        const part = (high * count) / shots
        context.fillStyle = hex(COLOR.teal)
        context.fillRect(px(x - wide / 2), px(BARS.bottom - part), px(wide), px(part))
        // On a full board there is no room for the counts. They are in the text beside it.
        if (shown.length <= 8 && count) write(String(count), x, BARS.bottom - part - 0.009, 0.014)
      }
      if (!covered) {
        const part = high * chance
        context.strokeStyle = hex(COLOR.coral)
        context.lineWidth = px(0.0022)
        context.strokeRect(px(x - wide / 2), px(BARS.bottom - part), px(wide), px(part))
      }
      write(nameOf(row, qubits), x, 0.23, Math.min(0.018, (room * 1.55) / qubits))
    }
    rule(
      [
        [BARS.left, BARS.bottom],
        [BARS.right, BARS.bottom],
      ],
      COLOR.iron,
      0.002,
    )
    for (const [i, { x, z }] of at.entries()) {
      blob(context, [px(x), px(z), px(radius * 0.7), px(radius * 0.7)], '#d9d3c4')
      write(String(i + 1), x - radius * 1.1, z + radius * 0.8, 0.018)
    }
    write('0 is up, 1 is down', 0.37, 0.236, 0.013)
    const match = shownMatch(world, id)
    if (match)
      write(`match with the target: ${match}`, (BARS.left + BARS.right) / 2, barsTop - 0.055, 0.017)
  })
  face.position.y = 0.0125

  const stand = new Kit()
  stand.box([BOARD.width, 0.012, BOARD.depth], COLOR.walnut, { at: [0, 0.006, 0] })
  const glass = new MeshLambertMaterial({
    color: COLOR.sky,
    transparent: true,
    opacity: 0.3,
    depthWrite: false,
  })
  const ball = new SphereGeometry(radius, 20, 12)
  const middle = 0.014 + radius
  const arrows = at.map(({ x, z }) => {
    stand
      .cylinder(0.0012, radius * 2, COLOR.slate, { at: [x, middle, z] }, 5)
      .cylinder(0.0012, radius * 2, COLOR.slate, { at: [x, middle, z], turn: [0, SIDE, Math.PI / 2] }, 5)
      .cylinder(
        0.0012,
        radius * 2,
        COLOR.slate,
        { at: [x, middle, z], turn: [0, SIDE + Math.PI / 2, Math.PI / 2] },
        5,
      )
    const bubble = new Mesh(ball, glass)
    bubble.position.set(x, middle, z)
    // Without the outline of the highlight, which would show through the glass
    bubble.userData.resizes = true
    const arrow = new Kit()
      .cylinder(radius * 0.06, radius * 0.75, COLOR.coral, { at: [0, radius * 0.375, 0] }, 8)
      .cone(radius * 0.17, radius * 0.26, COLOR.coral, { at: [0, radius * 0.87, 0] }, 10)
      .ball(radius * 0.09, COLOR.iron)
      .build()
    arrow.position.copy(bubble.position)
    arrow.traverse((part) => (part.userData.resizes = true))
    return { bubble, arrow, to: new Vector3(0, 1, 0), is: new Vector3(0, 1, 0) }
  })
  const slots = Array.from({ length: MOST_GATES }, () => new Object3D())
  const object = new Group().add(
    stand.build(),
    face,
    ...arrows.flatMap(({ bubble, arrow }) => [bubble, arrow]),
    ...slots,
  )
  const up = new Vector3(0, 1, 0)
  const point = ({ arrow, is }: (typeof arrows)[number]) => {
    const length = is.length()
    // A qubit that is fully mixed has no arrow, only the dot in the middle.
    arrow.scale.setScalar(Math.max(0.12, length))
    if (length > 0.01) arrow.quaternion.setFromUnitVectors(up, is.clone().divideScalar(length))
  }
  let seen: string | undefined
  return {
    object,
    slots,
    update({ delta, reducedMotion }) {
      const tiles = tilesOn(world, id)
      const { controls = [] } = world.thing(id)
      const state = JSON.stringify([
        tiles.map((tile) => [tile, gateOf(world, tile)]),
        controls.map(({ property }) => world.value(id, property)),
        world.value(id, 'taken'),
        world.isTest,
      ])
      if (state !== seen) {
        const first = seen === undefined
        seen = state
        now = look()
        for (const [column, tile] of tiles.entries()) {
          const place = world.placeOf(tile)
          if (place.at !== 'on') continue
          const { qubit } = now.gates[column]!
          slots[place.slot]!.position.set(columnX(column), 0.0132, wireY(qubit || (qubits + 1) / 2, qubits))
        }
        const covered = isCovered(world, id)
        for (const [i, arrow] of arrows.entries()) {
          // X points to the learner, a little to one side, so that an arrow along it does not look short. Y is to its right.
          const [x, y, z] = now.arrows[i]!
          arrow.to.set(y, z, x).applyAxisAngle(up, SIDE)
          arrow.arrow.visible = !covered
          if (first || reducedMotion) arrow.is.copy(arrow.to)
          point(arrow)
        }
        face.write()
      }
      for (const arrow of arrows) {
        if (arrow.is.distanceToSquared(arrow.to) < 1e-7) continue
        if (reducedMotion) arrow.is.copy(arrow.to)
        else arrow.is.lerp(arrow.to, 1 - Math.exp(-6 * delta))
        point(arrow)
      }
    },
  }
}

export const buildQuantum = (world: World, id: string, equipment: string): BoardModel =>
  equipment === 'quantum-board' ? buildQuantumBoard(world, id) : buildTile(world, id, equipment as GateKind)
