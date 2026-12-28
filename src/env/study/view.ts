import {
  BackSide,
  Box3,
  type Color,
  Group,
  Mesh,
  MeshBasicMaterial,
  Plane,
  Vector3,
  type Material,
  type Object3D,
  type Raycaster,
} from 'three'
import { look, SHELL, toward, type Shell, type StudyModel, type View } from './model'

// Draws a study model in its three views. It knows nothing about any one model: a builder hands it one object
// for each part id, and this file fades, cuts and dims them by the rules in model.ts.

export interface Built {
  /** One object for each part id of the model. A part's meshes must not share materials with another part. */
  parts: Record<string, Object3D>
  /** The cut runs across this axis of the model, and takes away the side that `keeps` points away from. */
  cut: { axis: 'x' | 'y' | 'z'; at: number; keeps: 1 | -1 }
  /** Parts that are not shell but fill it, such as oil. They are cut with it, and their cut face has their color. */
  cutToo?: string[]
  /** The color of cut faces. */
  section: number
  /** Moves the parts. `phase` runs from 0 to 1 through one cycle. */
  pose?(phase: number): void
}

interface Drawn {
  mesh: Mesh
  material: Material & { opacity: number }
  /** The opacity the builder gave it, such as 0.5 for oil. */
  own: number
  /** Fills the cut face of a shell part. */
  cap?: Mesh
}

const AXIS = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) }

export class StudyModelView {
  readonly object = new Group()
  readonly #model: StudyModel
  readonly #built: Built
  readonly #drawn = new Map<string, Drawn[]>()
  readonly #plane = new Plane()
  readonly #local = new Plane()
  /** How far the cut plane has to travel from outside the model to its place. */
  readonly #travel: number
  #shell: Shell = { ...SHELL.complete }
  #view: View = 'complete'
  #picked: string | undefined
  #step = 0
  #dirty = true

  /**
   * The renderer needs `localClippingEnabled`, or the cutaway view looks like the complete one.
   */
  constructor(model: StudyModel, built: Built) {
    this.#model = model
    this.#built = built
    for (const part of model.parts) {
      const object = built.parts[part.id]
      if (!object) throw new Error(`The model "${model.id}" has no object for its part "${part.id}"`)
      object.name = part.id
      this.object.add(object)
      const list: Drawn[] = []
      object.traverse((child) => {
        if (!(child instanceof Mesh) || Array.isArray(child.material)) return
        const material = child.material as Drawn['material']
        const drawn: Drawn = { mesh: child, material, own: material.opacity }
        child.userData.part = part.id
        const filling = built.cutToo?.includes(part.id) ?? false
        if (part.layer === 'shell' || filling) {
          material.clippingPlanes = [this.#plane]
          const color = filling ? (material as unknown as { color: Color }).color : built.section
          const cap = new Mesh(
            child.geometry,
            new MeshBasicMaterial({ color, side: BackSide, clippingPlanes: [this.#plane] }),
          )
          cap.visible = false
          cap.userData.part = part.id
          drawn.cap = cap
        }
        list.push(drawn)
      })
      // Added afterwards, so the walk above does not meet them.
      for (const { mesh, cap } of list) if (cap) mesh.add(cap)
      this.#drawn.set(part.id, list)
    }
    const { axis, at, keeps } = built.cut
    const box = new Box3().setFromObject(this.object)
    const far = keeps > 0 ? box.min[axis] : box.max[axis]
    this.#travel = Math.abs(far - at) + 0.01
    this.#local.normal.copy(AXIS[axis]).multiplyScalar(keeps)
  }

  get view(): View {
    return this.#view
  }

  set(view: View): void {
    this.#view = view
  }

  /** The part that stays solid while the others step back, or none. */
  pick(part: string | undefined): void {
    this.#picked = part
    this.#dirty = true
  }

  /** The step of the process whose parts stay solid, counted from 1, or 0 for none. */
  step(step: number): void {
    this.#step = step
    this.#dirty = true
  }

  /** The part under the pointer. Parts that have stepped back or been cut away at that spot are not hit. */
  hit(raycaster: Raycaster): string | undefined {
    for (const { object, point } of raycaster.intersectObject(this.object, true)) {
      const part = object.userData.part as string | undefined
      if (!part) continue
      const drawn = this.#drawn.get(part)!.find(({ mesh, cap }) => mesh === object || cap === object)!
      // A cut face is there only while it is drawn, and the raycaster does not look at that.
      if (object === drawn.cap && !drawn.cap.visible) continue
      if (drawn.material.opacity < 0.3) continue
      if (drawn.cap?.visible && this.#plane.distanceToPoint(point) < 0) continue
      return part
    }
    return undefined
  }

  update(delta: number, still: boolean, phase?: number): void {
    if (phase !== undefined) this.#built.pose?.(phase)
    const goal = SHELL[this.#view]
    const moving = this.#shell.opacity !== goal.opacity || this.#shell.cut !== goal.cut
    if (moving) this.#shell = toward(this.#shell, this.#view, delta, still)
    // The plane is kept in the room's coordinates, and the model may have been turned.
    this.object.updateWorldMatrix(true, false)
    const { at, keeps } = this.#built.cut
    this.#local.constant = -keeps * (at - keeps * (1 - this.#shell.cut) * this.#travel)
    this.#plane.copy(this.#local).applyMatrix4(this.object.matrixWorld)
    if (!moving && !this.#dirty) return
    this.#dirty = false
    for (const part of this.#model.parts) {
      const { opacity, cut } = look(this.#model, part, this.#shell, {
        picked: this.#picked,
        step: this.#step,
      })
      for (const drawn of this.#drawn.get(part.id)!) {
        const { mesh, material, own, cap } = drawn
        const value = own * opacity
        const solid = value >= 0.999
        if (material.transparent === solid) material.needsUpdate = true
        material.transparent = !solid
        material.opacity = value
        // A see-through part must not hide what is behind it.
        material.depthWrite = solid
        mesh.renderOrder = solid ? 0 : 1
        mesh.castShadow = solid
        if (cap) {
          cap.visible = (cut > 0 || (this.#shell.cut > 0 && part.layer !== 'shell')) && value > 0.3
          const fill = cap.material as MeshBasicMaterial
          fill.transparent = !solid
          fill.opacity = value
        }
      }
    }
  }

  dispose(): void {
    for (const list of this.#drawn.values())
      for (const { cap } of list) (cap?.material as Material | undefined)?.dispose()
  }
}
