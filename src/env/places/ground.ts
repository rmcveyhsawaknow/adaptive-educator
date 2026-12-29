import { Box3, MathUtils, type Object3D } from 'three'
import { isOpen, type Site } from './journey'

// The ground of a site: low hills far away, and level places where things stand.

/** The ground is drawn as a grid of flat pieces, in meters. */
export const GRID = { size: 240, parts: 48 }
const PIECE = GRID.size / GRID.parts
/** Where the water is, in meters from the middle of the view. A lake is drawn like the sea. */
export const RIVER = { far: 18, wide: 9 }
export const SEA = { near: 38, wide: 95 }
/** The height of the sea, and how far its surface reaches toward the learner, where the shore covers it. */
export const SURFACE = { height: -0.3, near: SEA.near - 8 }

/** The ground that a thing covers, in meters. */
export interface Footprint {
  x: number
  z: number
  wide: number
  deep: number
}

/** Call it before the thing is moved up or down, or after. Only its sides count. */
export function footprint(object: Object3D): Footprint {
  const box = new Box3().setFromObject(object)
  return {
    x: (box.min.x + box.max.x) / 2,
    z: (box.min.z + box.max.z) / 2,
    wide: box.max.x - box.min.x,
    deep: box.max.z - box.min.z,
  }
}

/** Low hills that rise with distance, and flat ground near the learner. Always the same for the same place. */
function hills(x: number, z: number, seed: number, water: Site['water']): number {
  const wave =
    Math.sin(x * 0.061 + seed) * Math.cos(z * 0.053 - seed * 1.7) +
    0.5 * Math.sin(x * 0.13 + z * 0.11 + seed * 3)
  const height = MathUtils.smoothstep(Math.hypot(x, z), 45, 95) * (wave * 5 + 4)
  // The land gets low toward a shore, or a hill there would bury what stands at the edge of the water.
  if (isOpen(water)) return height * (1 - MathUtils.smoothstep(-z, 5, SURFACE.near))
  // It stays low along a river too.
  return water === 'river' ? height * MathUtils.smoothstep(Math.abs(z + RIVER.far), 6, 30) : height
}

/** How much of a point is under the sea, from 0 on land to 1 in deep water. */
function inSea(x: number, z: number, seed: number, water: Site['water']): number {
  if (!isOpen(water)) return 0
  const shore = SEA.near + 3 * Math.sin(x * 0.09 + seed)
  return MathUtils.smoothstep(-z, shore - 4, shore + 4)
}

/** How far a point is outside of a footprint. 0 is inside. */
const distanceTo = ({ x, z, wide, deep }: Footprint, atX: number, atZ: number) =>
  Math.hypot(Math.max(0, Math.abs(atX - x) - wide / 2), Math.max(0, Math.abs(atZ - z) - deep / 2))

const between = (a: Footprint, b: Footprint) =>
  distanceTo({ ...a, wide: a.wide + b.wide, deep: a.deep + b.deep }, b.x, b.z)

/** The hills of a site with level ground under what stands there. */
export function levelGround(seed: number, water: Site['water'], things: readonly Footprint[]) {
  const floats = ({ x, z }: Footprint) => inSea(x, z, seed, water) > 0.5
  const levels = things
    .filter((thing) => !floats(thing))
    .map((thing) => {
      const level = hills(thing.x, thing.z, seed, water)
      // Nothing beside a river stands in a pit lower than the water.
      return { thing, level: water === 'river' ? Math.max(0, level) : level }
    })
  // Neighbors share the lower level, or the slope between them would cover one of the two.
  for (let changed = true; changed;) {
    changed = false
    for (const a of levels)
      for (const b of levels)
        if (a.level < b.level && between(a.thing, b.thing) < PIECE * 8) {
          b.level = a.level
          changed = true
        }
  }
  /** Right at the corners of the grid. Between them the drawn ground is flat. */
  const height = (x: number, z: number): number => {
    const natural = hills(x, z, seed, water)
    let [most, sum, total] = [0, 0, 0]
    for (const { thing, level } of levels) {
      // One piece of the grid around it is level too, because a piece can only be flat.
      const weight = 1 - MathUtils.smoothstep(distanceTo(thing, x, z), PIECE * 1.5, PIECE * 4)
      most = Math.max(most, weight)
      // Under a thing its own level counts, and that of a neighbor hardly does.
      const share = weight / (1.01 - weight)
      sum += share * level
      total += share
    }
    // Leveling never fills up the bed of a river, and the shore comes last.
    if (water === 'river') most *= MathUtils.smoothstep(Math.abs(z + RIVER.far), 6, 12)
    const land = total ? MathUtils.lerp(natural, sum / total, most) : natural
    return MathUtils.lerp(land, -1.5, inSea(x, z, seed, water))
  }
  const corner = (i: number) => i * PIECE - GRID.size / 2
  /** At the sea, a thing floats or stands at the surface wherever the ground is lower. */
  const carries = (x: number, z: number) =>
    isOpen(water) && -z >= SURFACE.near ? Math.max(height(x, z), SURFACE.height) : height(x, z)
  /** Where the bottom of a thing goes: the lowest corner of the pieces under it. Between corners it is never lower. */
  const under = ({ x, z, wide, deep }: Footprint): number => {
    const range = (middle: number, size: number) => {
      const from = Math.floor((middle - size / 2 + GRID.size / 2) / PIECE)
      const to = Math.ceil((middle + size / 2 + GRID.size / 2) / PIECE)
      return Array.from({ length: to - from + 1 }, (_, i) => corner(from + i))
    }
    return Math.min(...range(x, wide).flatMap((cx) => range(z, deep).map((cz) => carries(cx, cz))))
  }
  return { height, under }
}
