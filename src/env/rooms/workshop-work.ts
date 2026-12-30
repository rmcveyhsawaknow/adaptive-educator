import { Mesh, MeshBasicMaterial, Object3D, SphereGeometry } from 'three'
import { hex, plate } from '../equipment/plate'
import { boardLength, isReadByLearner, sidesOf } from '../equipment/shop-work'
import type { World } from '../interaction/world'
import { COLOR, Kit } from '../look'

// Shows what work has changed: how long a board is, its pencil line, the rust on plates and the bead.

/** The model of a board is 24 inches long, and a real inch is 0.0254 meters. */
const BOARD = { inches: 24, meters: 0.6, thickness: 0.02 }
const METERS_PER_INCH = BOARD.meters / BOARD.inches
const PLATE_WIDTH = 0.4
/** A little wider than in real life, so that a thin bead can be told from a wide one. */
const BEAD_SCALE = 1.6 * 0.0254

function beadModel(): Object3D {
  const kit = new Kit()
  const count = 22
  for (let i = 0; i < count; i++)
    kit.ball(0.5, COLOR.iron, { at: [(i + 0.5) * 0.9, 0, 0], finish: 'metal' }, 1)
  // From 0 to 1 along the joint, and 1 wide
  const bead = kit.build()
  bead.scale.set(1 / (count * 0.9), 0.006, 1)
  return new Object3D().add(bead)
}

function rustModel(): Object3D {
  const kit = new Kit()
  for (const [x, width] of [
    [-0.15, 0.07],
    [-0.04, 0.05],
    [0.05, 0.08],
    [0.15, 0.06],
  ])
    for (const z of [-0.012, 0.014])
      kit.box([width, 0.001, 0.014], COLOR.terracotta, { at: [x + z, 0.0125, z] })
  return kit.build()
}

/** The end of a board under the tape, as through a magnifying glass. It stands behind the board. */
function tapeLens(length: number): Object3D {
  const [width, height, span] = [0.44, 0.13, 1.3]
  // At least one long line with its number stands before the end of the board.
  const start = Math.floor(length - 0.02) - 0.14
  const face = plate(width, height, 1024, (context, scale) => {
    const x = (at: number) => ((at - start) / span - 0.5) * width * scale
    const [left, top, right, bottom] = [-width / 2, -height / 2, width / 2, height / 2].map(
      (at) => at * scale,
    )
    const middle = top! + height * scale * 0.62
    context.fillStyle = '#f3c94b'
    context.fillRect(left!, top!, right! - left!, middle - top!)
    context.fillStyle = hex(COLOR.pine)
    context.fillRect(left!, middle, x(length) - left!, bottom! - middle)
    context.fillStyle = context.strokeStyle = hex(COLOR.iron)
    context.lineWidth = scale * 0.0011
    context.font = `700 ${Math.round(scale * 0.034)}px system-ui, sans-serif`
    for (let line = Math.ceil(start * 16); line / 16 <= start + span; line++) {
      if (line < 0) continue
      const part = [16, 8, 4, 2].findIndex((step) => line % step === 0)
      const long = [0.078, 0.052, 0.038, 0.027, 0.017][part < 0 ? 4 : part]! * scale
      context.beginPath()
      context.moveTo(x(line / 16), middle)
      context.lineTo(x(line / 16), middle - long)
      context.stroke()
      if (part === 0) context.fillText(String(line / 16), x(line / 16) + scale * 0.017, top! + scale * 0.02)
    }
    context.beginPath()
    context.moveTo(x(length), middle)
    context.lineTo(x(length), bottom!)
    context.stroke()
  })
  face.rotation.x = 1.15
  face.position.set(0, 0.075, -0.125)
  const frame = new Kit()
    .box([width + 0.016, 0.006, height + 0.016], COLOR.iron, { at: [0, -0.0045, 0] })
    .build()
  face.add(frame)
  const lens = new Object3D().add(face)
  lens.traverse((mesh) => (mesh.userData.resizes = true))
  return lens
}

/** The bulb of the practice board. It has a color of its own, because it is dark or lit. */
function bulbModel(): Mesh<SphereGeometry, MeshBasicMaterial> {
  const bulb = new Mesh(new SphereGeometry(0.05, 16, 12), new MeshBasicMaterial({ color: DARK_BULB }))
  bulb.position.set(0, 0.22, 0.1)
  return bulb
}
const DARK_BULB = 0x9a917c

