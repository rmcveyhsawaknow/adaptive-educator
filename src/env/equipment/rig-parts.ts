import { Group, Mesh, type Object3D } from 'three'
import { screen } from '../lab/drawing'
import { COLOR, Kit, type Vec3 } from '../look'
import { readout } from '../rigs/screens'
import type { Rig } from './site-scene'

// What rooms with rigs and instruments build them from: tables, cases for screens, and parts that change.

export interface Panel {
  at: Vec3
  size: [number, number]
}

/** A part that is built again when it changes. It says which one it is before it is built. */
export function remade(object: Object3D): (key: string, build: (kit: Kit) => void) => Group {
  let [part, seen] = [new Group(), '']
  return (key, build) => {
    if (key === seen) return part
    seen = key
    part.removeFromParent()
    part.traverse((old) => {
      if (old instanceof Mesh) old.geometry.dispose()
    })
    const kit = new Kit()
    build(kit)
    part = kit.build()
    part.traverse((mesh) => (mesh.userData.resizes = true))
    object.add(part)
    return part
  }
}

/** Shown on a screen: a result with its unit, or a dash */
export const show = ({ read }: Rig, property: string, unit = '') => {
  const value = read(property)
  return value === 'none' || value === undefined ? '–' : `${value}${unit && ` ${unit}`}`
}
/** A dark screen with lines of numbers. It gives back what writes them again. */
export const panel = (object: Object3D, { at, size }: Panel, lines: () => string[]) => {
  const made = screen(object, size, at, (context, scale) => readout(context, scale, size, lines()))
  return () => made.write()
}
export const isOn = ({ read }: Rig) => read('on') === true

/** A table with four legs and a shelf. The place is the middle of its top. */
export const rigTable = (kit: Kit, [x, y, z]: Vec3, width: number, depth: number) => {
  kit
    .box([width, 0.05, depth], COLOR.oak, { at: [x, y - 0.025, z] })
    .box([width - 0.1, 0.04, depth - 0.1], COLOR.slate, { at: [x, 0.22, z] })
  for (const sx of [-1, 1])
    for (const sz of [-1, 1])
      kit.box([0.06, y - 0.05, 0.06], COLOR.slate, {
        at: [x + sx * (width / 2 - 0.05), (y - 0.05) / 2, z + sz * (depth / 2 - 0.05)],
      })
}
/** The case around a screen on the wall or on a rig */
export const casing = (kit: Kit, [x, y, z]: Vec3, [w, h]: readonly [number, number]) =>
  kit.box([w + 0.06, h + 0.06, 0.05], COLOR.slate, { at: [x, y, z - 0.03] })
