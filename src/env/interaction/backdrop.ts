import { Color, type Camera, type Object3D, type Raycaster, type Scene } from 'three'
import type { World } from './world'

// Hides the room, so that only what the learner works with is left in front of a plain wall. Nothing in the room is
// changed: its shapes move to a layer of their own, which the camera then leaves out. Lights go on shining.

/** The layer that everything is on at first. */
const USUAL = 0
/** The ones after the layer of the study models. */
const ROOM = 2
const STAND_IN = 3
/** Between the light and the dark materials, so that both stand out. */
const PLAIN = new Color(0xc3d0d3)

/** Marks something that is not a thing of the lab, but belongs to one, such as a table. It stays in the picture. */
export function keepWithoutRoom<T extends Object3D>(object: T): T {
  object.userData.keepWithoutRoom = true
  return object
}

/** Shown only while the room is hidden, in place of furniture of a station that is one piece with the room. */
export function insteadOfRoom<T extends Object3D>(object: T, station: string): T {
  object.userData.insteadOfRoomAt = station
  object.traverse(({ layers }) => layers.set(STAND_IN))
  return object
}

export class Backdrop {
  readonly #scene: Scene
  readonly #world: World
  readonly #ids: ReadonlyMap<Object3D, string>
  readonly #eyes: (Camera | Raycaster)[]
  #isShown = true
  #before: Pick<Scene, 'background' | 'fog'> | undefined

  /** `eyes` are the camera, and what finds the thing below the pointer. */
  constructor(
    scene: Scene,
    world: World,
    objects: Record<string, Object3D>,
    ...eyes: (Camera | Raycaster)[]
  ) {
    this.#scene = scene
    this.#world = world
    this.#ids = new Map(Object.entries(objects).map(([id, object]) => [object, id]))
    this.#eyes = eyes
    this.#look()
  }

  show(isShown: boolean): void {
    if (isShown === this.#isShown) return
    this.#isShown = isShown
    this.#look()
    if (!isShown) return this.update()
    if (this.#before) Object.assign(this.#scene, this.#before)
    this.#before = undefined
  }

  #look() {
    for (const { layers } of this.#eyes) {
      layers[this.#isShown ? 'enable' : 'disable'](ROOM)
      layers[this.#isShown ? 'disable' : 'enable'](STAND_IN)
    }
  }

  /** Call it for each frame, because a room can build more, and the learner can go to another station. */
  update(): void {
    if (this.#isShown) return
    const { background, fog } = this.#scene
    if (background !== PLAIN) this.#before = { background, fog }
    this.#scene.background = PLAIN
    this.#scene.fog = null
    this.#sort(this.#scene, false)
  }

  /** What stands somewhere else is part of the room. */
  #isNear(id: string): boolean {
    const at = this.#world.stationOf(id)
    return at === null || at === this.#world.station
  }

  #sort(node: Object3D, stays: boolean) {
    const { insteadOfRoomAt: station } = node.userData
    if (station !== undefined) {
      node.visible = station === this.#world.station
      return
    }
    const id = this.#ids.get(node)
    if (id !== undefined && this.#world.things.some((thing) => thing.id === id)) stays = this.#isNear(id)
    else if (node.userData.keepWithoutRoom) stays = true
    // Lights stay where they are, or everything would go dark.
    if ('isMesh' in node || 'isLine' in node || 'isPoints' in node || 'isSprite' in node) {
      if (stays && node.layers.isEnabled(ROOM)) {
        node.layers.disable(ROOM)
        node.layers.enable(USUAL)
      } else if (!stays && node.layers.isEnabled(USUAL)) {
        node.layers.disable(USUAL)
        node.layers.enable(ROOM)
      }
    }
    for (const child of node.children) this.#sort(child, stays)
  }
}
