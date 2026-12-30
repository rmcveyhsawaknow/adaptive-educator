import { Group, type Object3D } from 'three'
import { COLOR, Kit } from '../look'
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