/** Where the wires of a device end, seen on the wall: right and left, then height. */
const SCREWS: Record<string, [number, number]> = {
  brass: [0.052, 0.03],
  silver: [-0.052, 0.03],
  green: [-0.052, -0.05],
}
const WIRES = { 'hot-to': COLOR.rubber, 'neutral-to': COLOR.paper, 'ground-to': COLOR.copper }
/** The colors at the upper and the lower screw of a switch. */
const SWITCH_WIRES: Record<string, [number, number]> = {
  hot: [COLOR.rubber, COLOR.rubber],
  neutral: [COLOR.paper, COLOR.paper],
  across: [COLOR.rubber, COLOR.paper],
}

/** A short piece of wire that ends at a screw. Models of devices lie on their back, so height is -z. */
const wireModel = (color: number, [x, height]: [number, number], shift = 0) =>
  new Kit()
    .cylinder(
      0.006,
      0.08,
      color,
      { at: [x + Math.sign(x) * 0.03, 0.02, -height + shift], turn: [0, 0, Math.PI / 2] },
      6,
    )
    .build()

export interface WorkView {
  /** Call it for each new tool, before it is set out. */
  shape(id: string, object: Object3D): void
  /** Marks the places on each box base. Call it once everything is built, with the places on the machines. */
  slots(objects: Record<string, Object3D>, fixed: Record<string, Object3D[]>): Record<string, Object3D[]>
  /** `welding` is the plate being welded, and how far along it the gun is, from 0 to 1. */
  update(welding: { id: string; done: number } | null): void
}

