import {
  AnimationMixer,
  BackSide,
  Box3,
  Group,
  Mesh,
  MeshBasicMaterial,
  Plane,
  Vector3,
  type AnimationAction,
  type Material,
  type Object3D,
  type Raycaster,
} from 'three'
import type { StudyModel } from '../../schema/content'
import type { Finishes, Surface } from './finish'
import { look, shellOf, toward, type Shell } from './model'

// Draws a study model in its views. It knows nothing about any one model: the file from art/study/ has one object for
// each part, and this file fades, cuts and dims them by the rules in model.ts.

/** The flat color of cut faces (docs/design/art-direction.md). */
const SECTION = { machine: 0xe0694f, living: 0xb0584f, other: 0xe0694f }

interface Drawn {
  mesh: Mesh
  material: Material & { opacity: number }
  /** The opacity of the surface itself, such as 0.5 for oil. */
  own: number
  /** Fills the cut face of a part that is cut. */
  cap?: Mesh
}

const AXIS = { x: new Vector3(1, 0, 0), y: new Vector3(0, 1, 0), z: new Vector3(0, 0, 1) }
/** Below this a part does not take the pointer, throw a shadow or show its cut face. */
const FAINT = 0.3

export class StudyModelView {
  readonly object = new Group()
  readonly #model: StudyModel
  #scene: Object3D | undefined
  #mixer: AnimationMixer | undefined
  #cycle: AnimationAction | undefined
  #drawn = new Map<string, Drawn[]>()
  readonly #plane = new Plane()
  readonly #local = new Plane()
  /** How far the cut plane has to travel from outside the model to its place. */
  #travel = 1
  #shell: Shell
  #view = 'complete'
  #picked: string | undefined
  #step = 0
  #dirty = true

  /** The renderer needs `localClippingEnabled`, or the cutaway view looks like the complete one. */
  constructor(model: StudyModel) {
    this.#model = model
    this.#shell = shellOf(model, 'complete')
    const { axis, keeps } = model.cut
    this.#local.normal.copy(AXIS[axis]).multiplyScalar(keeps)
  }

