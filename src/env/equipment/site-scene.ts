import { Object3D } from 'three'
import type { World } from '../interaction/world'
import type { Vec3 } from '../look'
import type { SceneModule } from '../registry'
import type { Values } from './outfit'
import { setTableIn } from './set-table'
import { buildShop, type ShopPlan } from './shop'

// Draws a room with rigs and instruments. `site.ts` says what is in it and what can be done.

/** What a rig can read to draw itself */
export interface Rig {
  world: World
  id: string
  values?: Values
  read(property: string): string | number | boolean | undefined
  number(property: string): number
  /** Where things lie on it */
  slots: Object3D[]
}
export interface Following {
  /** Called when a setting, a result or what lies on it changed, and once at first */
  draw?(): void
  /** Called for each frame, for what turns or flows. Nothing moves by itself with reduced motion. */
  move?(delta: number, reducedMotion: boolean): void
}
export type Bring = (object: Object3D, rig: Rig) => Following | (() => void)

export interface SiteLook extends Omit<ShopPlan, 'tableBay' | 'indicators'> {
  indicators?: ShopPlan['indicators']
  /** Adds what changes to a model, by equipment id */
  bring: Record<string, Bring>
  /** Where things lie on a tool or a rig that a lab moved to a bench, by equipment id */
  seats?: Record<string, readonly Vec3[]>
  /** Stations where the learner stands close, so that a close-up is of one thing */
  closeUps?: string[]
}

export const siteScene =
  ({ bring, seats = {}, closeUps, indicators = {}, ...plan }: SiteLook): SceneModule['create'] =>
  async (_context, { bay = '' }, world) => {
    const shop = buildShop(world, {
      ...plan,
      indicators,
      tableBay: Object.hasOwn(plan.bays, bay) ? bay : Object.keys(plan.bays)[0]!,
    })
    const { scene, camera, objects, views, slots } = shop
    const follow: ((delta: number, reducedMotion: boolean) => void)[] = []
    for (const { id, equipment = '', controls = [], values } of world.things) {
      const object = objects[id]
      if (!object) continue
      if (!slots[id] && seats[equipment]) {
        slots[id] = seats[equipment].map((at) => {
          const seat = new Object3D()
          seat.position.set(...at)
          object.add(seat)
          return seat
        })
      }
      // A second one of a rig that a lab brings has no model, and is a box on the bench.
      if (!Object.hasOwn(bring, equipment) || object.name === 'plain-box') continue
      const read = (property: string) => world.value(id, property)
      const made = bring[equipment]!(object, {
        world,
        id,
        values,
        read,
        number: (property) => Number(read(property)),
        slots: slots[id] ?? [],
      })
      const { draw, move } = typeof made === 'function' ? { draw: made, move: undefined } : made
      let seen: string | undefined
      follow.push((delta, reducedMotion) => {
        const on = world.things.filter((other) => {
          const place = world.placeOf(other.id)
          return place.at === 'on' && place.id === id
        })
        const now = [
          // The note tells every result.
          world.noteOf(id),
          ...controls.map(({ property }) => read(property)),
          ...on.flatMap((other) => [
            other.id,
            ...(other.controls ?? []).map(({ property }) => world.value(other.id, property)),
          ]),
        ].join('|')
        if (now !== seen) {
          seen = now
          draw?.()
        }
        move?.(delta, reducedMotion)
      })
    }
    const setTable = await setTableIn(scene, world, shop, shop.tableAt)
    const update = (delta: number, reducedMotion: boolean) => {
      for (const step of follow) step(delta, reducedMotion)
    }
    update(0, true)
    return {
      scene,
      camera,
      studyAt: shop.tableAt,
      update(frame) {
        shop.update()
        setTable(frame)
        update(frame.delta, frame.reducedMotion)
      },
      interaction: { world, objects, views, slots, closeUps },
    }
  }