export function viewWork(world: World): WorkView {
  const boards: { id: string; wood: Object3D; line: Object3D; lens?: Object3D }[] = []
  const plates: { id: string; rust: Object3D; bead: Object3D }[] = []
  const jaws: Object3D[] = []
  const bulbs: { id: string; bulb: ReturnType<typeof bulbModel> }[] = []
  const wires: { id: string; property: string; value: string; wire: Object3D }[] = []
  const boxes: { id: string; places: Object3D[] }[] = []
  const bases: { id: string; places: Object3D[] }[] = []

  const measure = (id: string, wood: Object3D, line: Object3D) => {
    const length = boardLength(world, id)
    wood.scale.x = length / BOARD.inches
    line.visible = world.value(id, 'marked') === true
    line.position.x = (Number(world.value(id, 'marked-at') ?? 0) / length - 0.5) * BOARD.meters
  }

  return {
    shape(id, object) {
      const { equipment } = world.thing(id)
      if (equipment === 'pine-board') {
        const line = new Kit().box([0.004, 0.001, 0.14], COLOR.iron, { at: [0, 0.0212, 0] }).build()
        // The interaction sets the scale of the object itself, so what changes is one level further in.
        const wood = new Object3D().add(...object.children, line)
        object.add(wood)
        const lens = isReadByLearner(world, id) ? tapeLens(boardLength(world, id)) : undefined
        if (lens) object.add(lens)
        boards.push({ id, wood, line, ...(lens && { lens }) })
        if (lens) lens.visible = false
        measure(id, wood, line)
      } else if (equipment === 'steel-plate') {
        const [rust, bead] = [rustModel(), beadModel()]
        bead.position.set(-PLATE_WIDTH / 2, 0.012, 0)
        bead.scale.set(PLATE_WIDTH, 1, 0.01)
        bead.visible = false
        for (const part of [rust, bead]) part.traverse((mesh) => (mesh.userData.resizes = true))
        object.add(rust, bead)
        plates.push({ id, rust, bead })
      } else if (equipment === 'outlet') {
        Object.entries(WIRES).forEach(([property, color], i) => {
          for (const [value, screw] of Object.entries(SCREWS))
            wires.push({ id, property, value, wire: wireModel(color, screw, (i - 1) * 0.013) })
        })
      } else if (equipment === 'light-switch') {
        for (const [value, [upper, lower]] of Object.entries(SWITCH_WIRES)) {
          const wire = new Object3D().add(wireModel(upper, SCREWS.brass), wireModel(lower, [0.052, -0.03]))
          wires.push({ id, property: 'wire', value, wire })
        }
      }
      for (const { wire } of wires.filter((one) => one.id === id)) {
        wire.visible = false
        // They come and go, so they do not count for the size of the device.
        wire.traverse((mesh) => (mesh.userData.resizes = true))
        object.add(wire)
      }
    },
    slots(objects, fixed) {
      const found = { ...fixed }
      jaws.push(...world.things.flatMap(({ id, equipment }) => (equipment === 'vise' && found[id]) || []))
      for (const { id, equipment } of world.things) {
        if (equipment !== 'practice-board' || !found[id]) continue
        const bulb = bulbModel()
        objects[id].add(bulb)
        bulbs.push({ id, bulb })
        boxes.push({ id, places: found[id] })
      }
      for (const { id, equipment } of world.things) {
        if (equipment !== 'box-base' || !objects[id]) continue
        const places = Array.from({ length: 4 }, () => new Object3D())
        objects[id].add(...places)
        found[id] = places
        bases.push({ id, places })
      }
      return found
    },
    update(welding) {
      for (const { id, wood, line, lens } of boards) {
        measure(id, wood, line)
        // In the vise the board stands on its edge.
        if (!lens) continue
        lens.visible = world.value(id, 'taped') === true && world.placeOf(id).at === 'home'
        // The menu of the board must not cover it.
        wood.parent!.userData.isRead = lens.visible
      }
      for (const { id } of boards) {
        const place = world.placeOf(id)
        // The jaws hold the left end, which stays there when the rest is sawn off.
        if (place.at === 'on' && world.thing(place.id).equipment === 'vise')
          for (const jaw of jaws) jaw.position.x = (boardLength(world, id) * METERS_PER_INCH) / 2 - 0.1
      }
      for (const { id, bulb } of bulbs)
        bulb.material.color.set(world.value(id, 'lit') === true ? COLOR.lamplight : DARK_BULB)
      for (const { id, property, value, wire } of wires) wire.visible = world.value(id, property) === value
      for (const { id, places } of boxes) {
        // Cables hang in the upper corners, and devices sit in the boxes.
        const count = { cable: 0, device: 0 }
        for (const [index, spot] of places.entries()) {
          const part = world.things.find(({ id: other }) => {
            const place = world.placeOf(other)
            return place.at === 'on' && place.id === id && place.slot === index
          })
          if (!part) continue
          const kind = part.equipment === 'electrical-cable' ? 'cable' : 'device'
          const nth = count[kind]++
          const x = [-0.3, 0.3, 0][nth % 3]
          spot.position.set(
            x,
            kind === 'cable' ? 0.19 : nth > 1 ? -0.24 : -0.08,
            0.04 + (nth > 2 ? 0.05 : 0),
          )
          spot.rotation.set(Math.PI / 2, 0, 0)
        }
      }
      for (const { id, places } of bases) {
        // The two longest are the front and the back, and the others go between them.
        const sides = sidesOf(world, id)
        const meters = sides.map((side) => boardLength(world, side) * METERS_PER_INCH)
        const [front = 0, , side = 0.15] = meters
        const depth = side + BOARD.thickness
        sides.forEach((board, i) => {
          const place = world.placeOf(board)
          if (place.at !== 'on') return
          const slot = places[place.slot]
          const sign = i % 2 ? -1 : 1
          // Standing on its long edge
          if (i < 2) slot.position.set(0, 0.082, (sign * depth) / 2 - BOARD.thickness / 2)
          else slot.position.set((sign * (front - BOARD.thickness)) / 2 - BOARD.thickness / 2, 0.082, 0)
          slot.rotation.set(Math.PI / 2, 0, i < 2 ? 0 : -Math.PI / 2)
        })
      }
      for (const { id, rust, bead } of plates) {
        rust.visible = world.value(id, 'clean') !== true
        bead.visible = world.value(id, 'welded') === true
        const done = welding?.id === id ? Math.max(0.02, welding.done) : 1
        bead.scale.set(PLATE_WIDTH * done, 1, Number(world.value(id, 'bead-width') ?? 0.25) * BEAD_SCALE)
      }
    },
  }
}
