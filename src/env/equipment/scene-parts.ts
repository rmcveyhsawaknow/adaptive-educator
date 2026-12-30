import { Group, type Object3D } from 'three'
import { COLOR, Kit, type Vec3 } from '../look'
import { FLOOR, moving } from './scene-kit'

// Parts of scenes that several files with models need. `scene-models.ts` does without them, as it is near its budget.

const { PI } = Math

export const desk = (kit: Kit, x: number, z: number, wide = 0.18) => {
  kit.box([wide, 0.008, 0.08], COLOR.oak, { at: [x, FLOOR + 0.045, z] })
  for (const side of [-1, 1])
    kit.box([0.008, 0.042, 0.07], COLOR.walnut, { at: [x + side * (wide / 2 - 0.01), FLOOR + 0.021, z] })
  return kit
}

export const withParts = (still: Kit, ...parts: Object3D[]) => new Group().add(still.build(), ...parts)
export const slide = (kit: Kit, by: number) => moving(kit, (part, t) => part.position.setX(t * by))
/** Goes up and down a few times. */
export const hop = (kit: Kit, height = 0.02) =>
  moving(kit, (part, t) => part.position.setY(Math.abs(Math.sin(t * PI * 3)) * height))

export const drawn = (scene: Kit | Object3D) => (scene instanceof Kit ? scene.build() : scene)

/** Something that is not there at first. */
export const grown = (kit: Kit, at: Vec3): Object3D =>
  moving(kit, (part, t) => {
    part.position.set(...at)
    part.scale.setScalar(Math.max(0.001, t))
  })
/** A light that grows from nothing. */
export const glow = (at: Vec3, size: number, color: number = COLOR.lamplight): Object3D =>
  grown(new Kit().ball(size, color, { finish: 'glow' }, 2), at)