  /** Takes the shapes of the model, in place of those it had. `scene` is changed, so give a clone of a shared one. */
  dress(scene: Object3D, finishes: Finishes): void {
    this.#undress()
    this.#scene = scene
    const { kind, id, cut, parts } = this.#model
    const objects = new Map<string, Object3D>()
    scene.traverse((node) => {
      const name = (node.userData.name ?? node.name) as string
      if (!objects.has(name)) objects.set(name, node)
    })
    for (const part of parts) {
      const object = objects.get(part.id)
      if (!object) throw new Error(`The model "${id}" has no object for its part "${part.id}"`)
      const list: Drawn[] = []
      const made = new Map<string, Drawn['material']>()
      object.traverse((child) => {
        if (!(child instanceof Mesh)) return
        const surface = (child.material as Material).name as Surface
        if (!made.has(surface)) made.set(surface, finishes.make(surface) as Drawn['material'])
        const material = (child.material = made.get(surface)!)
        child.receiveShadow = finishes.solid(surface)
        child.userData.part = part.id
        const drawn: Drawn = { mesh: child, material, own: material.opacity }
        const shell = part.layer === 'shell'
        if (shell || part.cut) {
          material.clippingPlanes = [this.#plane]
          // What fills the shell, such as oil, shows its own color where it is cut.
          const cap = new Mesh(
            child.geometry,
            new MeshBasicMaterial({
              color: shell ? SECTION[kind] : 0xffffff,
              vertexColors: !shell,
              side: BackSide,
              clippingPlanes: [this.#plane],
            }),
          )
          cap.morphTargetInfluences = child.morphTargetInfluences
          cap.morphTargetDictionary = child.morphTargetDictionary
          cap.frustumCulled = child.frustumCulled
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
    const [clip] = scene.animations
    if (clip) {
      this.#mixer = new AnimationMixer(scene)
      this.#cycle = this.#mixer.clipAction(clip)
      this.#cycle.play()
    }
    const box = new Box3().setFromObject(scene)
    const far = cut.keeps > 0 ? box.min[cut.axis] : box.max[cut.axis]
    this.#travel = Math.abs(far - cut.at) + 0.01
    this.object.add(scene)
    this.#dirty = true
  }

  set(view: string): void {
    if (view === this.#view) return
    this.#view = view
    this.#dirty = true
  }

  /** The part that stays solid while the others step back, or none. */
  pick(part: string | undefined): void {
    if (part === this.#picked) return
    this.#picked = part
    this.#dirty = true
  }

  /** The step of the process whose parts stay solid, counted from 1, or 0 for none. */
  step(step: number): void {
    if (step === this.#step) return
    this.#step = step
    this.#dirty = true
  }

  /** The object of a part, to find its place on the screen. */
  part(id: string): Object3D[] {
    return (this.#drawn.get(id) ?? []).map(({ mesh }) => mesh)
  }

  /** Whether a point of this mesh can be seen, so the pointer can hit it. */
  shows(mesh: Object3D, point: Vector3): boolean {
    const drawn = this.#drawn
      .get(mesh.userData.part as string)
      ?.find((entry) => entry.mesh === mesh || entry.cap === mesh)
    if (!drawn || drawn.material.opacity < Math.min(FAINT, drawn.own)) return false
    // A cut face is there only while it is drawn, and the raycaster does not look at that.
    if (mesh === drawn.cap && !drawn.cap.visible) return false
    return !(drawn.cap?.visible && this.#plane.distanceToPoint(point) < 0)
  }

  /** The part under the pointer. Parts that have stepped back or been cut away at that spot are not hit. */
  hit(raycaster: Raycaster): string | undefined {
    return raycaster
      .intersectObject(this.object, true)
      .find(({ object, point }) => this.shows(object, point))?.object.userData.part as string | undefined
  }

  /** `phase` is where the process stands, from 0 to 1 through one cycle. */
  update(delta: number, still: boolean, phase?: number): void {
    if (phase !== undefined && this.#cycle) {
      // The end of a cycle is its start.
      this.#cycle.time = phase % 1
      this.#mixer!.update(0)
    }
    const goal = shellOf(this.#model, this.#view)
    const { opacity, cut, off } = this.#shell
    const moving = opacity !== goal.opacity || cut !== goal.cut || off !== goal.off
    if (moving) this.#shell = toward(this.#shell, goal, delta, still)
    // The plane is kept in the room's coordinates, and the model may have been turned.
    this.object.updateWorldMatrix(true, false)
    const { at, keeps } = this.#model.cut
    this.#local.constant = -keeps * (at - keeps * (1 - this.#shell.cut) * this.#travel)
    this.#plane.copy(this.#local).applyMatrix4(this.object.matrixWorld)
    if (!moving && !this.#dirty) return
    this.#dirty = false
    for (const part of this.#model.parts) {
      const { opacity, cut } = look(this.#model, part, this.#shell, {
        picked: this.#picked,
        step: this.#step,
      })
      for (const { mesh, material, own, cap } of this.#drawn.get(part.id) ?? []) {
        const value = own * opacity
        const solid = value >= 0.999
        mesh.visible = value > 0
        if (material.transparent === solid) material.needsUpdate = true
        material.transparent = !solid
        material.opacity = value
        // A see-through part must not hide what is behind it.
        material.depthWrite = solid
        mesh.renderOrder = solid ? 0 : 1
        mesh.castShadow = solid
        if (cap) {
          cap.visible = cut > 0 && opacity > FAINT
          const fill = cap.material as MeshBasicMaterial
          fill.transparent = !solid
          fill.opacity = value
        }
      }
    }
  }

  #undress(): void {
    this.#mixer?.stopAllAction()
    this.#mixer = this.#cycle = undefined
    for (const list of this.#drawn.values())
      for (const { cap } of list) (cap?.material as Material | undefined)?.dispose()
    this.#drawn = new Map()
    this.#scene?.removeFromParent()
    this.#scene = undefined
  }

  /** The shapes belong to the asset cache and the materials to the finishes, so neither is freed here. */
  dispose(): void {
    this.#undress()
  }
}
