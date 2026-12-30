import { Group, type Object3D } from 'three'
import type { World } from '../interaction/world'
import { line } from '../lab/drawing'
import { COLOR, Kit } from '../look'
import { LAND, MAP } from '../places/land'
import type { BoardModel } from './board-models'
import { hex, plate } from './plate'
import { base, FLOOR, hull, scene, type Spot } from './scene-kit'
import { nameFor } from './sign'
import { writing } from './writing'

// The quarters of the world map, and what stands on them. They are apart from the other places for their coastlines.

const { PI } = Math
const GRASS = 0x6f9450

/** A map of 180 by 90 degrees. It lies flat, so that a place on it has its true position. */
const WORLD = { width: 0.52, depth: 0.26, z: -0.03 }
function worldQuarter({ west = 0, south = 0 }: Record<string, number>): Object3D {
  const map = plate(WORLD.width, WORLD.depth, 768, (context, scale) => {
    const [w, d] = [WORLD.width * scale, WORLD.depth * scale]
    context.fillStyle = hex(COLOR.sky)
    context.fillRect(-w / 2, -d / 2, w, d)
    context.save()
    context.beginPath()
    context.rect(-w / 2, -d / 2, w, d)
    context.clip()
    context.translate(-w / 2, -d / 2)
    context.scale((2 * w) / MAP.width, (2 * d) / MAP.height)
    context.translate(west ? 0 : -MAP.width / 2, south ? -MAP.height / 2 : 0)
    context.fillStyle = hex(GRASS)
    context.fill(new Path2D(LAND))
    context.restore()
    const [equator, meridian] = [south ? -d / 2 : d / 2, west ? w / 2 : -w / 2]
    line(
      context,
      [
        [-w / 2, equator],
        [w / 2, equator],
      ],
      COLOR.coral,
      0.012 * scale,
    )
    line(
      context,
      [
        [meridian, -d / 2],
        [meridian, d / 2],
      ],
      COLOR.denim,
      0.012 * scale,
    )
  })
  map.position.set(0, FLOOR + 0.0008, WORLD.z)
  return new Group().add(base(COLOR.sky).build(), map)
}
/** Counted from the equator and the prime meridian, on whatever quarter it stands. */
const onMap =
  ({ west = 0, south = 0 }: Record<string, number>): Spot =>
  ({ values: { latitude, longitude } = {} }) => {
    if (latitude === undefined || longitude === undefined) return undefined
    const [x, z] = [Math.abs(longitude) / 180 - 0.5, Math.abs(latitude) / 90 - 0.5]
    return [(west ? -x : x) * WORLD.width, WORLD.z + (south ? z : -z) * WORLD.depth]
  }

/** A pin or a ship that stands on its own place, with its label in front of it. */
function marker(words: string, isShip: boolean): Group {
  const kit = new Kit()
  if (isShip)
    hull(kit, 0.04, 0.02, COLOR.coral)
      .box([0.014, 0.014, 0.012], COLOR.paper, { at: [-0.006, 0.028, 0] })
      .cylinder(0.003, 0.014, COLOR.iron, { at: [-0.006, 0.04, 0] }, 6)
  else
    kit
      .cone(0.008, 0.036, COLOR.coral, { at: [0, 0.018, 0], turn: [PI, 0, 0] }, 10)
      .ball(0.011, COLOR.coral, { at: [0, 0.04, 0] }, 2)
  const label = plate(0.13, 0.042, 512, (context, scale) =>
    writing(context, words.replaceAll('° ', '°\u00a0'), [0.126, 0.04], scale, 0.0185),
  )
  label.position.set(0, 0.006, 0.03)
  kit.box([0.134, 0.004, 0.046], COLOR.coral, { at: [0, 0.0035, 0.03] })
  return new Group().add(kit.build(), label)
}

export function buildMap(world: World, id: string, equipment: string): BoardModel {
  if (equipment === 'world-quarter')
    return scene(world, id, worldQuarter, onMap(world.thing(id).values ?? {}))
  return { object: marker(nameFor(world, id), equipment === 'map-ship'), update() {} }
}
